import { Router } from "express";
import Trade from "../models/Trade.js";
import Movement from "../models/Movement.js";

const router = Router();

function matchFor(req) {
  const m = { userId: req.user.id };
  if (req.query.account) m.account = req.query.account;
  if (req.query.from || req.query.to) {
    m.entryAt = {};
    if (req.query.from) m.entryAt.$gte = new Date(req.query.from);
    if (req.query.to) m.entryAt.$lte = new Date(req.query.to);
  }
  return m;
}

/**
 * Ventaja medida: p (acierto) y b (ratio ganancia media / perdida media).
 * Es la entrada que modelo.json necesita y que hoy esta supuesta en 0,40.
 * Se devuelve tambien el intervalo de confianza, porque con pocas operaciones
 * p no significa nada: el canon del equipo pide >= 30 trades.
 */
router.get("/edge", async (req, res) => {
  const trades = await Trade.find({ ...matchFor(req), netPnl: { $ne: null } })
    .select("netPnl")
    .lean();

  const n = trades.length;
  const wins = trades.filter((t) => t.netPnl > 0);
  const losses = trades.filter((t) => t.netPnl < 0);

  const avgWin = wins.length ? wins.reduce((s, t) => s + t.netPnl, 0) / wins.length : 0;
  const avgLoss = losses.length ? Math.abs(losses.reduce((s, t) => s + t.netPnl, 0) / losses.length) : 0;

  const p = n ? wins.length / n : null;
  const b = avgLoss > 0 ? avgWin / avgLoss : null;

  // Intervalo de Wilson al 95%, mas honesto que el normal con muestras pequenas.
  let ic = null;
  if (n > 0) {
    const z = 1.96;
    const d = 1 + (z * z) / n;
    const centre = (p + (z * z) / (2 * n)) / d;
    const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
    ic = [Math.max(0, centre - half), Math.min(1, centre + half)];
  }

  res.json({
    trades: n,
    p,
    b,
    avgWin,
    avgLoss,
    expectancyR: p != null && b != null ? p * b - (1 - p) : null,
    breakEvenP: b != null && b > 0 ? 1 / (1 + b) : null,
    ic95: ic,
    muestraSuficiente: n >= 30,
    aviso: n < 30 ? "Menos de 30 operaciones: no hay afirmacion de ventaja posible." : null,
  });
});

/** P&L por dia, con desglose por cuenta. */
router.get("/daily", async (req, res) => {
  const rows = await Trade.aggregate([
    { $match: matchFor(req) },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: "%Y-%m-%d", date: "$entryAt" } },
          account: "$account",
        },
        pnl: { $sum: "$netPnl" },
        trades: { $sum: 1 },
      },
    },
    { $sort: { "_id.day": 1 } },
  ]);
  res.json(rows.map((r) => ({ day: r._id.day, account: r._id.account, pnl: r.pnl, trades: r.trades })));
});

/** P&L por hora de entrada: para encontrar la franja que de verdad paga. */
router.get("/by-hour", async (req, res) => {
  const rows = await Trade.aggregate([
    { $match: matchFor(req) },
    {
      $group: {
        _id: { $hour: "$entryAt" },
        pnl: { $sum: "$netPnl" },
        trades: { $sum: 1 },
        wins: { $sum: { $cond: [{ $gt: ["$netPnl", 0] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  res.json(rows.map((r) => ({ hour: r._id, pnl: r.pnl, trades: r.trades, wins: r.wins })));
});

router.get("/by-setup", async (req, res) => {
  const rows = await Trade.aggregate([
    { $match: { ...matchFor(req), setup: { $nin: [null, ""] } } },
    {
      $group: {
        _id: "$setup",
        pnl: { $sum: "$netPnl" },
        trades: { $sum: 1 },
        wins: { $sum: { $cond: [{ $gt: ["$netPnl", 0] }, 1, 0] } },
      },
    },
    { $sort: { pnl: -1 } },
  ]);
  res.json(rows.map((r) => ({ setup: r._id, pnl: r.pnl, trades: r.trades, wins: r.wins })));
});

/**
 * Finanzas por firma: lo unico que dice si la operacion gana dinero de verdad.
 * P&L de trading menos cuotas, resets y activaciones, mas los cobros.
 */
router.get("/by-firm", async (req, res) => {
  const movements = await Movement.aggregate([
    { $match: { userId: req.user.id } },
    { $group: { _id: { firm: "$propFirm", type: "$type" }, total: { $sum: "$amount" } } },
  ]);

  const byFirm = {};
  for (const m of movements) {
    const key = String(m._id.firm ?? "sin-firma");
    byFirm[key] ??= { propFirm: m._id.firm, cuota: 0, reset: 0, activacion: 0, cobro: 0, otro: 0 };
    byFirm[key][m._id.type] = m.total;
  }
  for (const f of Object.values(byFirm)) {
    f.gastos = f.cuota + f.reset + f.activacion + f.otro;
    f.neto = f.cobro - f.gastos;
  }

  res.json(Object.values(byFirm));
});

export default router;

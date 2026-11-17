import { Router } from "express";
import Trade from "../models/Trade.js";
import Movement from "../models/Movement.js";
import { edge, byHour, byDayAndAccount, summary } from "../lib/metrics.js";

const router = Router();

/** Trades del usuario con los filtros de la query (account, from, to). */
async function tradesFor(req) {
  const q = { userId: req.user.id };
  if (req.query.account) q.account = req.query.account;
  if (req.query.from || req.query.to) {
    q.entryAt = {};
    if (req.query.from) q.entryAt.$gte = new Date(req.query.from);
    if (req.query.to) q.entryAt.$lte = new Date(req.query.to);
  }
  return Trade.find(q).select("account symbol qty entryAt exitAt netPnl commission setup").lean();
}

/** Todo lo que pinta la pantalla de estadisticas, en una sola llamada. */
router.get("/overview", async (req, res) => {
  const trades = await tradesFor(req);
  res.json({
    summary: summary(trades),
    edge: edge(trades),
    byHour: byHour(trades),
    byDay: byDayAndAccount(trades),
  });
});

router.get("/edge", async (req, res) => res.json(edge(await tradesFor(req))));

router.get("/by-setup", async (req, res) => {
  const trades = (await tradesFor(req)).filter((t) => t.setup);
  const groups = {};
  for (const t of trades) (groups[t.setup] ??= []).push(t);
  res.json(
    Object.entries(groups)
      .map(([setup, ts]) => ({ setup, ...summary(ts) }))
      .sort((a, b) => b.net - a.net)
  );
});

/**
 * Finanzas por firma: P&L de trading aparte, aqui solo el dinero que entra y sale
 * de verdad (cuotas, resets, activaciones y cobros).
 */
router.get("/by-firm", async (req, res) => {
  const movements = await Movement.find({ userId: req.user.id }).populate("propFirm").lean();
  const byFirm = {};
  for (const m of movements) {
    const key = String(m.propFirm?._id ?? "sin-firma");
    byFirm[key] ??= { propFirm: m.propFirm ?? null, cuota: 0, reset: 0, activacion: 0, cobro: 0, otro: 0 };
    byFirm[key][m.type] += m.amount;
  }
  for (const f of Object.values(byFirm)) {
    f.gastos = f.cuota + f.reset + f.activacion + f.otro;
    f.neto = f.cobro - f.gastos;
  }
  res.json(Object.values(byFirm));
});

export default router;

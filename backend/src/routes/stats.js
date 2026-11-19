import { Router } from "express";
import Trade from "../models/Trade.js";
import { edge, byHour, byDayAndAccount, summary, discipline, byKey, rootOf } from "../lib/metrics.js";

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
  return Trade.find(q).select("account symbol qty direction entryAt exitAt netPnl commission setup").lean();
}

/** Todo lo que pinta la pantalla de estadisticas, en una sola llamada. */
router.get("/overview", async (req, res) => {
  const trades = await tradesFor(req);
  res.json({
    discipline: discipline(trades),
    byDirection: byKey(trades, (e) => e.direction),
    bySymbol: byKey(trades, (e) => rootOf(e.symbol)),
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

export default router;

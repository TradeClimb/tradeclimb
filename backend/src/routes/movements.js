import { Router } from "express";
import Movement from "../models/Movement.js";
import { financeSummary, ledgerCsv } from "../lib/accounting.js";

const router = Router();

/** Filtro comun: ?year=2026, ?segment=FUT, ?type=EV, ?account=<id> */
function query(req) {
  const { year, segment, type, account } = req.query;
  const q = { userId: req.user.id };
  if (account) q.account = account;
  if (segment) q.segment = segment;
  if (type) q.type = type;
  if (year) q.date = { $gte: new Date(`${year}-01-01T00:00:00Z`), $lt: new Date(`${Number(year) + 1}-01-01T00:00:00Z`) };
  return q;
}

const load = (req) => Movement.find(query(req)).sort({ date: -1 }).populate("propFirm", "name code").populate("account", "code externalAccountNumber").lean();

router.get("/", async (req, res) => res.json(await load(req)));

/** Caja, aportaciones, resultado por mes, division y firma. */
router.get("/summary", async (req, res) => res.json(financeSummary(await load(req))));

/** Libro de ingresos y gastos del año, para la renta. */
router.get("/ledger.csv", async (req, res) => {
  const year = req.query.year || new Date().getFullYear();
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="TradeClimb-libro-${year}.csv"`);
  res.send(ledgerCsv(await load({ ...req, query: { ...req.query, year } })));
});

router.post("/", async (req, res) => {
  const created = await Movement.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

router.patch("/:id", async (req, res) => {
  const { userId: _ignored, ...body } = req.body;
  const updated = await Movement.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, body, { new: true, runValidators: true });
  if (!updated) return res.status(404).json({ error: "No encontrado." });
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const r = await Movement.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrado." });
  res.status(204).end();
});

export default router;

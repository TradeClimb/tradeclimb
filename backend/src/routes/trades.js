import { Router } from "express";
import Trade from "../models/Trade.js";
import Account from "../models/Account.js";
import { parseTradovatePaste } from "../lib/tradovate.js";

const router = Router();

router.get("/", async (req, res) => {
  const { account, from, to, limit = 500 } = req.query;
  const q = { userId: req.user.id };
  if (account) q.account = account;
  if (from || to) {
    q.entryAt = {};
    if (from) q.entryAt.$gte = new Date(from);
    if (to) q.entryAt.$lte = new Date(to);
  }
  const trades = await Trade.find(q).sort({ entryAt: -1 }).limit(Number(limit)).lean();
  res.json(trades);
});

router.post("/", async (req, res) => {
  const created = await Trade.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

router.put("/:id", async (req, res) => {
  const updated = await Trade.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!updated) return res.status(404).json({ error: "No encontrado." });
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const r = await Trade.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrado." });
  res.status(204).end();
});

/**
 * Previsualiza un pegado de Tradovate sin guardar nada.
 * Devuelve que filas son nuevas y cuales ya estaban.
 */
router.post("/preview-paste", async (req, res) => {
  const { text, feePerContract = 0 } = req.body;
  const { rows, errors } = parseTradovatePaste(text, Number(feePerContract));

  const keys = rows.map((r) => r.dedupeKey);
  const existing = await Trade.find({ userId: req.user.id, dedupeKey: { $in: keys } })
    .select("dedupeKey")
    .lean();
  const seen = new Set(existing.map((e) => e.dedupeKey));

  res.json({
    errors,
    total: rows.length,
    nuevos: rows.filter((r) => !seen.has(r.dedupeKey)).length,
    repetidos: rows.filter((r) => seen.has(r.dedupeKey)).length,
    rows: rows.map((r) => ({ ...r, yaExiste: seen.has(r.dedupeKey) })),
  });
});

/** Importa de verdad. Salta las filas ya importadas. */
router.post("/import-paste", async (req, res) => {
  const { text, feePerContract = 0, accountId } = req.body;
  if (!accountId) return res.status(400).json({ error: "Falta la cuenta de destino." });

  const account = await Account.findOne({ _id: accountId, userId: req.user.id });
  if (!account) return res.status(404).json({ error: "Cuenta no encontrada." });

  const { rows, errors } = parseTradovatePaste(text, Number(feePerContract));
  if (!rows.length) return res.status(400).json({ error: "No se pudo leer ninguna fila.", errors });

  const docs = rows.map((r) => ({
    userId: req.user.id,
    account: account._id,
    symbol: r.symbol,
    direction: r.direction,
    qty: r.qty,
    entryPrice: r.entryPrice,
    entryAt: r.entryAt,
    exitPrice: r.exitPrice,
    exitAt: r.exitAt,
    grossPnl: r.grossPnl,
    commission: r.commission,
    source: "tradovate_paste",
    dedupeKey: r.dedupeKey,
  }));

  // ordered:false para que un duplicado no aborte el resto.
  let inserted = 0;
  try {
    const result = await Trade.insertMany(docs, { ordered: false });
    inserted = result.length;
  } catch (e) {
    inserted = e.insertedDocs?.length ?? 0;
  }

  res.status(201).json({
    importados: inserted,
    omitidosPorDuplicado: docs.length - inserted,
    errores: errors,
  });
});

export default router;

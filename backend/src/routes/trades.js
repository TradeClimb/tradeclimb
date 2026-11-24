import { Router } from "express";
import Trade from "../models/Trade.js";
import Account from "../models/Account.js";
import Firm from "../models/Firm.js";
import SyncRun from "../models/SyncRun.js";
import { parseTradovatePaste, tradeKeys } from "../lib/tradovate.js";

const router = Router();

// Campos que el cliente puede editar de un trade ya importado.
const EDITABLE = ["setup", "tags", "initialStopPts", "riskAmount", "updatedBy"];

router.get("/", async (req, res) => {
  const { account, from, to, limit = 2000 } = req.query;
  const q = { userId: req.user.id };
  if (account) q.account = account;
  if (from || to) {
    q.entryAt = {};
    if (from) q.entryAt.$gte = new Date(from);
    if (to) q.entryAt.$lte = new Date(to);
  }
  res.json(await Trade.find(q).sort({ entryAt: -1 }).limit(Number(limit)).lean());
});

router.post("/", async (req, res) => {
  const { userId: _u, netPnl: _n, rMultiple: _r, ...body } = req.body;
  const created = await Trade.create({ ...body, userId: req.user.id });
  res.status(201).json(created);
});

router.put("/:id", async (req, res) => {
  const trade = await Trade.findOne({ _id: req.params.id, userId: req.user.id });
  if (!trade) return res.status(404).json({ error: "No encontrado." });
  for (const k of EDITABLE) if (k in req.body) trade[k] = req.body[k];
  await trade.save(); // el pre-validate recalcula netPnl y rMultiple
  res.json(trade);
});

router.delete("/:id", async (req, res) => {
  const r = await Trade.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrado." });
  res.status(204).end();
});

/**
 * Cuenta de destino por id o por numero externo (LFE02599636700001), y la
 * comision por contrato de su firma si no se indica otra.
 */
async function resolveTarget(userId, { accountId, accountNumber, feePerContract }) {
  const account = accountId
    ? await Account.findOne({ _id: accountId, userId })
    : await Account.findOne({ userId, $or: [{ externalAccountNumber: accountNumber }, { "numbers.number": accountNumber }] });
  if (!account) return { error: "Cuenta no encontrada." };
  let fee = feePerContract;
  if (fee == null || fee === "") {
    const firm = await Firm.findById(account.firm).lean();
    fee = firm?.commissionPerContract ?? 0;
  }
  return { account, fee: Number(fee) };
}

async function analyse(userId, body) {
  const target = await resolveTarget(userId, body);
  if (target.error) return target;
  const { rows, errors } = parseTradovatePaste(body.text, target.fee);
  const keys = tradeKeys(String(target.account._id), rows);
  const existing = await Trade.find({ userId, dedupeKey: { $in: keys } }).select("dedupeKey").lean();
  const seen = new Set(existing.map((e) => e.dedupeKey));
  return { ...target, errors, rows: rows.map((r, i) => ({ ...r, dedupeKey: keys[i], exists: seen.has(keys[i]) })) };
}

/** Previsualiza sin guardar: que filas son nuevas y cuales ya estaban. */
router.post("/preview-paste", async (req, res) => {
  const a = await analyse(req.user.id, req.body);
  if (a.error) return res.status(404).json({ error: a.error });
  res.json({
    account: a.account.externalAccountNumber,
    feePerContract: a.fee,
    errors: a.errors,
    total: a.rows.length,
    nuevos: a.rows.filter((r) => !r.exists).length,
    repetidos: a.rows.filter((r) => r.exists).length,
    rows: a.rows,
  });
});

/**
 * Importa la tabla TRADES de Tradovate. Es la puerta que usa la sincronizacion:
 * { accountNumber | accountId, text, feePerContract?, source? }. Idempotente.
 */
router.post("/import-paste", async (req, res) => {
  const a = await analyse(req.user.id, req.body);
  if (a.error) return res.status(404).json({ error: a.error });
  if (!a.rows.length && a.errors.length) return res.status(400).json({ error: "No se pudo leer ninguna fila.", errors: a.errors });

  const source = req.body.source === "tradovate_sync" ? "tradovate_sync" : "tradovate_paste";
  const docs = a.rows
    .filter((r) => !r.exists)
    .map((r) => ({
      userId: req.user.id,
      account: a.account._id,
      symbol: r.symbol,
      direction: r.direction,
      qty: r.qty,
      entryPrice: r.entryPrice,
      entryAt: r.entryAt,
      exitPrice: r.exitPrice,
      exitAt: r.exitAt,
      grossPnl: r.grossPnl,
      commission: r.commission,
      source,
      dedupeKey: r.dedupeKey,
      createdBy: req.author,
      updatedBy: req.author,
    }));

  let inserted = 0;
  if (docs.length) {
    try {
      inserted = (await Trade.insertMany(docs, { ordered: false })).length;
    } catch (e) {
      inserted = e.insertedDocs?.length ?? 0;
    }
  }
  const neto = a.rows.reduce((s, r) => s + (r.grossPnl || 0) - (r.commission || 0), 0);
  const platformTotal = req.body.platformTotal != null ? Number(req.body.platformTotal) : undefined;
  await SyncRun.create({
    userId: req.user.id, account: a.account._id, rows: a.rows.length, imported: inserted, skipped: a.rows.length - docs.length,
    by: req.author, platformTotal, reconciled: platformTotal != null ? Math.abs(platformTotal - neto) < 0.005 : undefined,
    error: a.errors.length ? a.errors.map((e) => `linea ${e.line}: ${e.reason}`).join("; ").slice(0, 500) : undefined,
  });
  res.status(201).json({
    account: a.account.externalAccountNumber,
    importados: inserted,
    yaEstaban: a.rows.length - docs.length,
    netoImportado: docs.reduce((s, d) => s + (d.grossPnl || 0) - (d.commission || 0), 0),
    errores: a.errors,
  });
});

export default router;

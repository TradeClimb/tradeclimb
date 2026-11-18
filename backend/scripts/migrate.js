/**
 * Carga inicial de datos reales. Idempotente: se puede ejecutar varias veces.
 *
 *   node scripts/migrate.js [csv...]
 *
 * - Firmas Lucid y Tradeify con sus reglas.
 * - Cuentas LucidFlex 25K (…001, …002 quemada el 17 nov, …003) y la Tradeify 50K del diario antiguo.
 * - Las 3 evaluaciones Lucid del 16 nov (2 pedidos), una por cuenta, con su codigo (Drive: Finanzas/Codigos).
 * - Trades de los CSV diarios de Tradovate (cuenta,simbolo,lado,qty,precio_entrada,hora_entrada,...).
 * - Los 2 trades de Tradeify del diario antiguo (SvelteKit + SQLite), con sus notas.
 *
 * Usuario: MIGRATE_USER_ID (por defecto "dev", el de AUTH_DISABLED).
 */
import "dotenv/config";
import fs from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/config/db.js";
import PropFirm from "../src/models/PropFirm.js";
import AccountGroup from "../src/models/AccountGroup.js";
import Account from "../src/models/Account.js";
import Rule from "../src/models/Rule.js";
import Movement from "../src/models/Movement.js";
import Trade from "../src/models/Trade.js";
import { parseTradovatePaste, tradeKeys } from "../src/lib/tradovate.js";
import { zonedTime } from "../src/lib/time.js";

const userId = process.env.MIGRATE_USER_ID || "dev";

const FIRMS = {
  Lucid: {
    code: "LUC",
    commissionPerContract: 1,
    notes: "LucidFlex. Reglas en support.lucidtrading.com (leidas 2026-11-17).",
    rules: [
      ["max_drawdown", "DD maximo", 1000],
      ["dd_type", "Tipo de DD", null, "trailing_eod"],
      ["floor_lock", "Suelo bloqueado en", 25100],
      ["profit_target", "Objetivo", 1250],
      ["consistency", "Consistencia", 0.4],
      ["daily_loss_limit", "DLL (propio, blando)", 600],
      ["max_contracts", "Contratos maximos (micros)", 20],
      ["evaluation_fee", "Cuota de evaluacion", 65],
      ["profit_split", "Reparto", 0.9],
      ["payouts_before_live", "Cobros antes de live", 5],
    ],
  },
  Tradeify: {
    code: "TDF",
    commissionPerContract: 1.9,
    notes: "Prop firm de futuros (del diario antiguo).",
    rules: [
      ["max_drawdown", "Trailing drawdown (EoD)", 2000],
      ["dd_type", "Tipo de DD", null, "trailing_eod"],
      ["profit_target", "Objetivo de beneficio", 3000],
    ],
  },
};

const ACCOUNTS = [
  { firm: "Lucid", label: "Flex 25K", number: "LFE02599636700001", code: "FUT-LUC-25K-014", phase: "phase_1", balance: 25000, opened: "2026-11-16" },
  { firm: "Lucid", label: "Flex 25K", number: "LFE02599636700002", code: "FUT-LUC-25K-015", phase: "phase_1", balance: 25000, opened: "2026-11-16", burned: "2026-11-17" },
  { firm: "Lucid", label: "Flex 25K", number: "LFE02599636700003", code: "FUT-LUC-25K-016", phase: "phase_1", balance: 25000, opened: "2026-11-16" },
  { firm: "Tradeify", label: "50K", number: "TDFYSL50912401808", phase: "standalone", balance: 50000, opened: "2026-06-24" },
];

// Pagadas por el CEO con dinero personal (treasury CEO = aportacion). Cambio BCE del 16 nov: 0.90794 EUR/USD.
const MOVEMENTS = [
  { firm: "Lucid", account: "LFE02599636700001", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12628916 (1 de 2), $65 - 30% cupon VAULT" },
  { firm: "Lucid", account: "LFE02599636700002", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12628916 (2 de 2), $65 - 30% cupon VAULT" },
  { firm: "Lucid", account: "LFE02599636700003", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12646772, $65 - 30% cupon VAULT" },
].map((m) => ({ ...m, segment: "FUT", currency: "USD", fxRate: 0.90794, treasury: "CEO" }));

// Diario antiguo: pnl era NETO; bruto = pnl + comision.
const LEGACY_TRADES = [
  { key: "legacy-diario|1", symbol: "MESU6", direction: "short", qty: 3, entryPrice: 7454.25, exitPrice: 7440, net: 208.05, commission: 5.7,
    entryAt: [2026, 6, 24, 16, 15, 16], exitAt: [2026, 6, 24, 16, 20, 22], emotion: "Tranquilo / sin emociones",
    reasoning: "Buena entrada, ejecutada con criterio. Sin presion emocional.", notes: "Micro E-mini S&P 500 (MESU6), 15m. Corto 3 @7454.25 -> 7440." },
  { key: "legacy-diario|2", symbol: "MNQU6", direction: "short", qty: 3, entryPrice: 29758, exitPrice: 29745.5, net: 69.3, commission: 5.7,
    entryAt: [2026, 6, 24, 16, 41, 17], exitAt: [2026, 6, 24, 16, 41, 33], emotion: "Miedo / precipitacion",
    reasoning: "Entrada precipitada, sin esperar confirmacion. Cierre por miedo (resulto correcto cerrar, pero la decision fue emocional, no por plan).",
    notes: "Micro E-mini Nasdaq-100 (MNQU6). Corto 3 @29758 -> 29745.5." },
];

const madrid = (s) => { const [d, t] = s.split(" "); const [y, m, dd] = d.split("-").map(Number); const [h, mi, ss] = t.split(":").map(Number); return zonedTime(y, m, dd, h, mi, ss); };

/** CSV propio (entrada/salida) -> filas como las pega Tradovate (compra/venta), agrupadas por cuenta. */
function csvToPaste(files) {
  const us = (s) => { const [d, t] = s.split(" "); const [y, m, dd] = d.split("-"); return `${m}/${dd}/${y} ${t}`; };
  const money = (v) => (Number(v) < 0 ? `$(${Math.abs(v).toFixed(2)})` : `$${Number(v).toFixed(2)}`);
  const out = {};
  for (const f of files) {
    const [, ...lines] = fs.readFileSync(f, "utf8").trim().split(/\r?\n/);
    for (const l of lines) {
      const [acct, sym, side, qty, pe, te, px, tx, dur, pnl] = l.split(",");
      const [bp, bt, sp, st] = side === "Long" ? [pe, te, px, tx] : [px, tx, pe, te];
      (out[acct] ??= []).push([sym, qty, bp, us(bt), dur, us(st), sp, money(pnl)].join("\t"));
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join("\n")]));
}

export async function migrate(csvFiles = []) {
  const firmIds = {};
  for (const [name, f] of Object.entries(FIRMS)) {
    const firm = await PropFirm.findOneAndUpdate(
      { userId, name },
      { $setOnInsert: { userId, name }, $set: { code: f.code, commissionPerContract: f.commissionPerContract, notes: f.notes } },
      { upsert: true, new: true }
    );
    firmIds[name] = firm._id;
    for (const [ruleType, label, value, textValue] of f.rules) {
      await Rule.findOneAndUpdate(
        { userId, scope: "prop_firm", propFirm: firm._id, ruleType },
        { $set: { label, value: value ?? undefined, textValue: textValue ?? undefined } },
        { upsert: true }
      );
    }
  }

  const accountIds = {};
  for (const a of ACCOUNTS) {
    let acc = await Account.findOne({ userId, externalAccountNumber: a.number });
    if (!acc) {
      const group = await AccountGroup.create({
        userId, label: a.label, assetClass: "futures", ownership: "funded", propFirm: firmIds[a.firm],
        createdAt: madrid(`${a.opened} 09:00:00`),
      });
      acc = await Account.create({
        userId, accountGroup: group._id, phase: a.phase, externalAccountNumber: a.number, code: a.code, initialBalance: a.balance,
        createdAt: madrid(`${a.opened} 09:00:00`),
      });
    }
    if (a.code && acc.code !== a.code) await Account.updateOne({ _id: acc._id }, { code: a.code });
    if (a.burned) {
      await AccountGroup.updateOne({ _id: acc.accountGroup }, { outcome: "burned", burnedAt: madrid(`${a.burned} 16:30:00`) });
      await Account.updateOne({ _id: acc._id }, { status: "burned" });
    }
    accountIds[a.number] = acc._id;
  }

  for (const m of MOVEMENTS) {
    const acc = ACCOUNTS.find((a) => a.number === m.account);
    const code = `${m.type}-${acc.code}-${m.date.slice(2).replaceAll("-", "")}`;
    const { firm, account, date, ...rest } = m;
    await Movement.findOneAndUpdate(
      { userId, code },
      { $setOnInsert: { ...rest, userId, code, date: madrid(`${date} 12:00:00`), propFirm: firmIds[firm], account: accountIds[account] } },
      { upsert: true }
    );
  }

  let inserted = 0;
  for (const [number, text] of Object.entries(csvToPaste(csvFiles))) {
    const accountId = accountIds[number];
    if (!accountId) { console.warn(`[migrate] cuenta desconocida ${number}, se salta`); continue; }
    const { rows } = parseTradovatePaste(text, FIRMS.Lucid.commissionPerContract);
    const keys = tradeKeys(String(accountId), rows);
    for (const [i, r] of rows.entries()) {
      const res = await Trade.updateOne(
        { userId, dedupeKey: keys[i] },
        { $setOnInsert: { ...r, userId, account: accountId, source: "tradovate_sync", dedupeKey: keys[i], netPnl: r.grossPnl - r.commission, durationSec: Math.round((r.exitAt - r.entryAt) / 1000) } },
        { upsert: true }
      );
      inserted += res.upsertedCount;
    }
  }

  for (const t of LEGACY_TRADES) {
    const res = await Trade.updateOne(
      { userId, dedupeKey: t.key },
      { $setOnInsert: {
        userId, account: accountIds.TDFYSL50912401808, symbol: t.symbol, direction: t.direction, qty: t.qty,
        entryPrice: t.entryPrice, exitPrice: t.exitPrice, entryAt: zonedTime(...t.entryAt), exitAt: zonedTime(...t.exitAt),
        grossPnl: +(t.net + t.commission).toFixed(2), commission: t.commission, netPnl: t.net,
        durationSec: Math.round((zonedTime(...t.exitAt) - zonedTime(...t.entryAt)) / 1000),
        emotion: t.emotion, reasoning: t.reasoning, notes: t.notes, source: "import", dedupeKey: t.key,
      } },
      { upsert: true }
    );
    inserted += res.upsertedCount;
  }

  return { firms: Object.keys(firmIds).length, accounts: ACCOUNTS.length, movements: MOVEMENTS.length, tradesInserted: inserted };
}

// Ejecutado directamente
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  await connectDb();
  console.log("[migrate]", await migrate(process.argv.slice(2)));
  await mongoose.disconnect();
}

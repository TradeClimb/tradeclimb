/**
 * Carga inicial de datos reales. Idempotente: se puede ejecutar varias veces.
 *
 *   node scripts/migrate.js [csv...]
 *
 * - Firma Lucid y su plan Flex 25K con sus reglas.
 * - Cuentas LucidFlex 25K (…001, …002 quemada el 17 nov, …003).
 * - Las 3 evaluaciones Lucid del 16 nov (2 pedidos), una por cuenta, con su codigo (Drive: Finanzas/Codigos).
 * - Trades de los CSV diarios de Tradovate (cuenta,simbolo,lado,qty,precio_entrada,hora_entrada,...).
 *
 * Usuario: MIGRATE_USER_ID (por defecto "dev", el de AUTH_DISABLED).
 */
import "dotenv/config";
import fs from "node:fs";
import mongoose from "mongoose";
import { connectDb } from "../src/config/db.js";
import Firm from "../src/models/Firm.js";
import Plan from "../src/models/Plan.js";
import Account from "../src/models/Account.js";
import SyncRun from "../src/models/SyncRun.js";
import Movement from "../src/models/Movement.js";
import Trade from "../src/models/Trade.js";
import { parseTradovatePaste, tradeKeys } from "../src/lib/tradovate.js";
import { zonedTime } from "../src/lib/time.js";

const userId = process.env.MIGRATE_USER_ID || "dev";

const FIRMS = {
  Lucid: { code: "LUC", platform: "tradovate", commissionPerContract: 1 },
};

// LucidFlex 25K (support.lucidtrading.com, leidas 2026-11-17)
const PLANS = [
  {
    firm: "Lucid", name: "Flex 25K", startBalance: 25000, price: 65,
    rules: {
      max_drawdown: 1000, dd_type: "trailing_eod", floor_lock: 25100, profit_target: 1250, consistency: 0.4,
      daily_loss_limit: 600, max_contracts: 20, profit_split: 0.9, payouts_before_live: 5,
    },
  },
];

const ACCOUNTS = [
  { firm: "Lucid", plan: "Flex 25K", number: "LFE02599636700001", code: "FUT-LUC-25K-014", riskMicros: 1, phase: "phase_1", balance: 25000, opened: "2026-11-16" },
  { firm: "Lucid", plan: "Flex 25K", number: "LFE02599636700002", code: "FUT-LUC-25K-015", riskMicros: 1, phase: "phase_1", balance: 25000, opened: "2026-11-16", burned: "2026-11-17" },
  { firm: "Lucid", plan: "Flex 25K", number: "LFE02599636700003", code: "FUT-LUC-25K-016", riskMicros: 1, phase: "phase_1", balance: 25000, opened: "2026-11-16" },
];

// Pagadas por el CEO con dinero personal (treasury CEO = aportacion). Cambio BCE del 16 nov: 0.90794 EUR/USD.
const MOVEMENTS = [
  { firm: "Lucid", account: "LFE02599636700001", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12628916 (1 de 2), $65 - 30% cupon VAULT" },
  { firm: "Lucid", account: "LFE02599636700002", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12628916 (2 de 2), $65 - 30% cupon VAULT" },
  { firm: "Lucid", account: "LFE02599636700003", date: "2026-11-16", type: "EV", amount: 45.5, note: "Pedido 12646772, $65 - 30% cupon VAULT" },
].map((m) => ({ ...m, segment: "FUT", currency: "USD", fxRate: 0.90794, treasury: "CEO" }));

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
    const firm = await Firm.findOneAndUpdate({ userId, name }, { $set: { ...f, userId, name } }, { upsert: true, new: true });
    firmIds[name] = firm._id;
  }
  const planIds = {};
  for (const p of PLANS) {
    const plan = await Plan.findOneAndUpdate(
      { userId, firm: firmIds[p.firm], name: p.name },
      { $set: { ...p, userId, firm: firmIds[p.firm] } },
      { upsert: true, new: true }
    );
    planIds[p.name] = plan._id;
  }

  const accountIds = {};
  for (const a of ACCOUNTS) {
    const acc = await Account.findOneAndUpdate(
      { userId, externalAccountNumber: a.number },
      { $set: {
        userId, firm: firmIds[a.firm], plan: planIds[a.plan], externalAccountNumber: a.number, code: a.code,
        riskMicros: a.riskMicros, phase: a.phase, initialBalance: a.balance, openedAt: madrid(`${a.opened} 09:00:00`),
        ...(a.burned ? { status: "burned", closedAt: madrid(`${a.burned} 16:30:00`) } : {}),
      } },
      { upsert: true, new: true }
    );
    accountIds[a.number] = acc._id;
  }

  for (const m of MOVEMENTS) {
    const acc = ACCOUNTS.find((a) => a.number === m.account);
    const code = `${m.type}-${acc.code}-${m.date.slice(2).replaceAll("-", "")}`;
    const { firm, account, date, ...rest } = m;
    await Movement.findOneAndUpdate(
      { userId, code },
      { $setOnInsert: { ...rest, userId, code, date: madrid(`${date} 12:00:00`), firm: firmIds[firm], account: accountIds[account] } },
      { upsert: true }
    );
  }

  let inserted = 0;
  for (const [number, text] of Object.entries(csvToPaste(csvFiles))) {
    const accountId = accountIds[number];
    if (!accountId) { console.warn(`[migrate] cuenta desconocida ${number}, se salta`); continue; }
    const { rows } = parseTradovatePaste(text, FIRMS.Lucid.commissionPerContract);
    const keys = tradeKeys(String(accountId), rows);
    let added = 0;
    for (const [i, r] of rows.entries()) {
      const res = await Trade.updateOne(
        { userId, dedupeKey: keys[i] },
        { $setOnInsert: { ...r, userId, account: accountId, source: "tradovate_sync", dedupeKey: keys[i], netPnl: r.grossPnl - r.commission, durationSec: Math.round((r.exitAt - r.entryAt) / 1000) } },
        { upsert: true }
      );
      inserted += res.upsertedCount;
      added += res.upsertedCount;
    }
    await SyncRun.create({ userId, account: accountId, rows: rows.length, imported: added, skipped: rows.length - added });
  }

  return { firms: Object.keys(firmIds).length, accounts: ACCOUNTS.length, movements: MOVEMENTS.length, tradesInserted: inserted };
}

// Ejecutado directamente
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  await connectDb();
  console.log("[migrate]", await migrate(process.argv.slice(2)));
  await mongoose.disconnect();
}

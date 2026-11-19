import { Router } from "express";
import Account from "../models/Account.js";
import AccountGroup from "../models/AccountGroup.js";
import Trade from "../models/Trade.js";
import Movement from "../models/Movement.js";
import { TYPES } from "../lib/accounting.js";
import { effectiveRulesFor } from "../lib/rules.js";
import { accountState, accountPath, accountsSummary, entriesOf } from "../lib/metrics.js";

const router = Router();

/** Cuentas con su grupo, reglas efectivas, estado (saldo, suelo, DLL, objetivo) y dinero (cuotas y payouts). */
router.get("/", async (req, res) => {
  const userId = req.user.id;
  const [accounts, groups, trades, movements] = await Promise.all([
    Account.find({ userId }).sort({ orderIndex: 1, externalAccountNumber: 1 }).lean(),
    AccountGroup.find({ userId }).populate("propFirm").lean(),
    Trade.find({ userId }).select("account entryAt exitAt netPnl commission qty").lean(),
    Movement.find({ userId, account: { $ne: null } }).select("account type amount").lean(),
  ]);
  const money = {};
  for (const m of movements) {
    const k = (money[String(m.account)] ??= { fees: 0, payouts: 0 });
    if (TYPES[m.type]?.fee) k.fees += m.amount;
    if (m.type === "PY") k.payouts += m.amount;
  }
  const groupById = Object.fromEntries(groups.map((g) => [String(g._id), g]));
  const tradesByAccount = {};
  for (const t of trades) (tradesByAccount[String(t.account)] ??= []).push(t);

  const out = await Promise.all(
    accounts.map(async (a) => {
      const group = groupById[String(a.accountGroup)] ?? null;
      const rules = await effectiveRulesFor({ userId, account: a, accountGroup: group });
      const ts = tradesByAccount[String(a._id)] ?? [];
      const state = accountState({ initialBalance: a.initialBalance, trades: ts, rules });
      const path = accountPath({ initialBalance: a.initialBalance, trades: ts, rules });
      return { ...a, group, rules, state, path, entries: entriesOf(ts).length, money: money[String(a._id)] ?? { fees: 0, payouts: 0 } };
    })
  );
  res.json(out);
});

/** Estadistica de la cartera de cuentas: como acaban, cuanto viven, cuanto rinden de verdad. */
router.get("/summary", async (req, res) => {
  const userId = req.user.id;
  const [accounts, groups, trades, movements] = await Promise.all([
    Account.find({ userId }).lean(),
    AccountGroup.find({ userId }).lean(),
    Trade.find({ userId }).select("account entryAt exitAt netPnl").lean(),
    Movement.find({ userId, account: { $ne: null } }).select("account type amount").lean(),
  ]);
  const groupById = Object.fromEntries(groups.map((g) => [String(g._id), g]));
  const rows = await Promise.all(accounts.map(async (a) => {
    const group = groupById[String(a.accountGroup)] ?? null;
    const rules = await effectiveRulesFor({ userId, account: a, accountGroup: group });
    const ms = movements.filter((m) => String(m.account) === String(a._id));
    return {
      status: a.status, createdAt: a.createdAt, closedAt: group?.burnedAt ?? null,
      fees: ms.filter((m) => TYPES[m.type]?.fee).reduce((s, m) => s + m.amount, 0),
      payouts: ms.filter((m) => m.type === "PY").reduce((s, m) => s + m.amount, 0),
      path: accountPath({ initialBalance: a.initialBalance, trades: trades.filter((t) => String(t.account) === String(a._id)), rules }),
    };
  }));
  res.json(accountsSummary(rows));
});

router.post("/", async (req, res) => {
  const created = await Account.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

router.put("/:id", async (req, res) => {
  const { userId: _ignored, ...body } = req.body;
  const updated = await Account.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, body, {
    new: true,
    runValidators: true,
  });
  if (!updated) return res.status(404).json({ error: "No encontrada." });
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const r = await Account.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrada." });
  res.status(204).end();
});

router.get("/:id/effective-rules", async (req, res) => {
  const account = await Account.findOne({ _id: req.params.id, userId: req.user.id }).lean();
  if (!account) return res.status(404).json({ error: "No encontrada." });
  const group = await AccountGroup.findById(account.accountGroup).lean();
  res.json(await effectiveRulesFor({ userId: req.user.id, account, accountGroup: group }));
});

export default router;

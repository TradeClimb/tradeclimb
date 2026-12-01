import { Router } from "express";
import Account from "../models/Account.js";
import Trade from "../models/Trade.js";
import Movement from "../models/Movement.js";
import { TYPES } from "../lib/accounting.js";
import { rulesFor, OWN_LIMITS, STOP_AFTER_SIZE_BREACHES, OPEN_RULES } from "../lib/rules.js";
import { accountState, accountPath, accountsSummary, entriesOf, postMortemStats, withRules, sizeBreaches, ruleBreaches, currentLeg } from "../lib/metrics.js";

const router = Router();

/** Cuentas con su firma y plan, reglas efectivas, estado (saldo, suelo, DLL, objetivo) y dinero (cuotas y payouts). */
router.get("/", async (req, res) => {
  const userId = req.user.id;
  const [accounts, trades, movements] = await Promise.all([
    Account.find({ userId }).sort({ openedAt: 1, externalAccountNumber: 1 }).populate("firm", "name code").populate("plan").lean(),
    Trade.find({ userId }).select("account entryAt exitAt netPnl commission qty").lean(),
    Movement.find({ userId, account: { $ne: null } }).select("account type amount").lean(),
  ]);
  const money = {};
  for (const m of movements) {
    const k = (money[String(m.account)] ??= { fees: 0, payouts: 0 });
    if (TYPES[m.type]?.fee) k.fees += m.amount;
    if (m.type === "PY") k.payouts += m.amount;
  }
  const tradesByAccount = {};
  for (const t of trades) (tradesByAccount[String(t.account)] ??= []).push(t);

  const out = accounts.map((a) => {
      const rules = rulesFor(a.plan, a);
      const ts = tradesByAccount[String(a._id)] ?? [];
      const breaches = sizeBreaches(ts, { riskMicros: a.riskMicros ?? 1, since: a.croReviewAt, stopAfter: STOP_AFTER_SIZE_BREACHES });
      const leg = currentLeg(a, ts); // el estado y el recorrido se miden desde el numero vigente
      const state = {
        ...accountState({ initialBalance: leg.initialBalance, trades: leg.trades, rules }),
        sizeBreachesWeek: breaches.week,
        stoppedByCro: a.status === "active" && breaches.stopped,
        daysTradedWhileStopped: breaches.stoppedDays, // decision 38: cada uno aplaza una semana
        locksPending: a.status === "active" && !a.locksVerifiedAt, // decision 37
      };
      const open = ruleBreaches(ts, OPEN_RULES);
      state.ruleBreachesWeek = open.week;
      state.dayClosedByGiveBack = open.dayClosedToday;
      const path = accountPath({ initialBalance: leg.initialBalance, trades: leg.trades, rules });
      const pmStats =
        a.status === "active"
          ? null
          : {
              ...postMortemStats(ts, { riskMicros: a.riskMicros ?? 1, dll: rules.daily_loss_limit?.value }),
              withRules: withRules(ts, { riskMicros: a.riskMicros ?? 1, ...OWN_LIMITS, initialBalance: a.initialBalance, rules }),
            };
      return { ...a, rules, state, path, pmStats, entries: entriesOf(ts).length, money: money[String(a._id)] ?? { fees: 0, payouts: 0 } };
  });
  res.json(out);
});

/** Estadistica de la cartera de cuentas. */
router.get("/summary", async (req, res) => {
  res.json(accountsSummary(await Account.find({ userId: req.user.id }).select("status").lean()));
});

router.post("/", async (req, res) => {
  const created = await Account.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

/**
 * Numero nuevo de la misma cuenta: la fondeada tras la evaluacion, o el que da la firma tras un payout.
 * { number, phase?, startBalance?, from? }. El historial conserva los anteriores y los trades siguen en la cuenta.
 */
router.post("/:id/numbers", async (req, res) => {
  const a = await Account.findOne({ _id: req.params.id, userId: req.user.id });
  if (!a) return res.status(404).json({ error: "No encontrada." });
  const { number, phase = a.phase, startBalance = a.initialBalance, from = new Date() } = req.body;
  if (!number) return res.status(400).json({ error: "Falta number." });
  const taken = await Account.findOne({ userId: req.user.id, _id: { $ne: a._id }, $or: [{ externalAccountNumber: number }, { "numbers.number": number }] });
  if (taken) return res.status(409).json({ error: `El numero ${number} ya es de la cuenta ${taken.code}.` });
  if (!a.numbers.length) a.numbers.push({ number: a.externalAccountNumber, phase: a.phase, startBalance: a.initialBalance, from: a.openedAt });
  a.numbers.push({ number, phase, startBalance, from });
  a.externalAccountNumber = number;
  a.phase = phase;
  a.updatedBy = req.author;
  await a.save();
  res.status(201).json(a);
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

export default router;

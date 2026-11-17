import { Router } from "express";
import Account from "../models/Account.js";
import AccountGroup from "../models/AccountGroup.js";
import Trade from "../models/Trade.js";
import { effectiveRulesFor, riskState } from "../lib/rules.js";

const router = Router();

/** Saldo y maximo de cierre de una cuenta, derivados de sus trades. */
async function balanceOf(account) {
  const agg = await Trade.aggregate([
    { $match: { account: account._id } },
    { $sort: { entryAt: 1 } },
    { $group: { _id: null, total: { $sum: "$netPnl" } } },
  ]);
  const total = agg[0]?.total ?? 0;

  // Maximo saldo al cierre de cada dia, para el DD trailing a cierre.
  const daily = await Trade.aggregate([
    { $match: { account: account._id } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$entryAt" } },
        pnl: { $sum: "$netPnl" },
      },
    },
    { $sort: { _id: 1 } },
  ]);
  let running = account.initialBalance;
  let maxClose = account.initialBalance;
  for (const d of daily) {
    running += d.pnl ?? 0;
    if (running > maxClose) maxClose = running;
  }

  return { balance: account.initialBalance + total, maxClose, netPnl: total };
}

router.get("/", async (req, res) => {
  const accounts = await Account.find({ userId: req.user.id }).sort({ orderIndex: 1 }).lean();
  const groups = await AccountGroup.find({ userId: req.user.id }).populate("propFirm").lean();
  const byId = Object.fromEntries(groups.map((g) => [String(g._id), g]));

  const enriched = await Promise.all(
    accounts.map(async (a) => {
      const group = byId[String(a.accountGroup)] ?? null;
      const { balance, maxClose, netPnl } = await balanceOf(a);
      const rules = await effectiveRulesFor({ userId: req.user.id, account: a, accountGroup: group });

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayAgg = await Trade.aggregate([
        { $match: { account: a._id, entryAt: { $gte: today } } },
        { $group: { _id: null, pnl: { $sum: "$netPnl" } } },
      ]);

      return {
        ...a,
        group,
        balance,
        netPnl,
        risk: riskState({
          initialBalance: a.initialBalance,
          balance,
          maxClose,
          rules,
          todayPnl: todayAgg[0]?.pnl ?? 0,
        }),
        rules,
      };
    })
  );

  res.json(enriched);
});

router.post("/", async (req, res) => {
  const created = await Account.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

router.put("/:id", async (req, res) => {
  const updated = await Account.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    req.body,
    { new: true }
  );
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

import { Router } from "express";
import AccountGroup from "../models/AccountGroup.js";
import Account from "../models/Account.js";

const router = Router();
const clean = ({ userId: _u, ...b }) => b;

router.get("/", async (req, res) => {
  res.json(await AccountGroup.find({ userId: req.user.id }).populate("propFirm").sort({ createdAt: -1 }).lean());
});

/** Crea la compra y, si vienen, sus cuentas: { label, assetClass, propFirm, accounts: [{...}] } */
router.post("/", async (req, res) => {
  const { accounts = [], ...body } = clean(req.body);
  const group = await AccountGroup.create({ ...body, userId: req.user.id });
  const created = await Account.insertMany(
    accounts.map((a, i) => ({ orderIndex: i, ...clean(a), accountGroup: group._id, userId: req.user.id }))
  );
  res.status(201).json({ ...group.toObject(), accounts: created });
});

router.put("/:id", async (req, res) => {
  const updated = await AccountGroup.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, clean(req.body), {
    new: true,
    runValidators: true,
  });
  if (!updated) return res.status(404).json({ error: "No encontrado." });
  res.json(updated);
});

/** Quemar: el grupo y sus cuentas activas pasan a quemadas. */
router.post("/:id/burn", async (req, res) => {
  const at = req.body.at ? new Date(req.body.at) : new Date();
  const g = await AccountGroup.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { outcome: "burned", burnedAt: at, ...(req.body.notes ? { notes: req.body.notes } : {}) },
    { new: true }
  );
  if (!g) return res.status(404).json({ error: "No encontrado." });
  await Account.updateMany({ accountGroup: g._id, status: "active" }, { status: "burned" });
  res.json(g);
});

router.delete("/:id", async (req, res) => {
  const g = await AccountGroup.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
  if (!g) return res.status(404).json({ error: "No encontrado." });
  await Account.deleteMany({ accountGroup: g._id });
  res.status(204).end();
});

export default router;

import { Router } from "express";
import Rule, { RULE_TYPES } from "../models/Rule.js";

const router = Router();

router.get("/types", (_req, res) => res.json(RULE_TYPES));

router.get("/", async (req, res) => {
  const q = { userId: req.user.id };
  for (const k of ["scope", "propFirm", "account"]) if (req.query[k]) q[k] = req.query[k];
  res.json(await Rule.find(q).sort({ scope: 1, ruleType: 1 }).lean());
});

router.post("/", async (req, res) => {
  const { userId: _u, ...body } = req.body;
  res.status(201).json(await Rule.create({ ...body, userId: req.user.id }));
});

router.put("/:id", async (req, res) => {
  const { userId: _u, ...body } = req.body;
  const r = await Rule.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, body, { new: true, runValidators: true });
  if (!r) return res.status(404).json({ error: "No encontrada." });
  res.json(r);
});

router.delete("/:id", async (req, res) => {
  const r = await Rule.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrada." });
  res.status(204).end();
});

export default router;

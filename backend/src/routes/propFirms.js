import { Router } from "express";
import PropFirm from "../models/PropFirm.js";

const router = Router();

router.get("/", async (req, res) => {
  const items = await PropFirm.find({ userId: req.user.id }).sort({ name: 1 }).lean();
  res.json(items);
});

router.post("/", async (req, res) => {
  const { name, commissionPerContract = 0, notes } = req.body;
  if (!name) return res.status(400).json({ error: "El nombre es obligatorio." });
  try {
    const created = await PropFirm.create({ userId: req.user.id, name, commissionPerContract, notes });
    res.status(201).json(created);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: "Ya existe una firma con ese nombre." });
    throw e;
  }
});

router.put("/:id", async (req, res) => {
  const updated = await PropFirm.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    (({ userId: _u, ...b }) => b)(req.body),
    { new: true, runValidators: true }
  );
  if (!updated) return res.status(404).json({ error: "No encontrada." });
  res.json(updated);
});

router.delete("/:id", async (req, res) => {
  const r = await PropFirm.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrada." });
  res.status(204).end();
});

export default router;

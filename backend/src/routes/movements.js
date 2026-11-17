import { Router } from "express";
import Movement from "../models/Movement.js";

const router = Router();

router.get("/", async (req, res) => {
  const { from, to, type } = req.query;
  const q = { userId: req.user.id };
  if (type) q.type = type;
  if (from || to) {
    q.date = {};
    if (from) q.date.$gte = new Date(from);
    if (to) q.date.$lte = new Date(to);
  }
  res.json(await Movement.find(q).sort({ date: -1 }).populate("propFirm").lean());
});

router.post("/", async (req, res) => {
  const created = await Movement.create({ ...req.body, userId: req.user.id });
  res.status(201).json(created);
});

router.delete("/:id", async (req, res) => {
  const r = await Movement.deleteOne({ _id: req.params.id, userId: req.user.id });
  if (!r.deletedCount) return res.status(404).json({ error: "No encontrado." });
  res.status(204).end();
});

export default router;

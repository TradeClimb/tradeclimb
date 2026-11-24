import { Router } from "express";
import Firm from "../models/Firm.js";
import Plan from "../models/Plan.js";
import SyncRun from "../models/SyncRun.js";

/** Catalogo: firmas, planes y sincronizaciones. Escribe cualquier puesto, firmando con X-Author (decision 30). */
const router = Router();

router.get("/firms", async (req, res) => res.json(await Firm.find({ userId: req.user.id }).sort({ name: 1 }).lean()));
router.get("/plans", async (req, res) => res.json(await Plan.find({ userId: req.user.id }).populate("firm", "name code").lean()));
router.get("/sync-runs", async (req, res) =>
  res.json(await SyncRun.find({ userId: req.user.id, ...(req.query.account ? { account: req.query.account } : {}) }).sort({ at: -1 }).limit(50).lean()));

for (const [path, Model] of [["firms", Firm], ["plans", Plan]]) {
  router.post(`/${path}`, async (req, res) => res.status(201).json(await Model.create({ ...req.body, userId: req.user.id })));
  router.put(`/${path}/:id`, async (req, res) => {
    const { userId: _ignored, ...body } = req.body;
    const updated = await Model.findOneAndUpdate({ _id: req.params.id, userId: req.user.id }, body, { new: true, runValidators: true });
    if (!updated) return res.status(404).json({ error: "No encontrado." });
    res.json(updated);
  });
}

export default router;

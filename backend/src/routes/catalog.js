import { Router } from "express";
import Firm from "../models/Firm.js";
import Plan from "../models/Plan.js";
import SyncRun from "../models/SyncRun.js";

/** Catalogo de lectura: firmas, planes y sincronizaciones. Los datos los escribe Claude. */
const router = Router();

router.get("/firms", async (req, res) => res.json(await Firm.find({ userId: req.user.id }).sort({ name: 1 }).lean()));
router.get("/plans", async (req, res) => res.json(await Plan.find({ userId: req.user.id }).populate("firm", "name code").lean()));
router.get("/sync-runs", async (req, res) =>
  res.json(await SyncRun.find({ userId: req.user.id, ...(req.query.account ? { account: req.query.account } : {}) }).sort({ at: -1 }).limit(50).lean()));

export default router;

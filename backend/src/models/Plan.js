import mongoose from "mongoose";
import { authored } from "../lib/authors.js";

/**
 * Producto de una firma (Flex 25K) con sus reglas numericas.
 * rules: { max_drawdown, dd_type, floor_lock, profit_target, consistency, daily_loss_limit, max_contracts, ... }
 * Los nombres de regla estan en lib/rules.js.
 */
const planSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    firm: { type: mongoose.Schema.Types.ObjectId, ref: "Firm", required: true },
    name: { type: String, required: true, trim: true },
    assetClass: { type: String, enum: ["futures", "cfd"], default: "futures" },
    startBalance: { type: Number, required: true },
    price: Number,
    rules: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

planSchema.index({ userId: 1, firm: 1, name: 1 }, { unique: true });

planSchema.plugin(authored);

export default mongoose.model("Plan", planSchema);

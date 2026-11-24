import mongoose from "mongoose";
import { authored } from "../lib/authors.js";

/** Prop firm o broker. Las explicaciones de sus reglas viven en Drive (Mesa/Firmas). */
const firmSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    /** Codigo del catalogo de firmas: LUC, TDF… */
    code: { type: String, trim: true, uppercase: true },
    platform: { type: String, enum: ["tradovate", "rithmic", "ninjatrader", "mt5", "otra"], default: "tradovate" },
    commissionPerContract: { type: Number, default: 0 },
  },
  { timestamps: true }
);

firmSchema.index({ userId: 1, name: 1 }, { unique: true });

firmSchema.plugin(authored);

export default mongoose.model("Firm", firmSchema);

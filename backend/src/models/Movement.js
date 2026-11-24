import mongoose from "mongoose";
import { authored } from "../lib/authors.js";
import { TYPES, SEGMENTS } from "../lib/accounting.js";

/**
 * Todo el dinero que NO es P&L de trading. Lo registra Claude (decision 22); la app solo lo lee.
 * Codigo y catalogos: Drive, Finanzas/Codigos de referencia (decision 20).
 */
const movementSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    code: { type: String, required: true, trim: true, uppercase: true },
    date: { type: Date, required: true, index: true },
    type: { type: String, enum: Object.keys(TYPES), required: true },
    segment: { type: String, enum: Object.keys(SEGMENTS), required: true },
    firm: { type: mongoose.Schema.Types.ObjectId, ref: "Firm", default: null },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, enum: ["USD", "EUR"], required: true },
    /** EUR por unidad de `currency` en la fecha (BCE). 1 si es EUR. */
    fxRate: { type: Number, min: 0 },
    /** Por donde paso: "WSE-USD", "WSE-EUR"… o "CEO" si lo pago el Chairman con dinero personal (codigo historico). */
    treasury: { type: String, trim: true, uppercase: true },
    /** Solo CAM: destino del cambio. */
    toTreasury: { type: String, trim: true, uppercase: true },
    toAmount: { type: Number, min: 0 },
    toCurrency: { type: String, enum: ["USD", "EUR"] },
    note: String,
  },
  { timestamps: true }
);

movementSchema.index({ userId: 1, code: 1 }, { unique: true });

movementSchema.plugin(authored);

export default mongoose.model("Movement", movementSchema);

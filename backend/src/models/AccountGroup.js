import mongoose from "mongoose";

/**
 * Un "grupo" es la compra: una evaluacion con sus fases y, si pasa,
 * la cuenta fondeada que sale de ella. Las cuentas individuales cuelgan de aqui.
 */
const accountGroupSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    label: { type: String, required: true, trim: true },
    assetClass: { type: String, enum: ["futures", "cfd"], required: true },
    ownership: { type: String, enum: ["funded", "own_capital"], default: "funded" },
    propFirm: { type: mongoose.Schema.Types.ObjectId, ref: "PropFirm" },
    outcome: { type: String, enum: ["active", "burned", "closed"], default: "active" },
    burnedAt: Date,
    notes: String,
  },
  { timestamps: true }
);

export default mongoose.model("AccountGroup", accountGroupSchema);

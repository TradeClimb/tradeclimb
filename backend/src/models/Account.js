import mongoose from "mongoose";

const accountSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    accountGroup: { type: mongoose.Schema.Types.ObjectId, ref: "AccountGroup", required: true, index: true },
    phase: {
      type: String,
      enum: ["phase_1", "phase_2", "phase_3", "funded", "standalone"],
      default: "standalone",
    },
    orderIndex: { type: Number, default: 0 },
    externalAccountNumber: { type: String, trim: true },
    /** Codigo interno SEG-FIRMA-TAMANO-NNN (FUT-LUC-25K-014). Lo asigna Claude. */
    code: { type: String, trim: true, uppercase: true },
    /** Riesgo por trade en micros, fijado por el CRO (modelo de riesgo o decision ejecutiva). */
    riskMicros: { type: Number, min: 0 },
    currency: { type: String, default: "USD" },
    initialBalance: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "passed", "burned", "closed"], default: "active" },
  },
  { timestamps: true }
);

accountSchema.index({ userId: 1, externalAccountNumber: 1 });

export default mongoose.model("Account", accountSchema);

import mongoose from "mongoose";
import { authored } from "../lib/authors.js";

/** Cada cuenta concreta: la unidad de la mesa. La registra Claude. */
const accountSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    firm: { type: mongoose.Schema.Types.ObjectId, ref: "Firm", required: true },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: "Plan", required: true },
    /** Numero en la plataforma: LFE02599636700001 */
    externalAccountNumber: { type: String, required: true, trim: true },
    /** Codigo interno SEG-FIRMA-TAMANO-NNN (FUT-LUC-25K-014). */
    code: { type: String, trim: true, uppercase: true },
    phase: { type: String, enum: ["phase_1", "phase_2", "phase_3", "funded"], default: "phase_1" },
    status: { type: String, enum: ["active", "passed", "burned", "closed"], default: "active" },
    /** Copia del saldo inicial del plan al abrir. */
    initialBalance: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    /** Riesgo por trade en micros, fijado por el CRO (decision 24). */
    riskMicros: { type: Number, min: 0 },
    openedAt: { type: Date, required: true },
    closedAt: Date,
    /**
     * Numeros de plataforma que ha tenido esta cuenta, en orden: la evaluacion, la fondeada y los que
     * da la firma tras cada payout (FTMO). Es una sola cuenta: el estado se mide desde el tramo vigente.
     * externalAccountNumber es siempre el del ultimo tramo.
     */
    numbers: [
      {
        _id: false,
        number: { type: String, required: true, trim: true },
        phase: { type: String, enum: ["phase_1", "phase_2", "phase_3", "funded"] },
        startBalance: Number,
        from: Date,
      },
    ],
    /**
     * Post-mortem de una cuenta quemada: lo que no sale de los datos (las cifras las calcula la app).
     * Lo escribe Claude con el CRO; obligatorio antes de reponer la cuenta.
     */
    /** Ultima revision del CRO: los incumplimientos anteriores ya no paran la cuenta (decision 27). */
    croReviewAt: Date,
    /** Captura de Tradovate con DLL propio y tope por trade activos, verificada por el Chairman (decision 37). Sin ella, la cuenta esta parada. */
    locksVerifiedAt: Date,
    postMortem: {
      at: Date,
      cause: String,
      failed: [String],
      changes: [String],
      decision: String,
    },
    /** Reglas que difieren del plan en esta cuenta. */
    ruleOverrides: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, minimize: false }
);

accountSchema.index({ userId: 1, externalAccountNumber: 1 }, { unique: true });
accountSchema.index({ userId: 1, "numbers.number": 1 });

accountSchema.plugin(authored);

export default mongoose.model("Account", accountSchema);

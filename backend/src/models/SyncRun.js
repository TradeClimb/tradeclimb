import mongoose from "mongoose";

/** Cada sincronizacion con la plataforma: que se leyo y si cuadra con su total. */
const syncRunSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    at: { type: Date, default: Date.now },
    rows: Number,
    imported: Number,
    skipped: Number,
    /** "G/P totales" de la plataforma para el rango leido, si se conoce. */
    platformTotal: Number,
    reconciled: Boolean,
    error: String,
    by: String,
  },
  { timestamps: false }
);

syncRunSchema.index({ userId: 1, account: 1, at: -1 });

export default mongoose.model("SyncRun", syncRunSchema);

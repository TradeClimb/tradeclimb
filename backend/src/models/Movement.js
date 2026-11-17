import mongoose from "mongoose";

/**
 * Todo el dinero que NO es P&L de trading: cuotas, resets, activaciones y cobros.
 * Es lo que permite saber el resultado real de la operacion, no solo el del grafico.
 */
const movementSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    date: { type: Date, required: true, index: true },
    propFirm: { type: mongoose.Schema.Types.ObjectId, ref: "PropFirm" },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
    accountGroup: { type: mongoose.Schema.Types.ObjectId, ref: "AccountGroup", default: null },
    type: {
      type: String,
      enum: ["cuota", "reset", "activacion", "cobro", "otro"],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "USD" },
    note: String,
  },
  { timestamps: true }
);

/** Signo contable: el cobro entra, el resto sale. */
movementSchema.virtual("signedAmount").get(function () {
  return this.type === "cobro" ? this.amount : -this.amount;
});

movementSchema.set("toJSON", { virtuals: true });

export default mongoose.model("Movement", movementSchema);

import mongoose from "mongoose";

const tradeSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },

    symbol: { type: String, required: true, trim: true, uppercase: true },
    direction: { type: String, enum: ["long", "short"], required: true },
    qty: { type: Number, required: true, min: 0 },

    entryPrice: Number,
    entryAt: { type: Date, required: true, index: true },
    exitPrice: Number,
    exitAt: Date,
    durationSec: Number,

    grossPnl: Number,
    commission: { type: Number, default: 0 },
    netPnl: { type: Number, index: true },

    initialStopPts: Number,
    riskAmount: Number,
    rMultiple: Number,

    setup: { type: String, trim: true },
    tags: [{ type: String, trim: true }],
    reasoning: String,
    emotion: String,
    notes: String,

    source: { type: String, enum: ["manual", "tradovate_paste", "tradovate_sync", "import", "mcp"], default: "manual" },
    // Huella para no importar dos veces la misma fila de Tradovate.
    dedupeKey: { type: String, index: true },
  },
  { timestamps: true }
);

tradeSchema.index({ userId: 1, dedupeKey: 1 }, { unique: true, sparse: true });
tradeSchema.index({ account: 1, entryAt: -1 });

// netPnl y rMultiple se derivan siempre, nunca se confia en lo que llega.
tradeSchema.pre("validate", function deriveFields(next) {
  if (this.grossPnl != null) this.netPnl = this.grossPnl - (this.commission || 0);
  if (this.riskAmount && this.netPnl != null && this.riskAmount > 0) {
    this.rMultiple = this.netPnl / this.riskAmount;
  }
  if (this.entryAt && this.exitAt) {
    this.durationSec = Math.round((this.exitAt - this.entryAt) / 1000);
  }
  next();
});

export default mongoose.model("Trade", tradeSchema);

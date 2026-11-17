import mongoose from "mongoose";

/**
 * Reglas con herencia en cascada: global -> asset_class -> prop_firm -> account.
 * La mas especifica gana. Los tipos salen de las entradas.reglas_firma de modelo.json.
 */
export const RULE_TYPES = [
  "max_drawdown",          // importe del DD maximo
  "dd_type",               // trailing_intraday | trailing_eod | static
  "floor_lock",            // saldo en el que el suelo deja de subir
  "profit_target",         // objetivo de la evaluacion
  "consistency",           // fraccion maxima del objetivo en un dia
  "daily_loss_limit",      // limite de perdida diaria (DLL)
  "min_winning_days",      // dias ganadores minimos
  "min_winning_day_amount",// importe minimo para que un dia cuente
  "payout_min_balance",    // saldo minimo para cobrar
  "payout_max",            // tope por cobro
  "payout_fraction",       // fraccion retirable
  "profit_split",          // reparto
  "payouts_before_live",   // cobros antes de pasar a live
  "max_contracts",
  "max_accounts",
  "evaluation_fee",
  "activation_fee",
  "max_inactivity_days",
];

const ruleSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    scope: { type: String, enum: ["global", "asset_class", "prop_firm", "account"], required: true },
    assetClass: { type: String, enum: ["futures", "cfd", null], default: null },
    propFirm: { type: mongoose.Schema.Types.ObjectId, ref: "PropFirm", default: null },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
    ruleType: { type: String, enum: RULE_TYPES, required: true },
    label: { type: String, required: true },
    value: Number,
    textValue: String, // para reglas no numericas como dd_type
    unit: String,
  },
  { timestamps: true }
);

ruleSchema.index({ userId: 1, scope: 1, ruleType: 1 });

export default mongoose.model("Rule", ruleSchema);

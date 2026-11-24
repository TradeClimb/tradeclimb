/** Nombres de las reglas de un plan (salen de entradas.reglas_firma de modelo-riesgo.json). */
export const RULE_LABELS = {
  max_drawdown: "DD máximo",
  dd_type: "Tipo de DD",
  floor_lock: "Suelo bloqueado en",
  profit_target: "Objetivo",
  consistency: "Consistencia",
  daily_loss_limit: "DLL",
  min_winning_days: "Días ganadores mínimos",
  min_winning_day_amount: "Mínimo de un día ganador",
  payout_min_balance: "Saldo mínimo para cobrar",
  payout_min: "Mínimo por cobro",
  payout_max: "Tope por cobro",
  payout_fraction: "Fracción retirable",
  profit_split: "Reparto",
  payouts_before_live: "Cobros antes de live",
  max_contracts: "Contratos máximos (micros)",
  activation_fee: "Activación",
  max_inactivity_days: "Días máximos sin operar",
};

/** Limites propios vigentes, mas estrictos que los de la firma (decisiones 26 y 27, Drive · Decisiones). */
export const OWN_LIMITS = { dailyLoss: 300, perTradeLoss: 150 };

/** Decision 27: con 2 incumplimientos de tamaño en una semana la cuenta para hasta la revision del CRO. */
export const STOP_AFTER_SIZE_BREACHES = 2;

/** Decision 35: sin entradas solapadas y dia cerrado al devolver el 50 % de su maximo, desde esta fecha. */
export const OPEN_RULES = { since: "2026-11-25T00:00:00-05:00", giveBack: 0.5 };

/**
 * Reglas efectivas de una cuenta: las del plan con las excepciones de la cuenta encima.
 * Devuelve { regla: { value | textValue, label } }, el formato que usa accountState.
 */
export function rulesFor(plan, account) {
  // Las reglas dependen de la fase: la evaluacion usa plan.rules; la fondeada, plan.rules sin objetivo + plan.fundedRules.
  const funded = account?.phase === "funded";
  const { profit_target: _t, ...base } = plan?.rules ?? {};
  const phase = funded ? { ...base, ...(plan?.fundedRules ?? {}) } : { ...(plan?.rules ?? {}) };
  const merged = { ...phase, ...(account?.ruleOverrides ?? {}) };
  return Object.fromEntries(
    Object.entries(merged)
      .filter(([, v]) => v != null)
      .map(([k, v]) => [k, { [typeof v === "string" ? "textValue" : "value"]: v, label: RULE_LABELS[k] ?? k }])
  );
}

import Rule from "../models/Rule.js";

const SPECIFICITY = { global: 0, asset_class: 1, prop_firm: 2, account: 3 };

/**
 * Resuelve las reglas efectivas de una cuenta aplicando la cascada
 * global -> asset_class -> prop_firm -> account. La mas especifica gana.
 * Devuelve un objeto { ruleType: { value, textValue, unit, label, scope } }.
 */
export async function effectiveRulesFor({ userId, account, accountGroup }) {
  const candidates = await Rule.find({
    userId,
    $or: [
      { scope: "global" },
      { scope: "asset_class", assetClass: accountGroup?.assetClass ?? null },
      { scope: "prop_firm", propFirm: accountGroup?.propFirm ?? null },
      { scope: "account", account: account?._id ?? null },
    ],
  }).lean();

  const out = {};
  for (const r of candidates) {
    const prev = out[r.ruleType];
    if (!prev || SPECIFICITY[r.scope] >= SPECIFICITY[prev.scope]) {
      out[r.ruleType] = {
        value: r.value,
        textValue: r.textValue,
        unit: r.unit,
        label: r.label,
        scope: r.scope,
      };
    }
  }
  return out;
}

/**
 * Estado de riesgo de una cuenta a dia de hoy, con el vocabulario de modelo.json:
 *  - suelo: saldo por debajo del cual la cuenta muere
 *  - margen: distancia del saldo al suelo
 *  - distancia al objetivo
 *  - DLL restante del dia
 */
export function riskState({ initialBalance, balance, maxClose, rules, todayPnl = 0 }) {
  const maxDd = rules.max_drawdown?.value ?? null;
  const ddType = rules.dd_type?.textValue ?? "static";
  const floorLock = rules.floor_lock?.value ?? null;
  const target = rules.profit_target?.value ?? null;
  const dll = rules.daily_loss_limit?.value ?? null;

  let floor = null;
  if (maxDd != null) {
    if (ddType === "static") {
      floor = initialBalance - maxDd;
    } else {
      // Trailing: el suelo sigue al maximo alcanzado hasta que se bloquea.
      const peak = Math.max(initialBalance, maxClose ?? initialBalance);
      const trailed = peak - maxDd;
      const lockAt = floorLock != null ? floorLock : null;
      floor = lockAt != null ? Math.min(trailed, lockAt) : trailed;
    }
  }

  return {
    floor,
    margin: floor != null ? balance - floor : null,
    distanceToTarget: target != null ? initialBalance + target - balance : null,
    dailyLossRemaining: dll != null ? dll + Math.min(0, todayPnl) : null,
    ddType,
  };
}

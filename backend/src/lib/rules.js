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

/** Cuotas de las cuentas quemadas que, cumpliendo todas las reglas, habrían seguido vivas: dinero real perdido. */
export function lostToRules(accounts) {
  return accounts
    .filter((a) => a.status === "burned" && a.pmStats?.withRules?.at(-1)?.survives)
    .reduce((s, a) => s + (a.money?.fees ?? 0), 0);
}

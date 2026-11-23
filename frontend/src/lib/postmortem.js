/** Decisiones del board que la app aplica. Fuente: Drive · Dirección · Decisiones. */
export const BOARD = {
  /** Decisión 26: una sola cuenta operando a la vez hasta 2 semanas sin incumplir el tamaño. */
  maxOpenAccounts: 1,
};

/** Cuotas de las cuentas quemadas que, cumpliendo todas las reglas, habrían seguido vivas: dinero real perdido. */
export function lostToRules(accounts) {
  return accounts
    .filter((a) => a.status === "burned" && a.pmStats?.withRules?.at(-1)?.survives)
    .reduce((s, a) => s + (a.money?.fees ?? 0), 0);
}

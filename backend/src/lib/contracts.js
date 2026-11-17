/**
 * Valor de un punto por contrato. Tomado del prototipo Diario Lucid Flex.
 * La clave es la raiz del simbolo: MNQZ6 -> MNQ.
 */
export const CONTRACT_MULTIPLIERS = {
  MNQ: 2, NQ: 20,
  MES: 5, ES: 50,
  M2K: 5, RTY: 50,
  MYM: 0.5, YM: 5,
  MGC: 10, GC: 100,
  MCL: 100, CL: 1000,
};

/** MNQZ6 -> MNQ. Quita el codigo de mes y ano del final. */
export function contractRoot(symbol) {
  if (!symbol) return "";
  const s = String(symbol).trim().toUpperCase();
  const m = s.match(/^([A-Z0-9]*?[A-Z])[FGHJKMNQUVXZ]\d{1,2}$/);
  return m ? m[1] : s;
}

export function multiplierFor(symbol) {
  return CONTRACT_MULTIPLIERS[contractRoot(symbol)] ?? null;
}

/** P&L bruto en dolares. Devuelve null si no se conoce el multiplicador. */
export function grossPnl({ symbol, direction, qty, entryPrice, exitPrice }) {
  const mult = multiplierFor(symbol);
  if (mult == null) return null;
  if ([qty, entryPrice, exitPrice].some((v) => v == null || Number.isNaN(Number(v)))) return null;
  const sign = direction === "short" ? -1 : 1;
  return (Number(exitPrice) - Number(entryPrice)) * sign * Number(qty) * mult;
}

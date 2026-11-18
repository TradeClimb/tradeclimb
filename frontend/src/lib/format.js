// Importes en formato de EE. UU. a proposito: cuadran con Tradovate.
const usd = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const dayFmt = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" });
const timeFmt = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" });

/** money(-12.5) -> "−$12.50"; con sign, los positivos llevan "+". */
export function money(v, sign = true) {
  if (v == null || !Number.isFinite(v)) return "—";
  return (v < 0 ? "−" : sign && v > 0 ? "+" : "") + "$" + usd.format(Math.abs(v));
}
const eurFmt = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** eur(-12.5) -> "−12,50 €"; la contabilidad va en euros. */
export function eur(v, sign = false) {
  if (v == null || !Number.isFinite(v)) return "—";
  return (v < 0 ? "−" : sign && v > 0 ? "+" : "") + eurFmt.format(Math.abs(v)) + " €";
}
/** Importe en su moneda: USD como Tradovate, EUR a la española. */
export const inCurrency = (v, currency) => (currency === "EUR" ? eur(v) : money(v, false));
export const money0 =(v) => (v == null ? "—" : (v < 0 ? "−$" : "$") + usd0.format(Math.abs(v)));
export const pct = (v) => (v == null || !Number.isFinite(v) ? "—" : `${Math.round(v * 100)}%`);
export const tone = (v) => (v > 0 ? "text-pos" : v < 0 ? "text-neg" : "");

/** "2026-11-17" -> "17 nov" */
export function dayLabel(key) {
  if (!key) return "—";
  const [y, m, d] = key.split("-").map(Number);
  return dayFmt.format(new Date(Date.UTC(y, m - 1, d, 12)));
}
export const timeLabel = (iso) => (iso ? timeFmt.format(new Date(iso)) : "—");

/** Clave de dia en Madrid, igual que el backend. */
export function dayKey(iso) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value])
  );
  return `${p.year}-${p.month}-${p.day}`;
}

export function duration(sec) {
  if (sec == null || !Number.isFinite(sec)) return "—";
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
}

/** LFE02599636700001 -> "…001" */
export const shortAcct = (n) => (n ? `…${String(n).slice(-3)}` : "—");

export const ACCOUNT_COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"];

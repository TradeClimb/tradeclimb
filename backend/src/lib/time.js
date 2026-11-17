/**
 * Zona horaria de trabajo. Tradovate muestra las horas en la zona del navegador
 * (Madrid), y el "dia" de una cuenta (DLL, cierre para el DD trailing) se cuenta
 * en esa misma zona. El servidor en Railway corre en UTC, asi que NUNCA se usa
 * la hora local del proceso: todo pasa por aqui.
 */
export const TRADING_TZ = process.env.TRADING_TZ || "Europe/Madrid";

function partsIn(date, tz) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
    hourCycle: "h23",
  });
  const o = {};
  for (const p of f.formatToParts(date)) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o;
}

/** Fecha-hora "de pared" en `tz` -> Date (instante UTC correcto). */
export function zonedTime(y, mo, d, h = 0, mi = 0, s = 0, tz = TRADING_TZ) {
  const asUtc = Date.UTC(y, mo - 1, d, h, mi, s);
  // Dos pasadas para acertar tambien en los cambios de hora.
  let t = asUtc;
  for (let i = 0; i < 2; i++) {
    const p = partsIn(new Date(t), tz);
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    t = asUtc - (shown - t);
  }
  return new Date(t);
}

/** Date -> "YYYY-MM-DD" en `tz`. */
export function dayKey(date, tz = TRADING_TZ) {
  const p = partsIn(new Date(date), tz);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

/** Hora (0-23) en `tz`. */
export function hourIn(date, tz = TRADING_TZ) {
  return partsIn(new Date(date), tz).hour;
}

export function todayKey(tz = TRADING_TZ, now = new Date()) {
  return dayKey(now, tz);
}

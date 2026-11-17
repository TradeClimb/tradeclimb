import { multiplierFor } from "./contracts.js";

/**
 * Parser de la tabla TRADES de Tradovate (Informes de cuenta -> Desempeno).
 * Se pegan las filas tal cual; vienen separadas por tabuladores:
 *
 *   MNQZ6  3  27610.25  11/16/2026 15:58:15  1min 48sec  11/16/2026 16:00:03  27509.50  $(604.50)
 *   simbolo | contratos | precio entrada | hora entrada | duracion | hora salida | precio salida | P&L
 *
 * Tradovate NO publica el lado de la operacion, asi que se deduce comparando
 * el signo del movimiento del precio con el signo del P&L.
 */

/** "$(604.50)" -> -604.5 ; "$1,204.00" -> 1204 */
export function parseMoney(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const negative = /^\(.*\)$/.test(s) || /^\$?\(/.test(s) || s.startsWith("-");
  const digits = s.replace(/[^0-9.]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  if (Number.isNaN(n)) return null;
  return negative ? -n : n;
}

/** "11/16/2026 15:58:15" (mes/dia/ano) -> Date local */
export function parseTradovateDate(raw) {
  if (!raw) return null;
  const m = String(raw).trim().match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );
  if (!m) return null;
  const [, mm, dd, yyyy, hh, mi, ss] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(mi), Number(ss || 0));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** "1min 48sec" -> 108 ; "2hr 5min" -> 7500 */
export function parseDuration(raw) {
  if (!raw) return null;
  const s = String(raw).toLowerCase();
  let total = 0;
  let found = false;
  for (const [re, mult] of [
    [/(\d+)\s*(?:hr|h|hour)/, 3600],
    [/(\d+)\s*(?:min|m)\b/, 60],
    [/(\d+)\s*(?:sec|s)\b/, 1],
  ]) {
    const m = s.match(re);
    if (m) { total += Number(m[1]) * mult; found = true; }
  }
  return found ? total : null;
}

/** Deduce long/short. Devuelve { direction, inferred } */
export function inferDirection({ entryPrice, exitPrice, grossPnl }) {
  const delta = Number(exitPrice) - Number(entryPrice);
  if (!delta || grossPnl == null || grossPnl === 0) {
    return { direction: "long", inferred: false };
  }
  // Mismo signo -> el precio subio y se gano (o bajo y se perdio): largo.
  return { direction: Math.sign(delta) === Math.sign(grossPnl) ? "long" : "short", inferred: true };
}

export function dedupeKey({ symbol, entryAt, exitAt, qty, entryPrice }) {
  return [
    String(symbol || "").toUpperCase(),
    entryAt ? entryAt.toISOString() : "",
    exitAt ? exitAt.toISOString() : "",
    qty,
    entryPrice,
  ].join("|");
}

/**
 * @param {string} text  filas pegadas
 * @param {number} feePerContract comision por contrato, ida y vuelta
 * @returns {{ rows: object[], errors: {line:number, text:string, reason:string}[] }}
 */
export function parseTradovatePaste(text, feePerContract = 0) {
  const rows = [];
  const errors = [];

  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  lines.forEach((line, i) => {
    // Tabulador si lo hay; si no, dos o mas espacios.
    const cells = (line.includes("\t") ? line.split("\t") : line.split(/\s{2,}/)).map((c) => c.trim());

    if (cells.length < 7) {
      errors.push({ line: i + 1, text: line, reason: `Se esperaban 7 u 8 columnas y hay ${cells.length}.` });
      return;
    }
    // Cabecera pegada por error.
    if (/^(symbol|contract|simbolo)/i.test(cells[0])) return;

    const [symbol, qtyRaw, entryRaw, entryTimeRaw, durationRaw, exitTimeRaw, exitRaw, pnlRaw] = cells;

    const qty = Number(String(qtyRaw).replace(/[^0-9.]/g, ""));
    const entryPrice = Number(String(entryRaw).replace(/[^0-9.-]/g, ""));
    const exitPrice = Number(String(exitRaw).replace(/[^0-9.-]/g, ""));
    const entryAt = parseTradovateDate(entryTimeRaw);
    const exitAt = parseTradovateDate(exitTimeRaw);
    let reported = parseMoney(pnlRaw);

    if (!symbol || !qty || Number.isNaN(entryPrice) || Number.isNaN(exitPrice) || !entryAt) {
      errors.push({ line: i + 1, text: line, reason: "No se pudo leer simbolo, contratos, precios o fecha." });
      return;
    }

    // Si Tradovate no trae P&L, se calcula con el multiplicador del contrato.
    const mult = multiplierFor(symbol);
    if (reported == null && mult != null) {
      reported = (exitPrice - entryPrice) * qty * mult; // asume largo; se corrige abajo
    }

    const { direction, inferred } = inferDirection({ entryPrice, exitPrice, grossPnl: reported });

    rows.push({
      symbol: String(symbol).toUpperCase(),
      qty,
      direction,
      directionInferred: inferred,
      entryPrice,
      exitPrice,
      entryAt,
      exitAt,
      durationSec: parseDuration(durationRaw),
      grossPnl: reported,
      commission: Number((feePerContract * qty).toFixed(2)),
      source: "tradovate_paste",
      dedupeKey: dedupeKey({ symbol, entryAt, exitAt, qty, entryPrice }),
      multiplierKnown: mult != null,
    });
  });

  return { rows, errors };
}

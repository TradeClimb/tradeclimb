import { multiplierFor } from "./contracts.js";
import { zonedTime } from "./time.js";

/**
 * Parser de la tabla TRADES de Tradovate (Informes de cuenta -> Desempeno).
 * Las filas vienen separadas por tabuladores:
 *
 *   MNQZ6  3  27610.25  11/16/2026 15:58:15  1min 48sec  11/16/2026 16:00:03  27509.50  $(604.50)
 *   simbolo | contratos | precio compra | hora compra | duracion | hora venta | precio venta | P&L
 *
 * Son columnas de COMPRA y VENTA, no de entrada y salida. Si la venta es anterior
 * a la compra, el trade fue corto: se entro vendiendo.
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

/** "11/16/2026 15:58:15" (mes/dia/ano, hora de Madrid como la muestra Tradovate) -> Date */
export function parseTradovateDate(raw) {
  if (!raw) return null;
  const m = String(raw).trim().match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?/
  );
  if (!m) return null;
  const [, mm, dd, yyyy, hh, mi, ss] = m;
  const d = zonedTime(Number(yyyy), Number(mm), Number(dd), Number(hh), Number(mi), Number(ss || 0));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Huella de una fila SIN la cuenta. La clave final la compone el importador
 * con la cuenta y el numero de aparicion (ver tradeKeys): el mismo trade copiado
 * en tres cuentas son tres trades, y dos parciales identicos tambien son dos.
 */
export function rowFingerprint({ symbol, entryAt, exitAt, qty, entryPrice, exitPrice }) {
  return [
    String(symbol || "").toUpperCase(),
    entryAt ? new Date(entryAt).toISOString() : "",
    exitAt ? new Date(exitAt).toISOString() : "",
    qty,
    entryPrice,
    exitPrice,
  ].join("|");
}

/** Claves unicas por cuenta: cuenta|huella|n (n = 1, 2... si se repite la huella). */
export function tradeKeys(accountId, rows) {
  const seen = {};
  return rows.map((r) => {
    const fp = rowFingerprint(r);
    seen[fp] = (seen[fp] || 0) + 1;
    return `${accountId}|${fp}|${seen[fp]}`;
  });
}

/**
 * @param {string} text  filas pegadas (tabuladores o 2+ espacios)
 * @param {number} feePerContract comision por contrato, ida y vuelta
 * @returns {{ rows: object[], errors: {line:number, text:string, reason:string}[] }}
 */
export function parseTradovatePaste(text, feePerContract = 0) {
  const rows = [];
  const errors = [];
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  lines.forEach((line, i) => {
    const cells = (line.includes("\t") ? line.split("\t") : line.split(/\s{2,}/))
      .map((c) => c.trim())
      .filter(Boolean);
    if (/^(symbol|contract|s.mbolo)/i.test(cells[0] || "")) return; // cabecera
    if (cells.length < 7) {
      errors.push({ line: i + 1, text: line, reason: `Se esperaban 7 u 8 columnas y hay ${cells.length}.` });
      return;
    }
    const [symbol, qtyRaw, buyRaw, buyTimeRaw, , sellTimeRaw, sellRaw, pnlRaw] = cells;
    const num = (v) => Number(String(v).replace(/[^0-9.-]/g, ""));
    const qty = num(qtyRaw);
    const buyPrice = num(buyRaw);
    const sellPrice = num(sellRaw);
    const buyAt = parseTradovateDate(buyTimeRaw);
    const sellAt = parseTradovateDate(sellTimeRaw);

    const pnlOk = pnlRaw == null || /^-?\$?\(?-?\$?[\d,]+(\.\d+)?\)?$/.test(pnlRaw);
    if (!symbol || !qty || Number.isNaN(buyPrice) || Number.isNaN(sellPrice) || !buyAt || !sellAt || !pnlOk || cells.length > 8) {
      errors.push({ line: i + 1, text: line, reason: "No se pudo leer simbolo, contratos, precios o fechas." });
      return;
    }

    const long = buyAt.getTime() <= sellAt.getTime();
    const mult = multiplierFor(symbol);
    let grossPnl = parseMoney(pnlRaw);
    if (grossPnl == null && mult != null) grossPnl = (sellPrice - buyPrice) * qty * mult;

    rows.push({
      symbol: String(symbol).toUpperCase(),
      qty,
      direction: long ? "long" : "short",
      entryPrice: long ? buyPrice : sellPrice,
      exitPrice: long ? sellPrice : buyPrice,
      entryAt: long ? buyAt : sellAt,
      exitAt: long ? sellAt : buyAt,
      grossPnl,
      commission: Number((feePerContract * qty).toFixed(2)),
      multiplierKnown: mult != null,
    });
  });

  return { rows, errors };
}

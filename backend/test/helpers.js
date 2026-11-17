import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures");

const us = (s) => {
  const [d, t] = s.split(" ");
  const [y, m, dd] = d.split("-");
  return `${m}/${dd}/${y} ${t}`;
};
const money = (v) => (Number(v) < 0 ? `$(${Math.abs(v).toFixed(2)})` : `$${Number(v).toFixed(2)}`);

/** Convierte los CSV guardados (entrada/salida) a filas como las pega Tradovate (compra/venta). */
export function pasteByAccount() {
  const out = {};
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".csv"))) {
    const [, ...lines] = fs.readFileSync(path.join(dir, f), "utf8").trim().split(/\r?\n/);
    for (const l of lines) {
      const [acct, sym, side, qty, pe, te, px, tx, dur, pnl] = l.split(",");
      const [bp, bt, sp, st] = side === "Long" ? [pe, te, px, tx] : [px, tx, pe, te];
      (out[acct] ??= []).push([sym, qty, bp, us(bt), dur, us(st), sp, money(pnl)].join("\t"));
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join("\n")]));
}

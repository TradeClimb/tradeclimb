import { Fragment, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Swatch } from "./ui.jsx";
import { dayKey, dayLabel, duration, money, shortAcct, timeLabel, tone } from "../lib/format.js";

const full = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Madrid" });

function Detail({ t, balance }) {
  const pts = t.exitPrice != null && t.entryPrice != null ? (t.direction === "short" ? t.entryPrice - t.exitPrice : t.exitPrice - t.entryPrice) : null;
  const rows = [
    ["Entrada", `${full.format(new Date(t.entryAt))} · ${t.entryPrice?.toFixed(2)}`],
    ["Salida", t.exitAt ? `${full.format(new Date(t.exitAt))} · ${t.exitPrice?.toFixed(2)}` : "—"],
    ["Puntos", pts == null ? "—" : pts.toFixed(2)],
    ["Bruto", money(t.grossPnl)],
    ["Comisión", money(-(t.commission || 0))],
    ["Neto", money(t.netPnl)],
    balance != null && ["Saldo tras el trade", money(balance, false)],
    t.setup && ["Setup", t.setup],
    t.rMultiple != null && ["R", t.rMultiple.toFixed(2)],
    t.emotion && ["Emoción", t.emotion],
    t.notes && ["Notas", t.notes],
  ].filter(Boolean);
  return (
    <dl className="m-0 grid grid-cols-2 gap-x-8 gap-y-2 py-3 text-[13px] sm:grid-cols-4">
      {rows.map(([k, v]) => (
        <div key={k} className="flex flex-col">
          <dt className="text-faint">{k}</dt>
          <dd className="m-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Trades agrupados por dia; cada fila se despliega con su detalle.
 * accounts: para nombre y color. initialBalance: si es de una sola cuenta, muestra el saldo tras cada trade.
 */
export default function TradeTable({ trades, accounts, colors, initialBalance }) {
  const [open, setOpen] = useState(null);
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const ids = accounts.map((a) => String(a._id));

  const balanceAfter = useMemo(() => {
    if (initialBalance == null) return {};
    let b = initialBalance;
    const out = {};
    for (const t of [...trades].sort((x, y) => new Date(x.exitAt || x.entryAt) - new Date(y.exitAt || y.entryAt))) out[t._id] = b += t.netPnl || 0;
    return out;
  }, [trades, initialBalance]);

  const days = useMemo(() => {
    const out = {};
    for (const t of trades) (out[dayKey(t.entryAt)] ??= []).push(t);
    return Object.entries(out).sort(([a], [b]) => b.localeCompare(a));
  }, [trades]);

  return (
    <div className="overflow-x-auto">
      <table className="text-[14px]">
        <thead>
          <tr>
            {["Hora", "Cuenta", "Contrato", "Lado"].map((h) => <th key={h} className="th">{h}</th>)}
            {["Qty", "Duración", "Neto"].map((h) => <th key={h} className="th r">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {days.map(([day, ts]) => {
            const net = ts.reduce((a, t) => a + (t.netPnl || 0), 0);
            return (
              <Fragment key={day}>
                <tr>
                  <th colSpan={7} scope="rowgroup" className="border-b border-line pb-2 pt-6 text-left font-semibold">
                    <span className="flex items-baseline gap-3">
                      {dayLabel(day)}
                      <span className="text-[13px] font-normal text-muted">{ts.length}</span>
                      <span className={`ml-auto ${tone(net)}`}>{money(net)}</span>
                    </span>
                  </th>
                </tr>
                {ts.map((t) => {
                  const id = String(t.account);
                  const isOpen = open === t._id;
                  return (
                    <Fragment key={t._id}>
                      <tr
                        tabIndex={0}
                        aria-expanded={isOpen}
                        onClick={() => setOpen(isOpen ? null : t._id)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setOpen(isOpen ? null : t._id))}
                        className={`cursor-pointer hover:bg-[var(--surface)] ${isOpen ? "bg-[var(--surface)]" : ""}`}
                      >
                        <td className="td">{timeLabel(t.entryAt)}</td>
                        <td className="td">
                          <Link to={`/cuenta/${id}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1.5 text-fg no-underline hover:underline">
                            <Swatch color={colors?.[ids.indexOf(id) % colors.length]} />{shortAcct(numberOf[id])}
                          </Link>
                        </td>
                        <td className="td">{t.symbol}</td>
                        <td className="td">{t.direction === "short" ? "Corto" : "Largo"}</td>
                        <td className="td r">{t.qty}</td>
                        <td className="td r">{duration(t.durationSec)}</td>
                        <td className={`td r ${tone(t.netPnl)}`}>{money(t.netPnl)}</td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[var(--surface)]">
                          <td colSpan={7} className="px-3"><Detail t={t} balance={balanceAfter[t._id]} /></td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

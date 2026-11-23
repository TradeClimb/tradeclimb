import { Link, useParams } from "react-router-dom";
import Ascent from "../components/Ascent.jsx";
import TradeTable from "../components/TradeTable.jsx";
import { EquityChart } from "../components/Charts.jsx";
import { Figure, Section, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, dayKey, dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";

const TYPE = { EV: "Evaluación", RST: "Reset", ACT: "Activación", MEN: "Cuota", PY: "Payout", RF: "Devolución", CM: "Comisión" };

/** Detalle de una cuenta: su recorrido, su dinero, sus dias y sus trades. */
export default function Account() {
  const { id } = useParams();
  const { data, error, loading } = useApi(["/accounts", ["/trades", { account: id }], ["/movements", { account: id }]], [id]);
  const [accounts, trades, moves] = data || [[], [], []];
  const a = accounts.find((x) => String(x._id) === id);
  const color = ACCOUNT_COLORS[Math.max(0, accounts.indexOf(a)) % ACCOUNT_COLORS.length];

  // Por dia: entradas, neto y saldo al cierre.
  const days = [];
  if (a) {
    let bal = a.initialBalance;
    const by = {};
    for (const t of trades) (by[dayKey(t.entryAt)] ??= []).push(t);
    for (const [d, ts] of Object.entries(by).sort(([x], [y]) => x.localeCompare(y))) {
      const net = ts.reduce((s, t) => s + (t.netPnl || 0), 0);
      bal += net;
      days.push({ d, n: ts.length, net, bal, dll: a.state.dll != null && net <= -a.state.dll });
    }
  }
  const real = (a?.money?.payouts ?? 0) - (a?.money?.fees ?? 0);

  return (
    <Status error={error || (!loading && data && !a ? "Cuenta no encontrada." : null)} loading={loading && !data}>
      {a && (
        <>
          <Link to="/" className="w-fit text-[13px] text-muted no-underline hover:text-fg">← Rotación</Link>
          {a.status === "active" ? (
            <ul className="-mt-6 m-0 list-none p-0"><Ascent account={a} /></ul>
          ) : (
            <header className="flex flex-col gap-1">
              <h1>{shortAcct(a.externalAccountNumber)}</h1>
              <span className="font-mono text-[12px] text-faint">{a.code}</span>
              {a.status === "burned" &&
                (a.postMortemUrl ? (
                  <a href={a.postMortemUrl} target="_blank" rel="noreferrer" className="w-fit text-[13px]">Post-mortem ↗</a>
                ) : (
                  <span className="tag tag-bad w-fit">sin post-mortem</span>
                ))}
            </header>
          )}

          <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
            <Figure label="neto real" value={money(real)} toneClass={tone(real)} />
            {a.status !== "active" && <Figure label="cuota" value={money(a.money?.fees ?? 0, false)} />}
            <Figure label="máx. avance" value={a.path?.maxProgress == null ? "—" : pct(a.path.maxProgress)} />
            <Figure label="colchón mín." value={a.path?.minCushion == null ? "—" : money(a.path.minCushion, false)} toneClass={a.path?.minCushion <= 0 ? "text-neg" : ""} />
          </div>

          <Section title="Días">
            {days.length ? (
              <table className="text-[14px]">
                <thead><tr><th className="th">Día</th>{["Trades", "Neto", "Saldo al cierre"].map((h) => <th key={h} className="th r">{h}</th>)}<th className="th" /></tr></thead>
                <tbody>
                  {[...days].reverse().map((x) => (
                    <tr key={x.d}>
                      <td className="td">{dayLabel(x.d)}</td>
                      <td className="td r">{x.n}</td>
                      <td className={`td r ${tone(x.net)}`}>{money(x.net)}</td>
                      <td className="td r">{money(x.bal, false)}</td>
                      <td className="td">{x.dll && <span className="tag tag-bad">DLL</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>Sin trades.</Empty>}
          </Section>

          <Section title="P&L acumulado">
            {trades.length ? <EquityChart trades={trades.map((t) => ({ ...t, accountNumber: a.externalAccountNumber }))} accounts={[id]} colors={[color]} /> : <Empty>Sin trades.</Empty>}
          </Section>

          <Section title="Trades">
            {trades.length ? <TradeTable trades={trades} accounts={accounts} colors={ACCOUNT_COLORS} initialBalance={a.initialBalance} /> : <Empty>Sin trades.</Empty>}
          </Section>

          <Section title="Movimientos">
            {moves.length ? (
              <table className="text-[14px]">
                <tbody>
                  {moves.map((m) => (
                    <tr key={m._id}>
                      <td className="td">{dayLabel(dayKey(m.date))}</td>
                      <td className="td font-mono text-[12px] text-faint">{m.code}</td>
                      <td className="td">{TYPE[m.type] ?? m.type}</td>
                      <td className={`td r ${m.type === "PY" || m.type === "RF" ? "text-pos" : "text-neg"}`}>{money(m.type === "PY" || m.type === "RF" ? m.amount : -m.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>Sin movimientos.</Empty>}
          </Section>
        </>
      )}
    </Status>
  );
}

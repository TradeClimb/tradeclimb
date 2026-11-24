import { Link, useParams } from "react-router-dom";
import Ascent from "../components/Ascent.jsx";
import TradeTable from "../components/TradeTable.jsx";
import { EquityChart } from "../components/Charts.jsx";
import { Figure, Section, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, dayKey, dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";

const TYPE = { EV: "Evaluación", RST: "Reset", ACT: "Activación", MEN: "Cuota", PY: "Payout", RF: "Devolución", CM: "Comisión" };

/** Simulacion: los mismos trades cumpliendo las reglas, acumuladas. Exportada para el post-mortem global. */
export function WithRules({ rows, fee = 0 }) {
  return (
    <div>
      <div className="text-[12px] uppercase tracking-wide text-faint">Cumpliendo las reglas (mismas entradas y salidas)</div>
      <table className="mt-1 text-[14px]">
        <thead><tr><th className="th">Escenario</th>{["P&L de la cuenta", "Cuota ahorrada", "Cuenta"].map((h) => <th key={h} className="th r">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="td">{r.label}</td>
              <td className={`td r ${tone(r.net)}`}>{money(r.net)}</td>
              <td className="td r">{r.key === "real" ? "—" : money(r.saved ?? (r.survives ? fee : 0), false)}</td>
              <td className="td r">
                {r.alive != null ? `${r.alive} de ${r.of} vivas` : <span className={`tag ${r.survives ? "tag-ok" : "tag-dead"}`}>{r.survives ? "viva" : "quemada"}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Post-mortem de una quemada: las cifras salen de los trades; causa, fallos y cambios los escribe Claude. */
function PostMortem({ a }) {
  const s = a.pmStats;
  const pm = a.postMortem;
  const List = ({ title, items }) =>
    items?.length ? (
      <div>
        <div className="text-[12px] uppercase tracking-wide text-faint">{title}</div>
        <ul className="m-0 mt-1 pl-5 text-[14px]">{items.map((x) => <li key={x}>{x}</li>)}</ul>
      </div>
    ) : null;
  return (
    <Section title="Post-mortem">
      <div className="flex flex-col gap-5">
        {s && (
          <>
            <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
              <Figure label={`por encima de ${a.riskMicros ?? 1} micro`} value={`${s.overRule.n} de ${s.entries}`} />
              <Figure label="neto de esas entradas" value={money(s.overRule.net)} toneClass={tone(s.overRule.net)} />
              <Figure label="solapadas" value={`${s.overlaps.n} · ${money(s.overlaps.net)}`} />
              {s.dllDays != null && <Figure label="días con DLL" value={`${s.dllDays} de ${s.days}`} />}
            </div>
            <table className="text-[14px]">
              <thead><tr><th className="th">Tamaño</th>{["Entradas", "Ganadoras", "Neto"].map((h) => <th key={h} className="th r">{h}</th>)}</tr></thead>
              <tbody>
                {s.bySize.map((x) => (
                  <tr key={x.size}>
                    <td className="td">{x.size} micro{x.size === "1" ? "" : "s"}</td>
                    <td className="td r">{x.n}</td>
                    <td className="td r">{x.wins}</td>
                    <td className={`td r ${tone(x.net)}`}>{money(x.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {s.withRules && <WithRules rows={s.withRules} fee={a.money?.fees ?? 0} />}
          </>
        )}
        {pm?.cause ? (
          <>
            {pm.cause && <p className="m-0 text-[14px]">{pm.cause}</p>}
            <List title="Qué falló o faltó" items={pm.failed} />
            <List title="Qué cambia" items={pm.changes} />
            {pm.decision && <div className="text-[13px] text-muted">{pm.decision}</div>}
          </>
        ) : (
          <span className="tag tag-bad w-fit">sin post-mortem escrito</span>
        )}
      </div>
    </Section>
  );
}

const PHASE = { phase_1: "evaluación", phase_2: "fase 2", phase_3: "fase 3", funded: "fondeada" };

/** Los numeros de plataforma que ha tenido la cuenta, si son mas de uno. */
function Numbers({ a }) {
  if ((a.numbers?.length ?? 0) < 2) return null;
  return (
    <span className="text-[12px] text-faint">
      {a.numbers.map((n) => `${shortAcct(n.number)} (${PHASE[n.phase] ?? n.phase}, ${dayLabel(dayKey(n.from))})`).join(" → ")}
    </span>
  );
}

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
    // Cada numero nuevo (fondeada, o el que da la firma tras un payout) arranca con su saldo inicial.
    const legs = (a.numbers ?? []).slice(1).map((n) => ({ day: dayKey(n.from), start: n.startBalance ?? a.initialBalance }));
    const by = {};
    for (const t of trades) (by[dayKey(t.entryAt)] ??= []).push(t);
    for (const [d, ts] of Object.entries(by).sort(([x], [y]) => x.localeCompare(y))) {
      while (legs.length && legs[0].day <= d) bal = legs.shift().start;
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
            <>
              <ul className="-mt-6 m-0 list-none p-0"><Ascent account={a} /></ul>
              <Numbers a={a} />
            </>
          ) : (
            <header className="flex flex-col gap-1">
              <h1>{shortAcct(a.externalAccountNumber)}</h1>
              <span className="font-mono text-[12px] text-faint">{a.code}</span>
              <Numbers a={a} />
            </header>
          )}

          <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
            <Figure label="neto" value={money(real)} toneClass={tone(real)} />
            {a.status === "active" && <Figure label="máx. avance" value={a.path?.maxProgress == null ? "—" : pct(a.path.maxProgress)} />}
            <Figure label="colchón" value={a.path?.minCushion == null ? "—" : money(a.path.minCushion, false)} toneClass={a.path?.minCushion <= 0 ? "text-neg" : ""} />
          </div>

          {a.status === "burned" && <PostMortem a={a} />}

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

import { useState } from "react";
import { Link } from "react-router-dom";
import { EquityChart, HourChart } from "../components/Charts.jsx";
import { PageHead, Figure, Section, Status, Empty, Segmented } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { WithRules } from "./Account.jsx";
import { lostToRules } from "../lib/postmortem.js";
import { ACCOUNT_COLORS, dayKey, dayLabel, duration, money, pct, shortAcct, tone } from "../lib/format.js";

const num = (v) => (v == null || !Number.isFinite(v) ? "—" : v.toFixed(2));



/** Escala de 0 a 100%: lo que aciertas (con su intervalo) frente a lo que necesitas. */
function EdgeScale({ e }) {
  const at = (v) => `${(v * 100).toFixed(1)}%`;
  const ok = e.breakEvenP != null && e.p >= e.breakEvenP;
  return (
    <div
      role="img"
      aria-label={`Aciertas el ${pct(e.p)}, entre ${pct(e.ic95?.[0])} y ${pct(e.ic95?.[1])}. Necesitas el ${pct(e.breakEvenP)}.`}
      className="relative mx-1 pb-8 pt-9"
    >
      <div className="relative h-[6px] rounded-full bg-surface-2">
        {e.breakEvenP != null && (
          <div className="absolute inset-y-0 right-0 rounded-r-full bg-[var(--pos-soft)]" style={{ left: at(e.breakEvenP) }} />
        )}
        {e.ic95 && (
          <div className="absolute -top-[4px] h-[14px] rounded-sm" style={{ left: at(e.ic95[0]), width: `${((e.ic95[1] - e.ic95[0]) * 100).toFixed(1)}%`, background: ok ? "var(--pos-soft)" : "var(--neg-soft)", border: `1px solid ${ok ? "var(--pos)" : "var(--neg)"}` }} />
        )}
        <div className="absolute -top-[9px] h-[24px] w-[3px] -translate-x-1/2 rounded-sm bg-fg" style={{ left: at(e.p) }} />
        {e.breakEvenP != null && <div className="absolute -top-[12px] h-[30px] w-px -translate-x-1/2 bg-gold" style={{ left: at(e.breakEvenP) }} />}
      </div>
      <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold" style={{ left: at(e.p) }}>aciertas {pct(e.p)}</span>
      {e.breakEvenP != null && (
        <span className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-[13px] text-gold" style={{ left: at(e.breakEvenP) }}>necesitas {pct(e.breakEvenP)}</span>
      )}
      <span className="absolute bottom-0 left-0 text-[12px] text-faint">0%</span>
      <span className="absolute bottom-0 right-0 text-[12px] text-faint">100%</span>
    </div>
  );
}

/** Tabla de resultado por una clave (lado, activo). */
function Cut({ title, rows, label }) {
  return (
    <Section title={title}>
      {rows?.length ? (
        <table className="text-[14px]">
          <thead><tr><th className="th">{label}</th>{["Entradas", "Acierto", "Neto"].map((h) => <th key={h} className="th r">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td className="td">{r.key === "long" ? "Largo" : r.key === "short" ? "Corto" : r.key}</td>
                <td className="td r">{r.entries}</td>
                <td className="td r">{pct(r.wins / r.entries)}</td>
                <td className={`td r ${tone(r.net)}`}>{money(r.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <Empty>Sin trades.</Empty>}
    </Section>
  );
}

/** Post-mortem de todas las quemadas: suma lo que calcula cada cuenta y lo que se habria ahorrado cumpliendo las reglas. */
function GlobalPostMortem({ accounts }) {
  if (!accounts.length) return null;
  const n = accounts.length;
  const add = (f) => accounts.reduce((s, a) => s + f(a.pmStats), 0);
  const over = { n: add((s) => s.overRule.n), net: add((s) => s.overRule.net) };
  const entries = add((s) => s.entries);
  // Lo ahorrado es dinero real: la cuota de cada cuenta que habria seguido viva (no habria que reponerla).
  const fee = (a) => a.money?.fees ?? 0;
  const rows = accounts[0].pmStats.withRules.map((r, i) => {
    const alive = accounts.filter((a) => a.pmStats.withRules[i].survives);
    return { key: r.key, label: r.label, net: add((s) => s.withRules[i].net), alive: alive.length, of: n, saved: alive.reduce((s, a) => s + fee(a), 0) };
  });
  const saved = lostToRules(accounts);
  const fees = accounts.reduce((s, a) => s + fee(a), 0);
  return (
    <Section title="Post-mortem global" hint={`${n} cuentas quemadas`}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
          <Figure big label="perdido en cuotas por no cumplir las reglas" value={money(-saved)} toneClass={saved > 0 ? "text-neg" : ""} />
          <Figure label="cuentas que habrían seguido vivas" value={`${rows[rows.length - 1].alive} de ${n}`} />
          <Figure label="cuotas perdidas" value={money(fees, false)} />
          <Figure label={`entradas por encima de 1 micro`} value={`${over.n} de ${entries} · ${money(over.net)}`} />
        </div>
        <WithRules rows={rows} />
      </div>
    </Section>
  );
}

export default function Stats() {
  const [acct, setAcct] = useState("");
  const params = acct ? { account: acct } : undefined;
  const { data, error, loading } = useApi(["/accounts", ["/stats/overview", params], "/trades", "/accounts/summary"], [acct]);
  const [accounts, ov, trades, sum] = data || [[], null, [], null];
  const selected = accounts.find((a) => String(a._id) === acct);
  // Mejor y peor dia solo tienen sentido sobre el total o en una fondeada.
  const showDays = !acct || selected?.phase === "funded";
  const r = ov?.ratios;
  // Curva solo de cuentas abiertas (o de la elegida).
  const ids = accounts.map((a) => String(a._id));
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const curveIds = acct ? [acct] : accounts.filter((a) => a.status === "active").map((a) => String(a._id));
  const curve = trades.filter((t) => curveIds.includes(String(t.account))).map((t) => ({ ...t, accountNumber: numberOf[String(t.account)] }));
  const curveAccts = curveIds.filter((id) => curve.some((t) => String(t.account) === id));
  const e = ov?.edge;
  const d = ov?.discipline;

  return (
    <>
      <PageHead title="Rendimiento" />

      <Status error={error} loading={loading && !data}>
        {sum && (
          <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
            <Figure big label="cuentas" value={sum.played} />
            <Figure label="tasa de paso" value={sum.passRate == null ? "—" : pct(sum.passRate)} />
            <Figure label="tasa de quema" value={sum.burnRate == null ? "—" : pct(sum.burnRate)} />
          </div>
        )}

        <Section title="Cuentas">
          {accounts.length ? (
            <div className="overflow-x-auto">
              <table className="text-[14px]">
                <thead>
                  <tr>
                    {["Cuenta", "Código", "Plan", "Resultado", "Abierta"].map((h) => <th key={h} className="th">{h}</th>)}
                    {["Días", "Entradas", "Máx. avance", "Colchón mín.", "Cuota", "Cobrado", "Neto real"].map((h) => <th key={h} className="th r">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((a) => {
                    const end = a.closedAt ? new Date(a.closedAt) : new Date();
                    const life = Math.max(0, Math.round((end - new Date(a.openedAt)) / 864e5));
                    const real = (a.money?.payouts ?? 0) - (a.money?.fees ?? 0);
                    const res = a.status === "burned" ? ["quemada", "tag-dead"] : a.status === "passed" ? ["pasada", "tag-ok"] : a.phase === "funded" ? ["fondeada", "tag-ok"] : ["en curso", "tag-quiet"];
                    return (
                      <tr key={a._id}>
                        <td className="td font-medium"><Link to={`/cuenta/${a._id}`} className="text-fg no-underline hover:underline">{shortAcct(a.externalAccountNumber)}</Link></td>
                        <td className="td font-mono text-[12px] text-faint">{a.code ?? "—"}</td>
                        <td className="td">{[a.firm?.name, a.plan?.name].filter(Boolean).join(" ")}</td>
                        <td className="td"><span className={`tag ${res[1]}`}>{res[0]}</span></td>
                        <td className="td">{dayLabel(dayKey(a.openedAt))}</td>
                        <td className="td r">{life}</td>
                        <td className="td r">{a.entries ?? "—"}</td>
                        <td className="td r">{a.path?.maxProgress == null ? "—" : pct(a.path.maxProgress)}</td>
                        <td className={`td r ${a.path?.minCushion <= 0 ? "text-neg" : ""}`}>{a.path?.minCushion == null ? "—" : money(a.path.minCushion, false)}</td>
                        <td className="td r">{money(a.money?.fees ?? 0, false)}</td>
                        <td className="td r">{money(a.money?.payouts ?? 0, false)}</td>
                        <td className={`td r ${tone(real)}`}>{money(real)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin cuentas.</Empty>}
        </Section>

        <GlobalPostMortem accounts={accounts.filter((a) => a.status === "burned" && a.pmStats)} />

        <details className="section">
          <summary className="section-head cursor-pointer"><h2 className="inline">Ejecución</h2></summary>
          <div className="flex flex-col gap-8">
            <Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />
        {e && e.p != null && (
          <Section
            title={e.b == null ? "Sin pérdidas todavía" : e.p >= e.breakEvenP ? "Aciertas más de lo que necesitas" : "Aciertas menos de lo que necesitas"}
            hint={`${e.entries} entradas`}
          >
            <EdgeScale e={e} />
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <Figure label="ganancia media" value={money(e.avgWin, false)} toneClass="text-pos" />
              <Figure label="pérdida media" value={money(e.avgLoss, false)} toneClass="text-neg" />
              <Figure label="esperanza por entrada" value={e.p != null && e.avgWin != null && e.avgLoss != null ? money(e.p * e.avgWin - (1 - e.p) * e.avgLoss) : "—"} toneClass={tone(e.expectancyR)} />
            </div>
          </Section>
        )}

        {r && (
          <Section title="Ratios" hint={`${r.days} días`}>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
              <Figure label="ROI (P&L neto / cuotas)" value={r.roiFees == null ? "—" : `${(r.roiFees * 100).toFixed(1)}%`} toneClass={tone(r.roiFees)} />
              <Figure label="Sharpe" value={num(r.sharpe)} toneClass={tone(r.sharpe)} />
              <Figure label="Sortino" value={num(r.sortino)} toneClass={tone(r.sortino)} />
              <Figure label="profit factor" value={ov.summary.profitFactor === Infinity ? "∞" : num(ov.summary.profitFactor)} />
              {showDays && <Figure label="mejor día" value={money(r.bestDay)} toneClass={tone(r.bestDay)} />}
              {showDays && <Figure label="peor día" value={money(r.worstDay)} toneClass={tone(r.worstDay)} />}
            </div>
          </Section>
        )}

        {d && (
          <Section title="Disciplina" hint={`${d.entries} entradas`}>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="posiciones solapadas" value={d.overlaps} toneClass={d.overlaps ? "text-neg" : ""} />
              <Figure label="reentradas a menos de 2 min de una pérdida" value={d.revenge} toneClass={d.revenge ? "text-neg" : ""} />
              <Figure label="entradas por día" value={d.perDayAvg == null ? "—" : d.perDayAvg.toFixed(1)} note={d.perDayMax != null ? `máximo ${d.perDayMax}` : null} />
              <Figure label="duración ganadoras / perdedoras" value={`${duration(d.durWin)} / ${duration(d.durLoss)}`} toneClass={d.durLoss > d.durWin ? "text-neg" : ""} />
            </div>
          </Section>
        )}

        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-3">
          <Section title="Por hora de entrada">
            {ov?.byHour?.length ? <HourChart rows={ov.byHour} /> : <Empty>Sin trades.</Empty>}
          </Section>
          <Cut title="Por lado" label="Lado" rows={ov?.byDirection} />
          <Cut title="Por activo" label="Activo" rows={ov?.bySymbol} />
        </div>
        <Section title="P&L acumulado">
          {curve.length ? <EquityChart trades={curve} accounts={curveAccts} colors={curveAccts.map((id) => ACCOUNT_COLORS[ids.indexOf(id) % ACCOUNT_COLORS.length])} /> : <Empty>Sin trades.</Empty>}
        </Section>
          </div>
        </details>
      </Status>
    </>
  );
}

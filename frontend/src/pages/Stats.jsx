import { useState } from "react";
import { EquityChart, HourChart } from "../components/Charts.jsx";
import { PageHead, Figure, Section, Status, Empty, Segmented } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, money, pct, shortAcct, tone } from "../lib/format.js";


const pct1 = (v) => (v == null || !Number.isFinite(v) ? "—" : `${(v * 100).toFixed(1)}%`);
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

export default function Stats() {
  const [acct, setAcct] = useState("");
  const params = acct ? { account: acct } : undefined;
  const { data, error, loading } = useApi(["/accounts", ["/stats/overview", params], ["/stats/by-setup", params], "/trades"], [acct]);
  const [accounts, ov, setups, trades] = data || [[], null, [], []];
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const e = ov?.edge;
  const r = ov?.ratios;
  // Curva solo de cuentas abiertas (o de la elegida).
  const ids = accounts.map((a) => String(a._id));
  const curveIds = acct ? [acct] : accounts.filter((a) => a.status === "active").map((a) => String(a._id));
  const curve = trades.filter((t) => curveIds.includes(String(t.account))).map((t) => ({ ...t, accountNumber: numberOf[String(t.account)] }));
  const curveAccts = curveIds.filter((id) => curve.some((t) => String(t.account) === id));

  return (
    <>
      <PageHead
        title="Rendimiento"
        aside={<Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />}
      />

      <Status error={error} loading={loading && !data}>
        {r && (
          <Section title="Ratios" hint={`${r.days} días`}>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="ROI sobre capital" value={pct1(r.roiCapital)} toneClass={tone(r.roiCapital)} />
              <Figure label="ROI sobre cuotas" value={pct1(r.roiFees)} toneClass={tone(r.roiFees)} />
              <Figure label="Sharpe" value={num(r.sharpe)} toneClass={tone(r.sharpe)} />
              <Figure label="Sortino" value={num(r.sortino)} toneClass={tone(r.sortino)} />
              <Figure label="profit factor" value={ov.summary.profitFactor === Infinity ? "∞" : num(ov.summary.profitFactor)} />
              <Figure label="payoff (ganancia / pérdida media)" value={num(e?.b)} />
              <Figure label="esperanza por trade" value={money(ov.summary.expectancy)} toneClass={tone(ov.summary.expectancy)} />
              <Figure label="factor de recuperación" value={num(r.recoveryFactor)} toneClass={tone(r.recoveryFactor)} />
              <Figure label="drawdown máximo" value={money(r.maxDrawdown)} note={pct1(r.maxDrawdownPct)} toneClass={r.maxDrawdown < 0 ? "text-neg" : ""} />
              <Figure label="días ganadores" value={pct(r.winningDays)} />
              <Figure label="mejor / peor día" value={`${money(r.bestDay)} / ${money(r.worstDay)}`} />
              <Figure label="racha máx. de pérdidas" value={r.maxLossStreak} />
            </div>
          </Section>
        )}

        {e && e.p != null && (
          <Section
            title={e.b == null ? "Sin pérdidas todavía" : e.p >= e.breakEvenP ? "Aciertas más de lo que necesitas" : "Aciertas menos de lo que necesitas"}
            hint={`${e.entries} entradas (${e.trades} trades).${e.sampleOk ? "" : " Muestra insuficiente: menos de 30."}`}
          >
            <EdgeScale e={e} />
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="acierto" value={pct(e.p)} note={e.ic95 ? `${pct(e.ic95[0])}–${pct(e.ic95[1])} (95%)` : null} />
              <Figure label="acierto necesario" value={pct(e.breakEvenP)} toneClass={e.p < e.breakEvenP ? "text-neg" : "text-pos"} />
              <Figure label="ganancia media / pérdida media" value={`${money(e.avgWin, false)} / ${money(e.avgLoss, false)}`} />
              <Figure label="esperanza por entrada" value={e.expectancyR == null ? "—" : money(e.expectancyR * e.avgLoss)} toneClass={tone(e.expectancyR)} note={e.expectancyRLow == null ? null : `peor caso ${money(e.expectancyRLow * e.avgLoss)}`} />
            </div>
          </Section>
        )}

        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <Section title="P&L por hora de entrada">
            {ov?.byHour?.length ? <HourChart rows={ov.byHour} /> : <Empty>Sin trades.</Empty>}
          </Section>
          <Section title="Por setup">
            {setups.length ? (
              <table className="text-[13px]">
                <thead><tr><th className="th">Setup</th>{["Trades", "Win rate", "PF", "Neto"].map((h) => <th key={h} className="th r">{h}</th>)}</tr></thead>
                <tbody>
                  {setups.map((s) => (
                    <tr key={s.setup}>
                      <td className="td">{s.setup}</td>
                      <td className="td r">{s.trades}</td>
                      <td className="td r">{pct(s.winRate)}</td>
                      <td className="td r">{s.profitFactor == null ? "∞" : s.profitFactor.toFixed(2)}</td>
                      <td className={`td r ${tone(s.net)}`}>{money(s.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>Sin setups etiquetados.</Empty>}
          </Section>
        </div>

        <Section title="P&L acumulado">
          {curve.length ? <EquityChart trades={curve} accounts={curveAccts} colors={curveAccts.map((id) => ACCOUNT_COLORS[ids.indexOf(id) % ACCOUNT_COLORS.length])} /> : <Empty>Sin trades.</Empty>}
        </Section>
      </Status>
    </>
  );
}

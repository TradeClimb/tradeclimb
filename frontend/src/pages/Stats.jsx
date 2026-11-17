import { useState } from "react";
import { HourChart } from "../components/Charts.jsx";
import { PageHead, Figure, Section, Status, Empty, Segmented } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";

const L = (v) => (v == null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`);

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
  const { data, error, loading } = useApi(["/accounts", ["/stats/overview", params], ["/stats/by-setup", params]], [acct]);
  const [accounts, ov, setups] = data || [[], null, []];
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const e = ov?.edge;

  return (
    <>
      <PageHead
        title="Ventaja"
        aside={<Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />}
      >
        Si lo que aciertas no supera lo que necesitas acertar, no hay ventaja. Las salidas parciales de una misma entrada cuentan como una sola decisión.
      </PageHead>

      <Status error={error} loading={loading && !data}>
        {e && e.p != null && (
          <Section
            title={e.b == null ? "Aún no hay pérdidas para medir b" : e.p >= e.breakEvenP ? "Aciertas más de lo que necesitas" : "Aciertas menos de lo que necesitas"}
            hint={`${e.entries} entradas (${e.trades} trades).${e.sampleOk ? "" : " Con menos de 30 no se puede afirmar ventaja: el intervalo es demasiado ancho."}`}
          >
            <EdgeScale e={e} />
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <Figure label="aciertas (p)" value={pct(e.p)} note={e.ic95 ? `entre ${pct(e.ic95[0])} y ${pct(e.ic95[1])} con un 95% de confianza` : null} />
              <Figure label="necesitas acertar" value={pct(e.breakEvenP)} note="con tu ratio b" toneClass={e.p < e.breakEvenP ? "text-neg" : "text-pos"} />
              <Figure label="ratio b" value={e.b == null ? "—" : e.b.toFixed(2)} note={`ganas ${money(e.avgWin, false)} de media y pierdes ${money(e.avgLoss, false)}`} />
              <Figure label="ventaja por entrada, en pérdidas medias" value={L(e.expectancyR)} toneClass={tone(e.expectancyR)} note={`${L(e.expectancyRLow)} en el peor caso razonable`} />
            </div>
          </Section>
        )}

        <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <Section title="P&L por hora de entrada" hint="Hora de Madrid">
            {ov?.byHour?.length ? <HourChart rows={ov.byHour} /> : <Empty>Sin trades.</Empty>}
          </Section>
          <Section title="Por setup" hint="Etiqueta los trades en Trades para llenar esta tabla">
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

        <Section title="Resumen por día">
          {ov?.byDay?.length ? (
            <div className="overflow-x-auto">
              <table className="text-[13px]">
                <thead>
                  <tr>
                    <th className="th">Día</th><th className="th">Cuenta</th>
                    {["Trades", "Win rate", "Comisiones", "Neto", "Peor trade"].map((h) => <th key={h} className="th r">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[...ov.byDay].reverse().map((r) => (
                    <tr key={`${r.day}${r.account}`}>
                      <td className="td">{dayLabel(r.day)}</td>
                      <td className="td">{shortAcct(numberOf[r.account])}</td>
                      <td className="td r">{r.trades}</td>
                      <td className="td r">{pct(r.wins / r.trades)}</td>
                      <td className="td r text-muted">{money(-r.commission)}</td>
                      <td className={`td r ${tone(r.pnl)}`}>{money(r.pnl)}</td>
                      <td className={`td r ${tone(r.worst)}`}>{money(r.worst)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin trades.</Empty>}
        </Section>
      </Status>
    </>
  );
}

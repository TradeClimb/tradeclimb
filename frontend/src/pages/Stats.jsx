import { useState } from "react";
import { HourChart } from "../components/Charts.jsx";
import { Kpi, KpiGrid, Panel, Status, Empty, Segmented } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";

const L = (v) => (v == null ? "—" : `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}`);

export default function Stats() {
  const [acct, setAcct] = useState("");
  const params = acct ? { account: acct } : undefined;
  const { data, error, loading } = useApi(["/accounts", ["/stats/overview", params], ["/stats/by-setup", params]], [acct]);
  const [accounts, ov, setups] = data || [[], null, []];
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const e = ov?.edge;

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight">Estadísticas</h1>
          <p className="mt-1 text-[13px] text-muted">Las salidas parciales de una misma entrada cuentan como una decisión.</p>
        </div>
        <Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />
      </header>

      <Status error={error} loading={loading && !data}>
        {e && (
          <Panel title="Ventaja medida (p y b)" note={`${e.entries} entradas · ${e.trades} trades${e.sampleOk ? "" : " · muestra corta (<30): no permite afirmar ventaja"}`}>
            <KpiGrid>
              <Kpi label="Acierto p" value={pct(e.p)} detail={e.ic95 ? `IC 95%: ${pct(e.ic95[0])}–${pct(e.ic95[1])}` : null} />
              <Kpi label="Ratio b" value={e.b == null ? "—" : e.b.toFixed(2)} toneClass={e.b >= 1 ? "text-pos" : "text-neg"} detail={`Gan. media ${money(e.avgWin)} · pérd. media ${money(e.avgLoss == null ? null : -e.avgLoss)}`} />
              <Kpi label="p de equilibrio" value={pct(e.breakEvenP)} toneClass={e.p < e.breakEvenP ? "text-neg" : ""} detail="Acierto mínimo con tu b" />
              <Kpi label="Ventaja por entrada" value={`${L(e.expectancyR)} × pérd. media`} toneClass={tone(e.expectancyR)} detail={`Con el extremo bajo del IC: ${L(e.expectancyRLow)}`} />
            </KpiGrid>
          </Panel>
        )}

        <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-3">
          <Panel title="P&L por hora de entrada" note="Hora de Madrid">
            {ov?.byHour?.length ? <HourChart rows={ov.byHour} /> : <Empty>Sin trades.</Empty>}
          </Panel>
          <Panel title="Por setup" note="Etiqueta los trades en Trades para llenar esta tabla">
            {setups.length ? (
              <table className="text-[13px]">
                <thead><tr><th className="th">Setup</th>{["Trades", "Win rate", "PF", "Neto"].map((h) => <th key={h} className="th text-right">{h}</th>)}</tr></thead>
                <tbody>
                  {setups.map((s) => (
                    <tr key={s.setup}>
                      <td className="td">{s.setup}</td>
                      <td className="td num text-right">{s.trades}</td>
                      <td className="td num text-right">{pct(s.winRate)}</td>
                      <td className="td num text-right">{s.profitFactor == null ? "∞" : s.profitFactor.toFixed(2)}</td>
                      <td className={`td num text-right ${tone(s.net)}`}>{money(s.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <Empty>Sin setups etiquetados.</Empty>}
          </Panel>
        </div>

        <Panel title="Resumen por día">
          {ov?.byDay?.length ? (
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="text-[13px]">
                <thead>
                  <tr>
                    <th className="th">Día</th><th className="th">Cuenta</th>
                    {["Trades", "Win rate", "Comisiones", "Neto", "Peor trade"].map((h) => <th key={h} className="th text-right">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {[...ov.byDay].reverse().map((r) => (
                    <tr key={`${r.day}${r.account}`}>
                      <td className="td num">{dayLabel(r.day)}</td>
                      <td className="td">{shortAcct(numberOf[r.account])}</td>
                      <td className="td num text-right">{r.trades}</td>
                      <td className="td num text-right">{pct(r.wins / r.trades)}</td>
                      <td className="td num text-right text-muted">{money(-r.commission)}</td>
                      <td className={`td num text-right ${tone(r.pnl)}`}>{money(r.pnl)}</td>
                      <td className={`td num text-right ${tone(r.worst)}`}>{money(r.worst)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin trades.</Empty>}
        </Panel>
      </Status>
    </>
  );
}

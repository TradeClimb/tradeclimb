import { useMemo, useState } from "react";
import AccountCard from "../components/AccountCard.jsx";
import { EquityChart, DailyChart } from "../components/Charts.jsx";
import { Kpi, KpiGrid, Panel, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, money, pct, shortAcct, tone } from "../lib/format.js";

export default function Dashboard() {
  const { data, error, loading } = useApi(["/accounts", "/trades", "/stats/overview"]);
  const [selected, setSelected] = useState(null);
  const [accounts, trades, overview] = data || [[], [], null];

  const ids = useMemo(() => accounts.map((a) => String(a._id)), [accounts]);
  const colorOf = (id) => ACCOUNT_COLORS[ids.indexOf(String(id)) % ACCOUNT_COLORS.length];
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const shown = selected ? trades.filter((t) => String(t.account) === selected) : trades;
  const shownIds = selected ? [selected] : ids.filter((id) => trades.some((t) => String(t.account) === id));
  const active = accounts.filter((a) => a.status === "active");
  const s = overview?.summary;
  const dll = accounts.find((a) => a.state.dll)?.state.dll;

  return (
    <>
      <header>
        <h1 className="text-[26px] font-bold tracking-tight">Resumen</h1>
        <p className="mt-1 text-[13px] text-muted">
          {active.length} cuentas activas · P&amp;L neto de comisiones · horas de Madrid
        </p>
      </header>

      <Status error={error} loading={loading && !data}>
        {s && (
          <KpiGrid>
            <Kpi label="P&L neto" value={money(s.net)} toneClass={tone(s.net)} detail={`Comisiones ${money(-s.commission)}`} />
            <Kpi label="Trades" value={s.trades} detail={`${s.contracts} contratos`} />
            <Kpi label="Win rate" value={pct(s.winRate)} />
            <Kpi label="Profit factor" value={s.profitFactor == null ? (s.trades ? "∞" : "—") : s.profitFactor.toFixed(2)} toneClass={s.profitFactor >= 1 ? "text-pos" : "text-neg"} />
            <Kpi label="Ventaja (p · b)" value={overview.edge.p == null ? "—" : `${pct(overview.edge.p)} · ${overview.edge.b?.toFixed(2) ?? "—"}`} detail={overview.edge.breakEvenP ? `Necesitas p ≥ ${pct(overview.edge.breakEvenP)}` : null} toneClass={overview.edge.expectancyR > 0 ? "text-pos" : "text-neg"} />
            <Kpi label="Max drawdown" value={money(s.maxDrawdown)} toneClass={s.maxDrawdown < 0 ? "text-neg" : ""} />
          </KpiGrid>
        )}

        {accounts.length ? (
          <section aria-label="Cuentas" className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-3">
            {accounts.map((a) => (
              <AccountCard
                key={a._id}
                account={a}
                color={colorOf(a._id)}
                selected={selected === String(a._id)}
                onSelect={() => setSelected(selected === String(a._id) ? null : String(a._id))}
              />
            ))}
          </section>
        ) : (
          <Panel><Empty>Aún no hay cuentas. Créalas en Cuentas.</Empty></Panel>
        )}

        <Panel title="P&L acumulado" note={selected ? `Solo ${shortAcct(numberOf[selected])} · pulsa la tarjeta otra vez para ver todas` : "Todas las cuentas"}>
          {shown.length ? (
            <EquityChart
              trades={shown.map((t) => ({ ...t, accountNumber: numberOf[String(t.account)] }))}
              accounts={shownIds}
              colors={shownIds.map(colorOf)}
            />
          ) : (
            <Empty>Sin trades todavía.</Empty>
          )}
        </Panel>

        {overview?.byDay?.length > 0 && (
          <Panel title="P&L por día y cuenta" note={dll ? `Línea discontinua: DLL −$${dll}` : null}>
            <DailyChart
              rows={selected ? overview.byDay.filter((r) => r.account === selected) : overview.byDay}
              accounts={shownIds}
              colors={shownIds.map(colorOf)}
              names={Object.fromEntries(ids.map((id) => [id, shortAcct(numberOf[id])]))}
              dll={dll}
            />
          </Panel>
        )}
      </Status>
    </>
  );
}

import { useMemo, useState } from "react";
import Ascent, { roomToday } from "../components/Ascent.jsx";
import { EquityChart } from "../components/Charts.jsx";
import { Section, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, dayKey, money, pct, shortAcct, timeLabel } from "../lib/format.js";

const longDate = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });

/** La ventaja dicha en una frase, que es como se entiende. */
function edgeSentence(e) {
  if (!e || e.p == null || e.b == null) return null;
  const sample = e.sampleOk ? "" : ` Son ${e.entries} entradas: muy pocas para afirmar nada.`;
  if (e.p >= e.breakEvenP) {
    return `Con un ratio b de ${e.b.toFixed(2)} te basta acertar el ${pct(e.breakEvenP)} y aciertas el ${pct(e.p)}.${sample}`;
  }
  return `Con un ratio b de ${e.b.toFixed(2)} necesitas acertar el ${pct(e.breakEvenP)} y aciertas el ${pct(e.p)}: hoy no hay ventaja medida.${sample}`;
}

export default function Dashboard() {
  const { data, error, loading } = useApi(["/accounts", "/trades", "/stats/overview"]);
  const [selected, setSelected] = useState(null);
  const [accounts, trades, overview] = data || [[], [], null];

  const ids = useMemo(() => accounts.map((a) => String(a._id)), [accounts]);
  const colorOf = (id) => ACCOUNT_COLORS[ids.indexOf(String(id)) % ACCOUNT_COLORS.length];
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const active = accounts.filter((a) => a.status === "active");
  const tradable = active.filter((a) => (roomToday(a.state) ?? 1) > 0);
  const totalRoom = tradable.reduce((sum, a) => sum + (roomToday(a.state) ?? 0), 0);
  const today = dayKey(new Date());
  const todays = trades.filter((t) => dayKey(t.entryAt) === today).sort((a, b) => new Date(b.entryAt) - new Date(a.entryAt));
  const todayNet = todays.reduce((s, t) => s + (t.netPnl || 0), 0);
  const shown = selected ? trades.filter((t) => String(t.account) === selected) : trades;
  const shownIds = selected ? [selected] : ids.filter((id) => trades.some((t) => String(t.account) === id));

  return (
    <Status error={error} loading={loading && !data}>
      <header className="flex flex-col gap-3">
        <span className="text-[13px] text-muted">{(() => { const t = longDate.format(new Date()); return t[0].toUpperCase() + t.slice(1); })()}</span>
        <h1 className="max-w-[760px] text-[28px] sm:text-[34px]">
          {active.length === 0
            ? "No tienes cuentas activas."
            : tradable.length === 0
              ? "Hoy no queda margen en ninguna cuenta."
              : `${tradable.length === active.length ? "Todas tus cuentas" : `${tradable.length} de ${active.length} cuentas`} se pueden operar hoy, con ${money(totalRoom, false)} de margen en total.`}
        </h1>
        {edgeSentence(overview?.edge) && <p className="max-w-[760px] text-[15px] text-muted">{edgeSentence(overview.edge)}</p>}
      </header>

      <Section title="Cuentas" hint="De izquierda a derecha: el suelo donde muere la cuenta, el saldo inicial y la cima. Lo rayado es lo que puedes perder hoy.">
        {accounts.length ? (
          <ul className="m-0 list-none p-0">
            {accounts.map((a) => (
              <Ascent
                key={a._id}
                account={a}
                color={colorOf(a._id)}
                selected={selected === String(a._id)}
                onSelect={() => setSelected(selected === String(a._id) ? null : String(a._id))}
              />
            ))}
          </ul>
        ) : (
          <Empty>Aún no hay cuentas. Créalas en Cuentas.</Empty>
        )}
      </Section>

      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[1fr_360px]">
        <Section
          title="P&L acumulado"
          hint={selected ? `Solo ${shortAcct(numberOf[selected])}. Pulsa la cuenta otra vez para ver todas.` : "Trade a trade, neto de comisiones."}
          aside={
            <ul className="m-0 flex list-none flex-wrap gap-4 p-0 text-[13px] text-muted">
              {shownIds.map((id) => (
                <li key={id} className="flex items-center gap-2">
                  <span className="h-[2px] w-4 rounded" style={{ background: colorOf(id) }} aria-hidden="true" />
                  {shortAcct(numberOf[id])}
                </li>
              ))}
            </ul>
          }
        >
          {shown.length ? (
            <EquityChart trades={shown.map((t) => ({ ...t, accountNumber: numberOf[String(t.account)] }))} accounts={shownIds} colors={shownIds.map(colorOf)} />
          ) : (
            <Empty>Sin trades todavía.</Empty>
          )}
        </Section>

        <Section title="Hoy" hint={todays.length ? `${todays.length} trades, ${money(todayNet)} neto` : null}>
          {todays.length ? (
            <ol className="m-0 flex list-none flex-col p-0 text-[14px]">
              {todays.slice(0, 12).map((t) => (
                <li key={t._id} className="flex items-baseline gap-3 border-b border-line py-2 last:border-b-0">
                  <span className="text-muted">{timeLabel(t.entryAt).slice(0, 5)}</span>
                  <span>{shortAcct(numberOf[String(t.account)])}</span>
                  <span className="text-muted">{t.direction === "short" ? "corto" : "largo"} {t.qty}</span>
                  <span className={`ml-auto font-medium ${t.netPnl > 0 ? "text-pos" : t.netPnl < 0 ? "text-neg" : ""}`}>{money(t.netPnl)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <Empty>Hoy todavía no hay trades sincronizados.</Empty>
          )}
        </Section>
      </div>
    </Status>
  );
}

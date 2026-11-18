import { useMemo, useState } from "react";
import { PageHead, Section, Status, Empty, Segmented, Swatch } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, dayKey, dayLabel, duration, money, shortAcct, timeLabel, tone } from "../lib/format.js";

export default function Trades() {
  const { data, error, loading } = useApi(["/accounts", "/trades"]);
  const [acct, setAcct] = useState("all");
  const [period, setPeriod] = useState("all");
  const [accounts, trades] = data || [[], []];

  const ids = accounts.map((a) => String(a._id));
  const numberOf = Object.fromEntries(accounts.map((a) => [String(a._id), a.externalAccountNumber]));
  const rows = useMemo(() => {
    const today = dayKey(new Date());
    const since = (n) => dayKey(new Date(Date.now() - n * 864e5));
    return trades.filter((t) => {
      if (acct !== "all" && String(t.account) !== acct) return false;
      const d = dayKey(t.entryAt);
      if (period === "today") return d === today;
      if (period === "7") return d >= since(6);
      if (period === "30") return d >= since(29);
      return true;
    });
  }, [trades, acct, period]);

  // Por dia, del mas reciente al mas antiguo.
  const days = useMemo(() => {
    const out = {};
    for (const t of rows) (out[dayKey(t.entryAt)] ??= []).push(t);
    return Object.entries(out).sort(([a], [b]) => b.localeCompare(a));
  }, [rows]);
  const tagged = rows.some((t) => t.setup || t.rMultiple != null);
  const cols = 9 + (tagged ? 2 : 0);

  return (
    <>
      <PageHead title="Trades" />

      <Status error={error} loading={loading && !data}>
        <Section
          title={`${rows.length} trades`}
          aside={
            <div className="flex flex-wrap gap-3">
              <Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["all", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />
              <Segmented label="Periodo" value={period} onChange={setPeriod} options={[["all", "Todo"], ["30", "30 días"], ["7", "7 días"], ["today", "Hoy"]]} />
            </div>
          }
        >
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="text-[14px]">
                <thead>
                  <tr>
                    {["Hora", "Cuenta", "Contrato", "Lado"].map((h) => <th key={h} className="th">{h}</th>)}
                    {["Qty", "Entrada", "Salida", "Duración", "Neto", ...(tagged ? ["R"] : [])].map((h) => <th key={h} className="th r">{h}</th>)}
                    {tagged && <th className="th">Setup</th>}
                  </tr>
                </thead>
                <tbody>
                  {days.map(([day, ts]) => {
                    const net = ts.reduce((a, t) => a + (t.netPnl || 0), 0);
                    return [
                      <tr key={day}>
                        <th colSpan={cols} scope="rowgroup" className="border-b border-line pb-2 pt-6 text-left font-semibold">
                          <span className="flex items-baseline gap-3">
                            {dayLabel(day)}
                            <span className="text-[13px] font-normal text-muted">{ts.length} trades</span>
                            <span className={`ml-auto ${tone(net)}`}>{money(net)}</span>
                          </span>
                        </th>
                      </tr>,
                      ...ts.map((t) => (
                        <tr key={t._id}>
                          <td className="td">{timeLabel(t.entryAt)}</td>
                          <td className="td"><span className="inline-flex items-center gap-1.5"><Swatch color={ACCOUNT_COLORS[ids.indexOf(String(t.account)) % 5]} />{shortAcct(numberOf[String(t.account)])}</span></td>
                          <td className="td">{t.symbol}</td>
                          <td className="td">{t.direction === "short" ? "Corto" : "Largo"}</td>
                          <td className="td r">{t.qty}</td>
                          <td className="td r">{t.entryPrice?.toFixed(2)}</td>
                          <td className="td r">{t.exitPrice?.toFixed(2)}</td>
                          <td className="td r">{duration(t.durationSec)}</td>
                          <td className={`td r ${tone(t.netPnl)}`} title={`Bruto ${money(t.grossPnl)} · comisión ${money(-t.commission)}`}>{money(t.netPnl)}</td>
                          {tagged && <td className={`td r ${tone(t.rMultiple)}`}>{t.rMultiple == null ? "—" : `${t.rMultiple > 0 ? "+" : t.rMultiple < 0 ? "−" : ""}${Math.abs(t.rMultiple).toFixed(2)}R`}</td>}
                          {tagged && <td className="td">{t.setup || "—"}</td>}
                        </tr>
                      )),
                    ];
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>Sin trades en este filtro.</Empty>
          )}
        </Section>
      </Status>
    </>
  );
}

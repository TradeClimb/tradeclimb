import { useMemo, useState } from "react";
import { PageHead, Section, Status, Empty, Segmented } from "../components/ui.jsx";
import TradeTable from "../components/TradeTable.jsx";
import { useApi } from "../lib/useApi.js";
import { ACCOUNT_COLORS, dayKey, shortAcct } from "../lib/format.js";

export default function Trades() {
  const { data, error, loading } = useApi(["/accounts", "/trades"]);
  const [acct, setAcct] = useState("all");
  const [period, setPeriod] = useState("all");
  const [accounts, trades] = data || [[], []];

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
            <TradeTable trades={rows} accounts={accounts} colors={ACCOUNT_COLORS} />
          ) : (
            <Empty>Sin trades en este filtro.</Empty>
          )}
        </Section>
      </Status>
    </>
  );
}

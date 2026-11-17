import { useMemo, useState } from "react";
import { PageHead, Section, Status, Empty, Segmented, Swatch, Live } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { put, errorText } from "../api/client.js";
import { ACCOUNT_COLORS, dayKey, dayLabel, duration, money, shortAcct, timeLabel, tone } from "../lib/format.js";

const PV = { MNQ: 2, NQ: 20, MES: 5, ES: 50, M2K: 5, RTY: 50, MYM: 0.5, YM: 5, MGC: 10, GC: 100, MCL: 100, CL: 1000 };
const root = (s) => (/^([A-Z0-9]*?[A-Z])[FGHJKMNQUVXZ]\d{1,2}$/.exec(s || "") || [])[1] || s;

/** Celda editable que guarda al salir del campo. */
function EditCell({ trade, field, type = "text", width = 110, placeholder, onSaved, onError, toPayload }) {
  const [v, setV] = useState(trade[field] ?? "");
  return (
    <input
      className="input"
      style={{ width, minHeight: 32 }}
      type={type}
      step={type === "number" ? "0.25" : undefined}
      min={type === "number" ? "0" : undefined}
      value={v}
      placeholder={placeholder}
      aria-label={`${placeholder} del trade de las ${timeLabel(trade.entryAt)}`}
      spellCheck={false}
      onChange={(e) => setV(e.target.value)}
      onBlur={async () => {
        if (String(v) === String(trade[field] ?? "")) return;
        try {
          onSaved(await put(`/trades/${trade._id}`, toPayload ? toPayload(v) : { [field]: v }));
        } catch (e) {
          onError(errorText(e));
        }
      }}
    />
  );
}

export default function Trades() {
  const { data, error, loading, reload } = useApi(["/accounts", "/trades"]);
  const [acct, setAcct] = useState("all");
  const [period, setPeriod] = useState("all");
  const [msg, setMsg] = useState("");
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

  const saved = () => { setMsg("Guardado."); reload(); };
  const failed = (e) => setMsg(`No se pudo guardar: ${e}`);

  return (
    <>
      <PageHead title="Trades">
        Llegan solos desde Tradovate. Lo único que pones tú es el stop inicial, para medir en R, y el setup.
      </PageHead>

      <Status error={error} loading={loading && !data}>
        <Section
          title={`${rows.length} trades`}
          hint={<Live text={msg} fallback="Los cambios se guardan al salir del campo." />}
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
                    {["Día", "Hora", "Cuenta", "Contrato", "Lado"].map((h) => <th key={h} className="th">{h}</th>)}
                    {["Qty", "Entrada", "Salida", "Duración", "Neto", "Stop (pts)", "R"].map((h) => <th key={h} className="th r">{h}</th>)}
                    <th className="th">Setup</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => {
                    const pv = PV[root(t.symbol)];
                    return (
                      <tr key={t._id}>
                        <td className="td">{dayLabel(dayKey(t.entryAt))}</td>
                        <td className="td">{timeLabel(t.entryAt)}</td>
                        <td className="td"><span className="inline-flex items-center gap-1.5"><Swatch color={ACCOUNT_COLORS[ids.indexOf(String(t.account)) % 5]} />{shortAcct(numberOf[String(t.account)])}</span></td>
                        <td className="td">{t.symbol}</td>
                        <td className="td">{t.direction === "short" ? "Corto" : "Largo"}</td>
                        <td className="td r">{t.qty}</td>
                        <td className="td r">{t.entryPrice?.toFixed(2)}</td>
                        <td className="td r">{t.exitPrice?.toFixed(2)}</td>
                        <td className="td r">{duration(t.durationSec)}</td>
                        <td className={`td r ${tone(t.netPnl)}`} title={`Bruto ${money(t.grossPnl)} · comisión ${money(-t.commission)}`}>{money(t.netPnl)}</td>
                        <td className="td text-right">
                          <EditCell trade={t} field="initialStopPts" type="number" width={80} placeholder="Stop"
                            toPayload={(v) => { const n = parseFloat(v); return { initialStopPts: n > 0 ? n : null, riskAmount: n > 0 && pv ? n * t.qty * pv : null }; }}
                            onSaved={saved} onError={failed} />
                        </td>
                        <td className={`td r ${t.rMultiple == null ? "text-muted" : tone(t.rMultiple)}`}>
                          {t.rMultiple == null ? "—" : `${t.rMultiple > 0 ? "+" : t.rMultiple < 0 ? "−" : ""}${Math.abs(t.rMultiple).toFixed(2)}R`}
                        </td>
                        <td className="td"><EditCell trade={t} field="setup" placeholder="Setup" onSaved={saved} onError={failed} /></td>
                      </tr>
                    );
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

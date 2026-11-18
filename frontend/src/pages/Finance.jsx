import { useState } from "react";
import { PageHead, Figure, Section, Status, Empty, Segmented, Live } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { api, errorText } from "../api/client.js";
import { dayKey, dayLabel, eur, inCurrency, tone } from "../lib/format.js";

const KIND_IN = new Set(["PY", "RF", "COM", "APO"]);
const TYPE_LABEL = {
  EV: "Evaluación", RST: "Reset", ACT: "Activación", MEN: "Cuota recurrente", CM: "Comisión", SW: "Software",
  EDU: "Formación", PY: "Payout", RF: "Devolución de cuota", COM: "Comisión de Betting", APO: "Aportación del CEO",
  RET: "Retirada del CEO", CAM: "Cambio de moneda",
};
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const monthLabel = (m) => `${MONTHS[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

function Table({ head, right = [], rows }) {
  return (
    <div className="overflow-x-auto">
      <table className="text-[14px]">
        <thead><tr>{head.map((h, i) => <th key={h} className={`th ${right.includes(i) ? "r" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

export default function Finance() {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(String(thisYear));
  const { data, error, loading } = useApi([["/movements/summary", { year }], ["/movements", { year }]], [year]);
  const [summary, movements] = data || [null, []];
  const [msg, setMsg] = useState("");

  async function download() {
    try {
      const r = await api.get("/movements/ledger.csv", { params: { year }, responseType: "blob" });
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(r.data), download: `TradeClimb-libro-${year}.csv` });
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (e) { setMsg(`No se pudo descargar: ${errorText(e)}`); }
  }

  const years = [thisYear, thisYear - 1].map(String);
  const c = summary?.contribution;

  return (
    <>
      <PageHead
        title="Finanzas"
        aside={<Segmented label="Año" value={year} onChange={setYear} options={years.map((y) => [y, y])} />}
      >
        El dinero de verdad, en euros. Los apuntes los registra Claude con su código.
      </PageHead>

      <Status error={error} loading={loading && !data}>
        {summary && (
          <>
            <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
              <Figure big label={`resultado de ${year}`} value={eur(summary.net, true)} toneClass={tone(summary.net)}
                note={summary.missingFx ? `${summary.missingFx} apunte(s) sin cambio a EUR, fuera del cálculo` : null} />
              <Figure label="ingresos" value={eur(summary.income)} />
              <Figure label="gastos" value={eur(summary.expenses)} />
              <Figure label={`aportado por el CEO, de ${eur(c.cap)}`} value={eur(c.eur)}
                note={c.left >= 0 ? `quedan ${eur(c.left)}` : `${eur(-c.left)} por encima del tope`}
                toneClass={c.left < 0 ? "text-neg" : ""} />
            </div>

            <Section title="Caja" hint="Saldo por cuenta de tesorería, de los apuntes de este año. Lo pagado por el CEO con dinero personal no pasa por caja.">
              {summary.cash.length ? (
                <div className="flex flex-wrap gap-x-14 gap-y-6">
                  {summary.cash.map((x) => <Figure key={`${x.treasury}${x.currency}`} label={x.treasury} value={inCurrency(x.balance, x.currency)} toneClass={tone(x.balance)} />)}
                </div>
              ) : <Empty>Ningún apunte ha pasado aún por caja.</Empty>}
            </Section>

            <Section title="Por firma" hint="Cuotas = evaluaciones, resets, activaciones y cuotas recurrentes.">
              {summary.byFirm.length ? (
                <Table head={["Firma", "Cuotas", "Payouts", "Neto", "Payout por € de cuota"]} right={[1, 2, 3, 4]}
                  rows={summary.byFirm.map((f) => (
                    <tr key={f.firm}>
                      <td className="td font-medium">{f.firm}</td>
                      <td className="td r">{eur(f.fees)}</td>
                      <td className="td r">{eur(f.paidOut)}</td>
                      <td className={`td r ${tone(f.net)}`}>{eur(f.net, true)}</td>
                      <td className="td r">{f.payoutPerFee == null ? "—" : eur(f.payoutPerFee)}</td>
                    </tr>
                  ))} />
              ) : <Empty>Sin apuntes de firmas.</Empty>}
            </Section>

            <div className="grid gap-x-14 md:grid-cols-2">
              <Section title="Por división">
                {summary.bySegment.length ? (
                  <Table head={["División", "Ingresos", "Gastos", "Neto"]} right={[1, 2, 3]}
                    rows={summary.bySegment.map((s) => (
                      <tr key={s.segment}>
                        <td className="td">{s.label}</td>
                        <td className="td r">{eur(s.income)}</td>
                        <td className="td r">{eur(s.expenses)}</td>
                        <td className={`td r ${tone(s.net)}`}>{eur(s.net, true)}</td>
                      </tr>
                    ))} />
                ) : <Empty>Sin ingresos ni gastos.</Empty>}
              </Section>
              <Section title="Por mes">
                {summary.byMonth.length ? (
                  <Table head={["Mes", "Ingresos", "Gastos", "Neto"]} right={[1, 2, 3]}
                    rows={summary.byMonth.map((m) => (
                      <tr key={m.month}>
                        <td className="td">{monthLabel(m.month)}</td>
                        <td className="td r">{eur(m.income)}</td>
                        <td className="td r">{eur(m.expenses)}</td>
                        <td className={`td r ${tone(m.net)}`}>{eur(m.net, true)}</td>
                      </tr>
                    ))} />
                ) : <Empty>Sin ingresos ni gastos.</Empty>}
              </Section>
            </div>
          </>
        )}

        <Section
          title="Apuntes"
          hint={`${movements.length} en ${year}`}
          aside={
            <div className="flex flex-wrap items-center gap-3">
              <Live text={msg} />
              <button type="button" className="btn" onClick={download}>Descargar libro {year}</button>
            </div>
          }
        >
          {movements.length ? (
            <Table head={["Fecha", "Código", "Tipo", "Concepto", "Tesorería", "Importe", "En EUR"]} right={[5, 6]}
              rows={movements.map((m) => {
                const sign = KIND_IN.has(m.type) ? 1 : m.type === "CAM" ? 0 : -1;
                const eurV = m.currency === "EUR" ? m.amount : m.fxRate ? m.amount * m.fxRate : null;
                return (
                  <tr key={m._id}>
                    <td className="td whitespace-nowrap">{dayLabel(dayKey(m.date))}</td>
                    <td className="td whitespace-nowrap font-mono text-[12px]">{m.code}</td>
                    <td className="td">{TYPE_LABEL[m.type] ?? m.type}</td>
                    <td className="td text-muted">{m.note}</td>
                    <td className="td">{m.treasury === "CEO" ? "Pagado por el CEO" : m.type === "CAM" ? `${m.treasury} → ${m.toTreasury}` : m.treasury || "—"}</td>
                    <td className={`td r whitespace-nowrap ${tone(sign)}`}>{sign < 0 ? "−" : sign > 0 ? "+" : ""}{inCurrency(m.amount, m.currency)}</td>
                    <td className="td r whitespace-nowrap text-muted">{eurV == null ? "sin cambio" : eur(eurV)}</td>
                  </tr>
                );
              })} />
          ) : <Empty>Sin apuntes en {year}.</Empty>}
        </Section>
      </Status>
    </>
  );
}

import { useState } from "react";
import { HourChart } from "../components/Charts.jsx";
import { PageHead, Figure, Section, Status, Empty, Segmented } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { duration, money, pct, shortAcct, tone } from "../lib/format.js";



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

export default function Stats() {
  const [acct, setAcct] = useState("");
  const params = acct ? { account: acct } : undefined;
  const { data, error, loading } = useApi(["/accounts", ["/stats/overview", params]], [acct]);
  const [accounts, ov] = data || [[], null];
  const e = ov?.edge;
  const d = ov?.discipline;

  return (
    <>
      <PageHead
        title="Rendimiento"
        aside={<Segmented label="Cuenta" value={acct} onChange={setAcct} options={[["", "Todas"], ...accounts.map((a) => [String(a._id), shortAcct(a.externalAccountNumber)])]} />}
      />

      <Status error={error} loading={loading && !data}>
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
      </Status>
    </>
  );
}

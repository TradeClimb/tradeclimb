import Ascent, { roomToday } from "../components/Ascent.jsx";
import { PageHead, Figure, Section, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { dayKey, dayLabel, money, shortAcct, tone } from "../lib/format.js";

const CLOSED = { passed: ["Pasada", "tag-ok"], burned: ["Quemada", "tag-dead"], closed: ["Cerrada", "tag-quiet"] };
const sum = (xs, f) => xs.reduce((s, x) => s + (f(x) ?? 0), 0);

/** Portada de la mesa: la cartera de cuentas y su estado ahora. */
export default function Dashboard() {
  const { data, error, loading } = useApi("/accounts");
  const accounts = data || [];
  const open = accounts.filter((a) => a.status === "active");
  const closed = accounts.filter((a) => a.status !== "active");
  const fees = sum(accounts, (a) => a.money?.fees);
  const payouts = sum(accounts, (a) => a.money?.payouts);

  return (
    <>
      <PageHead title="Cuentas" />
      <Status error={error} loading={loading && !data}>
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
          <Figure big label="margen de hoy" value={money(sum(open, (a) => roomToday(a.state)), false)} />
          <Figure label="cuentas abiertas" value={open.length} />
          <Figure label="colchón hasta el suelo" value={money(sum(open, (a) => a.state.cushion), false)} />
          <Figure label="cuotas pagadas" value={money(fees, false)} />
          <Figure label="cobrado" value={money(payouts, false)} />
        </div>

        <Section title="Abiertas">
          {open.length ? (
            <ul className="m-0 list-none p-0">{open.map((a) => <Ascent key={a._id} account={a} />)}</ul>
          ) : <Empty>Sin cuentas abiertas.</Empty>}
        </Section>

        <Section title="Historial">
          {closed.length ? (
            <div className="overflow-x-auto">
              <table className="text-[14px]">
                <thead>
                  <tr>
                    {["Cuenta", "Código", "Plan", "Estado", "Abierta", "Cerrada"].map((h) => <th key={h} className="th">{h}</th>)}
                    {["P&L", "Cuota", "Cobrado"].map((h) => <th key={h} className="th r">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {closed.map((a) => {
                    const [label, cls] = CLOSED[a.status] ?? [a.status, "tag-quiet"];
                    return (
                      <tr key={a._id}>
                        <td className="td font-medium">{shortAcct(a.externalAccountNumber)}</td>
                        <td className="td font-mono text-[12px] text-faint">{a.code ?? "—"}</td>
                        <td className="td">{[a.group?.propFirm?.name, a.group?.label].filter(Boolean).join(" ")}</td>
                        <td className="td"><span className={`tag ${cls}`}>{label}</span></td>
                        <td className="td">{dayLabel(dayKey(a.createdAt))}</td>
                        <td className="td">{a.group?.burnedAt ? dayLabel(dayKey(a.group.burnedAt)) : "—"}</td>
                        <td className={`td r ${tone(a.state.netPnl)}`}>{money(a.state.netPnl)}</td>
                        <td className="td r">{money(a.money?.fees ?? 0, false)}</td>
                        <td className="td r">{money(a.money?.payouts ?? 0, false)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin cuentas cerradas.</Empty>}
        </Section>
      </Status>
    </>
  );
}

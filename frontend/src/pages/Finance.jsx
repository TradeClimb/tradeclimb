import { useState } from "react";
import { Kpi, KpiGrid, Panel, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { post, del, errorText } from "../api/client.js";
import { dayKey, dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";

const TYPES = [["cuota", "Cuota de evaluación"], ["reset", "Reset"], ["activacion", "Activación"], ["cobro", "Cobro (payout)"], ["otro", "Otro gasto"]];

export default function Finance() {
  const { data, error, loading, reload } = useApi(["/movements", "/stats/by-firm", "/prop-firms", "/accounts"]);
  const [movements, byFirm, firms, accounts] = data || [[], [], [], []];
  const [form, setForm] = useState({ date: dayKey(new Date()), propFirm: "", type: "cuota", amount: "", account: "", note: "" });
  const [msg, setMsg] = useState("");
  const [armed, setArmed] = useState(null);

  const spent = byFirm.reduce((s, f) => s + f.gastos, 0);
  const earned = byFirm.reduce((s, f) => s + f.cobro, 0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    const missing = !form.date ? ["la fecha", "mv-date"] : !form.propFirm ? ["la firma", "mv-firm"] : !(Number(form.amount) > 0) ? ["el importe", "mv-amount"] : null;
    if (missing) { setMsg(`Falta ${missing[0]}.`); document.getElementById(missing[1])?.focus(); return; }
    try {
      await post("/movements", { ...form, amount: Number(form.amount), account: form.account || null });
      setMsg("Movimiento guardado.");
      setForm({ ...form, amount: "", note: "" });
      reload();
    } catch (err) { setMsg(`No se pudo guardar: ${errorText(err)}`); }
  }

  async function remove(id) {
    if (armed !== id) { setArmed(id); setTimeout(() => setArmed((a) => (a === id ? null : a)), 3000); return; }
    try { await del(`/movements/${id}`); setArmed(null); reload(); } catch (err) { setMsg(`No se pudo borrar: ${errorText(err)}`); }
  }

  return (
    <>
      <header>
        <h1 className="text-[26px] font-bold tracking-tight">Finanzas</h1>
        <p className="mt-1 text-[13px] text-muted">Cuotas, resets y cobros: lo que dice si la operación gana dinero de verdad.</p>
      </header>

      <Status error={error} loading={loading && !data}>
        <KpiGrid>
          <Kpi label="Gastado" value={money(-spent)} toneClass={spent ? "text-neg" : ""} />
          <Kpi label="Cobrado" value={money(earned)} toneClass={earned ? "text-pos" : ""} />
          <Kpi label="Neto" value={money(earned - spent)} toneClass={tone(earned - spent)} />
        </KpiGrid>

        <Panel title="Por firma">
          {firms.length ? firms.map((f) => {
            const row = byFirm.find((x) => String(x.propFirm?._id) === String(f._id)) || { gastos: 0, cobro: 0, neto: 0 };
            const accs = accounts.filter((a) => String(a.group?.propFirm?._id) === String(f._id));
            const passed = accs.filter((a) => a.status === "passed" || a.phase === "funded").length;
            const burned = accs.filter((a) => a.status === "burned").length;
            const closed = passed + burned;
            return (
              <div key={f._id} className="flex flex-col gap-1.5 border-t border-line py-2.5 first:border-t-0">
                <div className="flex flex-wrap justify-between gap-2"><strong>{f.name}</strong><span className={`num ${tone(row.neto)}`}>{money(row.neto)}</span></div>
                <div className="flex flex-wrap justify-between gap-2 text-[13px] text-muted">
                  <span>Gastado {money(row.gastos, false)} · cobrado {money(row.cobro, false)}</span>
                  <span>Pasadas {passed} de {accs.length} · {burned} quemadas · {accs.length - closed} activas</span>
                </div>
                <span className="text-xs text-muted">{closed ? `Pass rate ${pct(passed / closed)} de las ${closed} cerradas` : "Pass rate: aún no hay cuentas cerradas"}</span>
              </div>
            );
          }) : <Empty>Sin firmas. Créalas en Cuentas.</Empty>}
        </Panel>

        <Panel title="Añadir gasto o cobro">
          <form onSubmit={save} className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3" noValidate>
            <div className="field"><label htmlFor="mv-date">Fecha</label><input id="mv-date" className="input" type="date" value={form.date} onChange={set("date")} /></div>
            <div className="field"><label htmlFor="mv-firm">Firma</label>
              <select id="mv-firm" className="input" value={form.propFirm} onChange={set("propFirm")}>
                <option value="">Elige…</option>{firms.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="mv-type">Tipo</label>
              <select id="mv-type" className="input" value={form.type} onChange={set("type")}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <div className="field"><label htmlFor="mv-amount">Importe ($)</label><input id="mv-amount" className="input num" type="number" min="0" step="0.01" inputMode="decimal" value={form.amount} onChange={set("amount")} /></div>
            <div className="field"><label htmlFor="mv-acct">Cuenta (opcional)</label>
              <select id="mv-acct" className="input" value={form.account} onChange={set("account")}>
                <option value="">—</option>{accounts.map((a) => <option key={a._id} value={a._id}>{a.externalAccountNumber}</option>)}
              </select></div>
            <div className="field"><label htmlFor="mv-note">Nota</label><input id="mv-note" className="input" placeholder="Pedido, cupón…" value={form.note} onChange={set("note")} /></div>
            <div className="flex flex-wrap items-center gap-3 [grid-column:1/-1]">
              <button className="btn" type="submit">Guardar movimiento</button>
              <span role="status" aria-live="polite" className="text-xs text-muted">{msg || "Importes en positivo: el tipo decide si es gasto o cobro."}</span>
            </div>
          </form>
        </Panel>

        <Panel title="Movimientos" note={`${movements.length}`}>
          {movements.length ? (
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="text-[13px]">
                <thead><tr>{["Fecha", "Firma", "Tipo", "Cuenta", "Nota"].map((h) => <th key={h} className="th">{h}</th>)}<th className="th text-right">Importe</th><th className="th"><span className="sr-only">Acciones</span></th></tr></thead>
                <tbody>
                  {movements.map((m) => {
                    const v = m.type === "cobro" ? m.amount : -m.amount;
                    const acc = accounts.find((a) => String(a._id) === String(m.account));
                    return (
                      <tr key={m._id}>
                        <td className="td num">{dayLabel(dayKey(m.date))}</td>
                        <td className="td">{m.propFirm?.name || "—"}</td>
                        <td className="td">{TYPES.find(([t]) => t === m.type)?.[1] || m.type}</td>
                        <td className="td">{acc ? shortAcct(acc.externalAccountNumber) : "—"}</td>
                        <td className="td text-muted">{m.note}</td>
                        <td className={`td num text-right ${tone(v)}`}>{money(v)}</td>
                        <td className="td"><button type="button" className={`btn-ghost ${armed === m._id ? "btn-danger" : ""}`} onClick={() => remove(m._id)}>{armed === m._id ? "¿Seguro?" : "Borrar"}</button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin movimientos.</Empty>}
        </Panel>
      </Status>
    </>
  );
}

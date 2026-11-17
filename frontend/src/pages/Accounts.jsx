import { useState } from "react";
import { Panel, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { post, del, errorText } from "../api/client.js";
import { dayLabel, dayKey, money } from "../lib/format.js";

const PHASES = [["phase_1", "Fase 1 (evaluación)"], ["phase_2", "Fase 2"], ["funded", "Fondeada"], ["standalone", "Sin fases"]];
const STATUS = { active: ["Activa", "pill-ok"], passed: ["Pasada", "pill-ok"], burned: ["Quemada", "pill-dead"], closed: ["Cerrada", "pill-muted"] };
const RULE_LABELS = {
  max_drawdown: "DD máximo ($)", dd_type: "Tipo de DD", floor_lock: "Suelo bloqueado en ($ saldo)", profit_target: "Objetivo ($)",
  consistency: "Consistencia (fracción)", daily_loss_limit: "DLL ($)", min_winning_days: "Días ganadores mínimos",
  min_winning_day_amount: "Mínimo de un día ganador ($)", payout_min_balance: "Saldo mínimo para cobrar", payout_max: "Tope por cobro ($)",
  payout_fraction: "Fracción retirable", profit_split: "Reparto", payouts_before_live: "Cobros antes de live", max_contracts: "Contratos máximos",
  max_accounts: "Cuentas máximas", evaluation_fee: "Cuota de evaluación ($)", activation_fee: "Activación ($)", max_inactivity_days: "Días máximos sin operar",
};
const DD_TYPES = [["trailing_eod", "Trailing a cierre"], ["trailing_intraday", "Trailing intradía"], ["static", "Estático"]];

function Msg({ text }) {
  return <span role="status" aria-live="polite" className="text-xs text-muted">{text}</span>;
}

export default function Accounts() {
  const { data, error, loading, reload } = useApi(["/prop-firms", "/accounts", "/rules"]);
  const [firms, accounts, rules] = data || [[], [], []];
  const [firm, setFirm] = useState({ name: "", commissionPerContract: "" });
  const [grp, setGrp] = useState({ propFirm: "", label: "", assetClass: "futures", phase: "phase_1", initialBalance: "25000", numbers: "" });
  const [rule, setRule] = useState({ propFirm: "", ruleType: "max_drawdown", value: "", textValue: "trailing_eod" });
  const [msg, setMsg] = useState({});
  const [armed, setArmed] = useState(null);
  const say = (k, t) => setMsg((m) => ({ ...m, [k]: t }));

  async function addFirm(e) {
    e.preventDefault();
    if (!firm.name.trim()) { say("firm", "Falta el nombre."); document.getElementById("pf-name")?.focus(); return; }
    try { await post("/prop-firms", { name: firm.name.trim(), commissionPerContract: Number(firm.commissionPerContract) || 0 }); setFirm({ name: "", commissionPerContract: "" }); say("firm", "Firma creada."); reload(); }
    catch (err) { say("firm", errorText(err)); }
  }

  async function addGroup(e) {
    e.preventDefault();
    const numbers = grp.numbers.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
    const missing = !grp.propFirm ? ["la firma", "ag-firm"] : !grp.label.trim() ? ["el plan", "ag-label"] : !numbers.length ? ["los números de cuenta", "ag-numbers"] : null;
    if (missing) { say("grp", `Falta ${missing[0]}.`); document.getElementById(missing[1])?.focus(); return; }
    try {
      for (const n of numbers) {
        await post("/account-groups", {
          label: grp.label.trim(), assetClass: grp.assetClass, propFirm: grp.propFirm,
          accounts: [{ externalAccountNumber: n, phase: grp.phase, initialBalance: Number(grp.initialBalance) || 0 }],
        });
      }
      setGrp({ ...grp, numbers: "" }); say("grp", `${numbers.length} cuenta(s) creada(s).`); reload();
    } catch (err) { say("grp", errorText(err)); }
  }

  async function burn(a) {
    if (armed !== a._id) { setArmed(a._id); setTimeout(() => setArmed((x) => (x === a._id ? null : x)), 3000); return; }
    try { await post(`/account-groups/${a.accountGroup}/burn`, { at: new Date().toISOString() }); setArmed(null); reload(); }
    catch (err) { say("acc", errorText(err)); }
  }

  async function addRule(e) {
    e.preventDefault();
    if (!rule.propFirm) { say("rule", "Falta la firma."); document.getElementById("ru-firm")?.focus(); return; }
    const isText = rule.ruleType === "dd_type";
    if (!isText && rule.value === "") { say("rule", "Falta el valor."); document.getElementById("ru-value")?.focus(); return; }
    try {
      const existing = rules.find((r) => r.scope === "prop_firm" && String(r.propFirm) === rule.propFirm && r.ruleType === rule.ruleType);
      if (existing) await del(`/rules/${existing._id}`);
      await post("/rules", {
        scope: "prop_firm", propFirm: rule.propFirm, ruleType: rule.ruleType, label: RULE_LABELS[rule.ruleType],
        ...(isText ? { textValue: rule.textValue } : { value: Number(rule.value) }),
      });
      say("rule", existing ? "Regla actualizada." : "Regla añadida."); setRule({ ...rule, value: "" }); reload();
    } catch (err) { say("rule", errorText(err)); }
  }

  return (
    <>
      <header>
        <h1 className="text-[26px] font-bold tracking-tight">Cuentas</h1>
        <p className="mt-1 text-[13px] text-muted">Firmas, cuentas y las reglas con las que se calcula su estado.</p>
      </header>

      <Status error={error} loading={loading && !data}>
        <Panel title="Cuentas" note={<Msg text={msg.acc} />}>
          {accounts.length ? (
            <div className="-mx-4 overflow-x-auto px-4">
              <table className="text-[13px]">
                <thead><tr>{["Cuenta", "Firma", "Plan", "Fase", "Estado", "Desde"].map((h) => <th key={h} className="th">{h}</th>)}<th className="th text-right">Saldo</th><th className="th"><span className="sr-only">Acciones</span></th></tr></thead>
                <tbody>
                  {accounts.map((a) => (
                    <tr key={a._id}>
                      <td className="td num">{a.externalAccountNumber}</td>
                      <td className="td">{a.group?.propFirm?.name || "—"}</td>
                      <td className="td">{a.group?.label}</td>
                      <td className="td">{PHASES.find(([p]) => p === a.phase)?.[1] || a.phase}</td>
                      <td className="td"><span className={`pill ${STATUS[a.status]?.[1]}`}>{STATUS[a.status]?.[0]}</span></td>
                      <td className="td num">{dayLabel(dayKey(a.createdAt))}</td>
                      <td className="td num text-right">{money(a.state.balance, false)}</td>
                      <td className="td">
                        {a.status === "active" && (
                          <button type="button" className={`btn-ghost ${armed === a._id ? "btn-danger" : ""}`} onClick={() => burn(a)}>
                            {armed === a._id ? "¿Seguro?" : "Marcar quemada"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty>Sin cuentas.</Empty>}
        </Panel>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-3">
          <Panel title="Añadir cuentas">
            <form onSubmit={addGroup} className="grid grid-cols-2 gap-3" noValidate>
              <div className="field"><label htmlFor="ag-firm">Firma</label>
                <select id="ag-firm" className="input" value={grp.propFirm} onChange={(e) => setGrp({ ...grp, propFirm: e.target.value })}>
                  <option value="">Elige…</option>{firms.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
                </select></div>
              <div className="field"><label htmlFor="ag-label">Plan</label><input id="ag-label" className="input" placeholder="Flex 25K…" value={grp.label} onChange={(e) => setGrp({ ...grp, label: e.target.value })} /></div>
              <div className="field"><label htmlFor="ag-phase">Fase</label>
                <select id="ag-phase" className="input" value={grp.phase} onChange={(e) => setGrp({ ...grp, phase: e.target.value })}>{PHASES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div className="field"><label htmlFor="ag-bal">Saldo inicial ($)</label><input id="ag-bal" className="input num" type="number" min="0" value={grp.initialBalance} onChange={(e) => setGrp({ ...grp, initialBalance: e.target.value })} /></div>
              <div className="field col-span-2"><label htmlFor="ag-numbers">Números de cuenta (uno por compra, separados por comas)</label>
                <input id="ag-numbers" className="input num" spellCheck={false} autoComplete="off" placeholder="LFE02599636700004…" value={grp.numbers} onChange={(e) => setGrp({ ...grp, numbers: e.target.value })} /></div>
              <div className="col-span-2 flex flex-wrap items-center gap-3"><button className="btn" type="submit">Añadir</button><Msg text={msg.grp} /></div>
            </form>
          </Panel>

          <Panel title="Firmas">
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[13px]">
              {firms.map((f) => <li key={f._id} className="flex justify-between"><span>{f.name}</span><span className="num text-muted">{money(f.commissionPerContract, false)} por contrato</span></li>)}
            </ul>
            <form onSubmit={addFirm} className="grid grid-cols-2 gap-3" noValidate>
              <div className="field"><label htmlFor="pf-name">Nombre</label><input id="pf-name" className="input" value={firm.name} onChange={(e) => setFirm({ ...firm, name: e.target.value })} /></div>
              <div className="field"><label htmlFor="pf-fee">Comisión por contrato ($)</label><input id="pf-fee" className="input num" type="number" min="0" step="0.01" value={firm.commissionPerContract} onChange={(e) => setFirm({ ...firm, commissionPerContract: e.target.value })} /></div>
              <div className="col-span-2 flex flex-wrap items-center gap-3"><button className="btn" type="submit">Crear firma</button><Msg text={msg.firm} /></div>
            </form>
          </Panel>
        </div>

        <Panel title="Reglas por firma" note="Se aplican a todas las cuentas de la firma">
          {firms.map((f) => {
            const rs = rules.filter((r) => r.scope === "prop_firm" && String(r.propFirm) === String(f._id));
            return (
              <div key={f._id} className="flex flex-col gap-1 border-t border-line py-2 first:border-t-0">
                <strong className="text-[13px]">{f.name}</strong>
                {rs.length ? (
                  <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-6 gap-y-1 p-0 text-[13px]">
                    {rs.map((r) => <li key={r._id} className="flex justify-between gap-2"><span className="text-muted">{RULE_LABELS[r.ruleType] || r.label}</span><span className="num">{r.textValue ? DD_TYPES.find(([v]) => v === r.textValue)?.[1] || r.textValue : r.value}</span></li>)}
                  </ul>
                ) : <span className="text-xs text-muted">Sin reglas.</span>}
              </div>
            );
          })}
          <form onSubmit={addRule} className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3" noValidate>
            <div className="field"><label htmlFor="ru-firm">Firma</label>
              <select id="ru-firm" className="input" value={rule.propFirm} onChange={(e) => setRule({ ...rule, propFirm: e.target.value })}>
                <option value="">Elige…</option>{firms.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
              </select></div>
            <div className="field"><label htmlFor="ru-type">Regla</label>
              <select id="ru-type" className="input" value={rule.ruleType} onChange={(e) => setRule({ ...rule, ruleType: e.target.value })}>
                {Object.entries(RULE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select></div>
            {rule.ruleType === "dd_type" ? (
              <div className="field"><label htmlFor="ru-text">Valor</label>
                <select id="ru-text" className="input" value={rule.textValue} onChange={(e) => setRule({ ...rule, textValue: e.target.value })}>{DD_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            ) : (
              <div className="field"><label htmlFor="ru-value">Valor</label><input id="ru-value" className="input num" type="number" step="any" value={rule.value} onChange={(e) => setRule({ ...rule, value: e.target.value })} /></div>
            )}
            <div className="flex flex-wrap items-end gap-3"><button className="btn" type="submit">Guardar regla</button><Msg text={msg.rule} /></div>
          </form>
        </Panel>
      </Status>
    </>
  );
}

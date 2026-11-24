import { Link } from "react-router-dom";
import Ascent, { liveStatus } from "../components/Ascent.jsx";
import { PageHead, Figure, Section, Status, Empty } from "../components/ui.jsx";
import { useApi } from "../lib/useApi.js";
import { dayKey, dayLabel, money, pct, shortAcct, tone } from "../lib/format.js";
import { BOARD, lostToRules } from "../lib/postmortem.js";

const TAG = { pos: "tag-ok", warn: "tag-warn", neg: "tag-bad" };
const sum = (xs, f) => xs.reduce((s, x) => s + (f(x) ?? 0), 0);
const plan = (a) => [a.firm?.name, a.plan?.name].filter(Boolean).join(" ");
const firmOf = (a) => a.firm?.name ?? "—";
const daysSince = (d) => Math.max(0, Math.round((Date.now() - new Date(d)) / 864e5));
const progress = (s) => (s.effectiveTarget ? Math.max(0, Math.min(1, s.netPnl / s.effectiveTarget)) : null);

const STAGES = [
  ["Evaluación", (a) => a.status === "active" && a.phase !== "funded"],
  ["Fondeada", (a) => a.status === "active" && a.phase === "funded"],
  ["Cerradas", (a) => a.status !== "active"],
];

function Card({ a }) {
  const s = a.state;
  if (a.status !== "active") {
    const end = a.closedAt;
    return (
      <li className="rounded-md border border-line text-[13px] hover:border-[var(--line-strong)]"><Link to={`/cuenta/${a._id}`} aria-label={`Cuenta ${shortAcct(a.externalAccountNumber)}`} className="block px-3 py-2 text-fg no-underline">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-semibold">{shortAcct(a.externalAccountNumber)}</span>
          <span className={`tag ${a.status === "burned" ? "tag-dead" : "tag-ok"}`}>{a.status === "burned" ? "quemada" : a.status === "passed" ? "pasada" : "cerrada"}</span>
        </div>
        <div className="text-muted">{plan(a)}</div>
        <div className="mt-1 flex justify-between text-faint">
          <span>{end ? dayLabel(dayKey(end)) : "—"}</span>
          <span>{money(a.money?.fees ?? 0, false)}</span>
        </div>
      </Link></li>
    );
  }
  const [status, t] = liveStatus(s);
  const p = progress(s);
  return (
    <li className="rounded-md border border-line bg-[var(--surface)] text-[13px] hover:border-[var(--line-strong)]"><Link to={`/cuenta/${a._id}`} aria-label={`Cuenta ${shortAcct(a.externalAccountNumber)}`} className="block px-3 py-3 text-fg no-underline">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[16px] font-semibold">{shortAcct(a.externalAccountNumber)}</span>
        <span className={`tag ${TAG[t]}`}>{status}</span>
      </div>
      <div className="text-muted">{plan(a)}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[22px] font-semibold leading-none text-gold">{a.riskMicros ?? "—"}</span>
        <span className="text-muted">{a.riskMicros === 1 ? "micro por trade" : "micros por trade"}</span>
      </div>
      {p != null && (
        <div className="mt-3 flex items-center gap-2">
          <div className="h-[6px] flex-1 rounded-full bg-[var(--surface-2)]">
            <div className="h-full rounded-full bg-[var(--gold)]" style={{ width: pct(p) }} />
          </div>
          <span className="w-10 text-right">{pct(p)}</span>
        </div>
      )}
      <div className="mt-2 grid grid-cols-3 gap-2 text-faint">
        <span><span className="block text-fg">{money(s.cushion, false)}</span>al suelo</span>
        <span><span className="block text-fg">{daysSince(a.openedAt)} d</span>abierta</span>
        <span><span className="block text-fg">{money(a.money?.fees ?? 0, false)}</span>cuota</span>
      </div>
    </Link></li>
  );
}

/** Que toca hacer: reponer cuentas cerradas y atender las abiertas. */
function nextActions(accounts) {
  const out = [];
  // Solo se repone si hay hueco bajo el máximo de cuentas abiertas que fija el board.
  let free = BOARD.maxOpenAccounts - accounts.filter((x) => x.status === "active").length;
  for (const a of accounts.filter((x) => x.status === "burned")) {
    if (!a.postMortem?.cause) out.push([`Post-mortem de ${shortAcct(a.externalAccountNumber)}`, "neg"]);
    const end = new Date(a.closedAt ?? a.updatedAt);
    const replaced = accounts.some((b) => b !== a && plan(b) === plan(a) && new Date(b.openedAt) > end);
    if (!replaced && free > 0) {
      out.push([`Reponer ${shortAcct(a.externalAccountNumber)}: la fila lista de Próximas cuentas`, "warn"]); // decisión 32
      free--;
    }
  }
  for (const a of accounts.filter((x) => x.status === "active")) {
    const [status, t] = liveStatus(a.state);
    if (t !== "pos" || status === "Objetivo alcanzado") out.push([`${shortAcct(a.externalAccountNumber)}: ${status}`, t]);
  }
  return out;
}

/** Portada de la mesa: la rotacion de cuentas. */
export default function Dashboard() {
  const { data, error, loading } = useApi("/accounts");
  const accounts = data || [];

  const open = accounts.filter((a) => a.status === "active");
  const closed = accounts.filter((a) => a.status !== "active");
  const passed = closed.filter((a) => a.status === "passed").length;
  const funded = accounts.filter((a) => a.phase === "funded" || a.status === "passed").length;
  const fees = sum(accounts, (a) => a.money?.fees);
  const actions = nextActions(accounts);
  const lost = lostToRules(accounts);

  const firms = Object.entries(accounts.reduce((m, a) => ((m[firmOf(a)] ??= []).push(a), m), {}));

  return (
    <>
      <PageHead title="Rotación" />
      <Status error={error} loading={loading && !data}>
        <div className="flex flex-wrap items-end gap-x-14 gap-y-6">
          <Figure big label="cuentas abiertas" value={open.length} />
          <Figure label="tasa de paso" value={closed.length ? pct(passed / closed.length) : "—"}/>
          <Figure label="coste medio por cuenta" value={accounts.length ? money(fees / accounts.length, false) : "—"} />
          <Figure label="coste por fondeada" value={funded ? money(fees / funded, false) : "—"} />
          {lost > 0 && <Figure label="perdido en cuotas por no cumplir las reglas" value={money(-lost)} toneClass="text-neg" />}
        </div>

        <Section title="Próximas acciones">
          {actions.length ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[14px]">
              {actions.map(([text, t]) => (
                <li key={text} className="flex items-center gap-3">
                  <span className="h-2 w-2 flex-none rounded-full" style={{ background: `var(--${t})` }} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          ) : <Empty>Nada pendiente.</Empty>}
        </Section>

        <Section title="Pipeline">
          <div className="grid gap-6 md:grid-cols-3">
            {STAGES.map(([name, is]) => {
              const xs = accounts.filter(is);
              return (
                <div key={name} className="flex flex-col gap-3">
                  <h3 className="flex items-baseline justify-between text-[13px] font-semibold uppercase tracking-wide text-muted">
                    {name}<span className="font-normal">{xs.length}</span>
                  </h3>
                  {xs.length ? <ul className="m-0 flex list-none flex-col gap-2 p-0">{xs.map((a) => <Card key={a._id} a={a} />)}</ul> : <p className="text-[13px] text-faint">—</p>}
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Por firma">
          <div className="overflow-x-auto">
            <table className="text-[14px]">
              <thead>
                <tr>
                  <th className="th">Firma</th>
                  {["Compradas", "Abiertas", "Pasadas", "Quemadas", "Paso", "Cuotas", "Cobrado"].map((h) => <th key={h} className="th r">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {firms.map(([firm, xs]) => {
                  const p = xs.filter((a) => a.status === "passed").length;
                  const b = xs.filter((a) => a.status === "burned").length;
                  const cobrado = sum(xs, (a) => a.money?.payouts);
                  return (
                    <tr key={firm}>
                      <td className="td font-medium">{firm}</td>
                      <td className="td r">{xs.length}</td>
                      <td className="td r">{xs.filter((a) => a.status === "active").length}</td>
                      <td className="td r">{p}</td>
                      <td className="td r">{b}</td>
                      <td className="td r">{p + b ? pct(p / (p + b)) : "—"}</td>
                      <td className="td r">{money(sum(xs, (a) => a.money?.fees), false)}</td>
                      <td className={`td r ${tone(cobrado)}`}>{money(cobrado, false)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Cuentas abiertas">
          {open.length ? <ul className="m-0 list-none p-0">{open.map((a) => <Ascent key={a._id} account={a} />)}</ul> : <Empty>Sin cuentas abiertas.</Empty>}
        </Section>
      </Status>
    </>
  );
}

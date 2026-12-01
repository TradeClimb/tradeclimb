import { Link } from "react-router-dom";
import { Mark } from "./Logo.jsx";
import { money, shortAcct } from "../lib/format.js";

const PHASE = { phase_1: "evaluación", phase_2: "fase 2", phase_3: "fase 3", funded: "fondeada", standalone: "" };

/**
 * Lo que de verdad se puede perder hoy: el DLL que queda, pero nunca mas que la
 * distancia al suelo. Si el colchon es menor que el DLL, manda el colchon.
 */
export function roomToday(s) {
  const opts = [s.dllRemaining, s.cushion].filter((v) => v != null);
  return opts.length ? Math.max(0, Math.min(...opts)) : null;
}

function riskTone(s) {
  const room = roomToday(s);
  if (s.dllHit || room === 0) return "neg";
  if (s.dll && s.cushion < s.dll) return "warn";
  return "pos";
}

/**
 * La cordada: barra del suelo (izquierda, donde muere la cuenta) a la cima (objetivo).
 * Marca el saldo inicial, el actual y, rayado, lo que se puede caer hoy.
 */
function Rope({ account }) {
  const s = account.state;
  const start = account.initialBalance;
  const summit = s.effectiveTarget != null ? start + s.effectiveTarget : null;
  if (s.floor == null || summit == null) return null;

  const lo = s.floor;
  const hi = Math.max(summit, s.balance);
  const at = (v) => `${(Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * 100).toFixed(2)}%`;
  const room = roomToday(s) ?? 0;
  const tone = riskTone(s);
  const toneVar = `var(--${tone})`;

  return (
    <div
      role="img"
      aria-label={`Saldo ${money(s.balance, false)}. Suelo ${money(s.floor, false)}, a ${money(s.cushion, false)}. Cima ${money(summit, false)}, a ${money(s.toTarget, false)}. Hoy puedes perder ${money(room, false)}.`}
      className="relative pb-7 pt-9"
    >
      {/* saldo actual */}
      <span className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-[13px] font-semibold text-fg" style={{ left: at(s.balance) }}>
        {money(s.balance, false)}
      </span>
      <div className="relative h-[6px] rounded-full bg-surface-2">
        {/* tramo recorrido desde el suelo */}
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: at(s.balance), background: toneVar, opacity: 0.85 }} />
        {/* lo que se puede caer hoy, rayado */}
        <div
          className="absolute -top-[5px] h-[16px]"
          style={{
            left: at(s.balance - room),
            width: `calc(${at(s.balance)} - ${at(s.balance - room)})`,
            backgroundImage: `repeating-linear-gradient(135deg, ${toneVar} 0 1.5px, transparent 1.5px 6px)`,
            opacity: 0.55,
          }}
        />
        {/* saldo inicial */}
        <div className="absolute -top-[6px] h-[18px] w-px bg-faint" style={{ left: at(start) }} />
        {/* marcador del saldo */}
        <div className="absolute -top-[9px] h-[24px] w-[3px] -translate-x-1/2 rounded-sm bg-fg" style={{ left: at(s.balance) }} />
      </div>
      <span className="absolute bottom-0 left-0 text-[12px] text-neg">Suelo {money(s.floor, false)}{s.locked ? " (fijo)" : ""}</span>
      <span className="absolute bottom-0 -translate-x-1/2 whitespace-nowrap text-[12px] text-faint" style={{ left: at(start) }}>inicio</span>
      <span className="absolute bottom-0 right-0 flex items-center gap-1.5 text-[12px] text-gold">
        <Mark size={14} />
        {money(summit, false)}
      </span>
    </div>
  );
}

function Num({ label, value, toneClass = "" }) {
  return (
    <div className="flex flex-col">
      <span className={`text-[18px] font-semibold leading-tight ${toneClass}`}>{value}</span>
      <span className="text-[12px] text-muted">{label}</span>
    </div>
  );
}

/** Estado vivo de una cuenta abierta: que toca hacer con ella hoy. */
export function liveStatus(s) {
  if (s.stoppedByCro) {
    const n = s.daysTradedWhileStopped; // decisión 38: cada día operado parada aplaza una semana
    return [n ? `Parada: revisión del CRO, +${n} sem. por operarla parada` : "Parada: revisión del CRO", "neg"]; // decisión 27
  }
  if (s.locksPending) return ["Parada: falta captura de bloqueos", "neg"]; // decisión 37
  if (s.toTarget === 0) return ["Objetivo alcanzado", "pos"];
  const room = roomToday(s);
  if (s.dllHit || room === 0) return ["Parada hoy", "neg"];
  if (s.dayClosedByGiveBack) return ["Día cerrado: devuelto el 50 %", "neg"]; // decisión 35
  if (s.dll && s.cushion < s.dll) return ["Suelo más cerca que el DLL", "warn"];
  if (s.effectiveTarget > s.target) return ["Objetivo subido por consistencia", "warn"];
  return ["Operable", "pos"];
}

const TAG = { pos: "tag-ok", warn: "tag-warn", neg: "tag-bad" };
const ruleText = (r) => (r.textValue ?? (r.value < 1 && r.value > 0 ? `${Math.round(r.value * 100)}%` : money(r.value, false)));

export default function Ascent({ account }) {
  const s = account.state;
  const plan = [account.firm?.name, account.plan?.name].filter(Boolean).join(" ");
  const phase = PHASE[account.phase];
  const room = roomToday(s);
  const [status, statusTone] = liveStatus(s);
  const rules = Object.values(account.rules ?? {});

  return (
    <li className="grid grid-cols-1 gap-x-10 gap-y-4 border-t border-line py-6 md:grid-cols-[220px_1fr]">
      <div className="flex flex-col gap-1">
        <Link to={`/cuenta/${account._id}`} className="w-fit text-[22px] font-semibold leading-none text-fg no-underline hover:underline">{shortAcct(account.externalAccountNumber)}</Link>
        {account.code && <span className="font-mono text-[12px] text-faint">{account.code}</span>}
        <span className="text-[13px] text-muted">{plan}{phase ? ` · ${phase}` : ""}</span>
        <span className={`tag ${TAG[statusTone]} mt-1 w-fit`}>{status}</span>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Rope account={account} />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Num label="micros por trade" value={account.riskMicros ?? "—"} toneClass="text-gold" />
          <Num label="puede perder hoy" value={money(room, false)} toneClass={`text-${riskTone(s)}`} />
          <Num label="P&L de hoy" value={money(s.todayPnl)} toneClass={s.todayPnl > 0 ? "text-pos" : s.todayPnl < 0 ? "text-neg" : ""} />
          <Num label="hasta el suelo" value={money(s.cushion, false)} />
          <Num label="hasta el objetivo" value={s.toTarget > 0 ? money(s.toTarget, false) : "alcanzado"} />
          <Num label="días operados" value={s.daysTraded} />
          <Num label={s.maxDayAllowed != null ? `mejor día, máx. ${money(s.maxDayAllowed, false)}` : "mejor día"} value={money(s.bestDay, false)} toneClass={s.maxDayAllowed != null && s.bestDay > s.maxDayAllowed ? "text-warn" : ""} />
          <Num label="cuota" value={money(account.money?.fees ?? 0, false)} />
                  </div>
        {rules.length > 0 && (
          <details className="text-[13px]">
            <summary className="w-fit cursor-pointer text-muted hover:text-fg">Reglas</summary>
            <dl className="m-0 mt-3 grid grid-cols-2 gap-x-8 gap-y-1 sm:grid-cols-3">
              {rules.map((r) => (
                <div key={r.label} className="flex justify-between gap-3 border-b border-line py-1">
                  <dt className="text-muted">{r.label}</dt>
                  <dd className="m-0">{ruleText(r)}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
      </div>
    </li>
  );
}

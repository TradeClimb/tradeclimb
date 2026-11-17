import { Mark } from "./Logo.jsx";
import { dayLabel, dayKey, money, shortAcct } from "../lib/format.js";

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

export default function Ascent({ account, color, selected, onSelect }) {
  const s = account.state;
  const firm = account.group?.propFirm?.name;
  const plan = [firm, account.group?.label].filter(Boolean).join(" ");
  const phase = PHASE[account.phase];

  if (account.status === "burned") {
    return (
      <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-line py-3 text-[14px] text-faint">
        <span className="font-semibold line-through">{shortAcct(account.externalAccountNumber)}</span>
        <span>{plan}, quemada{account.group?.burnedAt ? ` el ${dayLabel(dayKey(account.group.burnedAt))}` : ""}</span>
        <span className="ml-auto">saldo final {money(s.balance, false)}</span>
      </li>
    );
  }

  const room = roomToday(s);
  const tone = riskTone(s);
  return (
    <li className="border-t border-line">
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={`grid w-full grid-cols-1 gap-x-10 gap-y-4 border-0 bg-transparent px-0 py-6 text-left md:grid-cols-[220px_1fr] ${
          selected ? "bg-surface" : "hover:bg-surface"
        }`}
      >
        <span className="flex flex-col gap-1 md:pl-2">
          <span className="flex items-center gap-2 text-[22px] font-semibold leading-none">
            <span className="h-4 w-1 rounded-sm" style={{ background: color }} aria-hidden="true" />
            {shortAcct(account.externalAccountNumber)}
          </span>
          <span className="text-[13px] text-muted">{plan}{phase ? `, ${phase}` : ""}</span>
          {s.dllHit && <span className="tag tag-bad mt-1 w-fit">DLL tocado hoy</span>}
          {!s.dllHit && tone === "warn" && <span className="tag tag-warn mt-1 w-fit">El suelo está más cerca que el DLL</span>}
        </span>
        <span className="flex min-w-0 flex-col gap-4 md:pr-2">
          <Rope account={account} />
          <span className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Num label="puedes perder hoy" value={money(room, false)} toneClass={`text-${tone}`} />
            <Num label="P&L de hoy" value={money(s.todayPnl)} toneClass={s.todayPnl > 0 ? "text-pos" : s.todayPnl < 0 ? "text-neg" : ""} />
            <Num label="hasta el suelo" value={money(s.cushion, false)} />
            <Num label={s.effectiveTarget > s.target ? "hasta la cima (subida por consistencia)" : "hasta la cima"} value={s.toTarget > 0 ? money(s.toTarget, false) : "alcanzada"} />
          </span>
        </span>
      </button>
    </li>
  );
}

import { Dot, Meter } from "./ui.jsx";
import { money, pct, shortAcct, tone } from "../lib/format.js";

const PHASE = { phase_1: "Fase 1", phase_2: "Fase 2", phase_3: "Fase 3", funded: "Fondeada", standalone: "Cuenta" };

function Row({ k, v, vClass = "" }) {
  return (
    <div className="flex justify-between gap-2 text-[13px]">
      <span className="text-muted">{k}</span>
      <span className={`num ${vClass}`}>{v}</span>
    </div>
  );
}

/** Estado de una cuenta frente a sus reglas: DLL, suelo, objetivo y consistencia. */
export default function AccountCard({ account, color, selected, onSelect }) {
  const s = account.state;
  const dead = account.status === "burned";
  const dllUsed = s.dll ? Math.min(1, Math.max(0, -s.todayPnl) / s.dll) : 0;
  const dllColor = dllUsed >= 1 ? "var(--neg)" : dllUsed >= 0.75 ? "var(--warn)" : "var(--pos)";
  const firm = account.group?.propFirm?.name;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      aria-label={`${shortAcct(account.externalAccountNumber)}, saldo ${money(s.balance, false)}${dead ? ", quemada" : ""}`}
      className={`card flex flex-col gap-2.5 p-4 text-left ${dead ? "bg-surface-2" : ""} ${
        selected ? "border-accent shadow-[0_0_0_1px_var(--accent)]" : ""
      }`}
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-2 text-base font-semibold">
          <Dot color={color} />
          {shortAcct(account.externalAccountNumber)}
        </span>
        {dead ? (
          <span className="pill pill-dead">Quemada</span>
        ) : (
          <span className="pill pill-muted">{[firm, account.group?.label, PHASE[account.phase]].filter(Boolean).join(" · ")}</span>
        )}
      </span>

      <span>
        <span className="label block">{dead ? "Saldo final" : "Saldo"}</span>
        <span className={`num block text-xl font-semibold ${dead ? "text-muted line-through" : ""}`}>{money(s.balance, false)}</span>
      </span>

      {!dead && (
        <>
          <Row k="Hoy" v={money(s.todayPnl)} vClass={tone(s.todayPnl)} />
          {s.dll != null && (
            <span className="flex flex-col gap-1">
              <Meter value={dllUsed} color={dllColor} label={`DLL usado ${pct(dllUsed)}`} />
              <Row k={`Margen DLL de ${money(s.dll, false)}`} v={money(s.dllRemaining, false)} vClass={s.dllHit ? "text-neg" : ""} />
            </span>
          )}
          {s.floor != null && (
            <>
              <Row
                k={`Suelo ${money(s.floor, false)}${s.locked ? " (bloqueado)" : ""}`}
                v={`${money(s.cushion, false)} colchón`}
                vClass={s.dll != null && s.cushion < s.dll ? "text-neg" : ""}
              />
              <Row k="DD usado" v={pct(s.ddUsed)} vClass={s.ddUsed >= 0.5 ? "text-neg" : ""} />
            </>
          )}
          {s.effectiveTarget != null && (
            <span className="flex flex-col gap-1">
              <Meter
                value={s.netPnl / s.effectiveTarget}
                color={s.netPnl >= 0 ? "var(--pos)" : "var(--neg)"}
                label={`Progreso al objetivo ${pct(s.netPnl / s.effectiveTarget)}`}
                height={6}
              />
              <Row
                k={`Objetivo ${money(s.effectiveTarget, false)}${s.effectiveTarget > s.target ? " (subido por consistencia)" : ""}`}
                v={s.toTarget > 0 ? `faltan ${money(s.toTarget, false)}` : "cumplido"}
              />
            </span>
          )}
          {s.maxDayAllowed != null && (
            <Row k="Máximo por día (consistencia)" v={money(s.maxDayAllowed, false)} vClass={s.bestDay > s.maxDayAllowed ? "text-neg" : ""} />
          )}
        </>
      )}
      <Row k="Días operados · ganadores" v={`${s.daysTraded} · ${s.winningDays}`} />
    </button>
  );
}

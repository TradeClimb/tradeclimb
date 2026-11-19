import { describe, it, expect } from "vitest";
import { parseTradovatePaste } from "../src/lib/tradovate.js";
import { accountState, edge, dailyNets, ratios } from "../src/lib/metrics.js";
import { zonedTime } from "../src/lib/time.js";
import { pasteByAccount } from "./helpers.js";

// Reglas LucidFlex 25K
const LUCID = {
  max_drawdown: { value: 1000 },
  dd_type: { textValue: "trailing_eod" },
  floor_lock: { value: 25100 },
  profit_target: { value: 1250 },
  consistency: { value: 0.4 },
  daily_loss_limit: { value: 600 },
};

const paste = pasteByAccount();
const tradesOf = (acct) =>
  parseTradovatePaste(paste[acct], 1).rows.map((r) => ({ ...r, account: acct, netPnl: r.grossPnl - r.commission }));
const at = (d, h = 12) => zonedTime(...d.split("-").map(Number), h);
const state = (acct, now) => accountState({ initialBalance: 25000, trades: tradesOf(acct), rules: LUCID, now });

describe("trades reales 16-19 nov (cuadrados con Tradovate)", () => {
  it("saldos netos por cuenta", () => {
    expect(state("LFE02599636700001", at("2026-11-19", 23)).balance).toBeCloseTo(24860.5, 2); // Tradovate 19 nov
    expect(state("LFE02599636700002", at("2026-11-18")).balance).toBeCloseTo(23970.5, 2);
    expect(state("LFE02599636700003", at("2026-11-19", 23)).balance).toBeCloseTo(25114.5, 2); // Tradovate 19 nov
  });

  it("el suelo de 003 sube a 24.324 por el cierre del 16 y no cuenta el dia en curso", () => {
    expect(dailyNets(tradesOf("LFE02599636700003"))["2026-11-16"]).toBeCloseTo(324, 2);
    expect(state("LFE02599636700003", at("2026-11-17", 18)).floor).toBeCloseTo(24324, 2);
    expect(state("LFE02599636700003", at("2026-11-16", 18)).floor).toBe(24000);
  });

  it("001 toca el DLL el 16", () => {
    const s = state("LFE02599636700001", at("2026-11-16", 18));
    expect(s.todayPnl).toBeCloseTo(-607.5, 2);
    expect(s.dllHit).toBe(true);
    expect(s.dllRemaining).toBe(0);
  });
});

describe("reglas", () => {
  const day = (d, pnl) => ({ account: "X", entryAt: at(d), exitAt: at(d), netPnl: pnl });

  it("el suelo se bloquea en 25.100 cuando el cierre supera 26.100", () => {
    const s = accountState({ initialBalance: 25000, trades: [day("2026-11-10", 1200)], rules: LUCID, now: at("2026-11-11") });
    expect(s.floor).toBe(25100);
    expect(s.locked).toBe(true);
  });

  it("la consistencia sube el objetivo si un dia pesa demasiado", () => {
    const s = accountState({
      initialBalance: 25000, trades: [day("2026-11-10", 600), day("2026-11-11", 100)], rules: LUCID, now: at("2026-11-12"),
    });
    expect(s.effectiveTarget).toBe(1500);
    expect(s.toTarget).toBe(800);
  });

  it("DD estatico no se mueve", () => {
    const s = accountState({
      initialBalance: 50000, trades: [day("2026-11-10", 2000)],
      rules: { max_drawdown: { value: 2000 }, dd_type: { textValue: "static" } }, now: at("2026-11-12"),
    });
    expect(s.floor).toBe(48000);
  });
});

describe("edge", () => {
  it("las salidas parciales de una entrada cuentan como una decision", () => {
    const e1 = at("2026-11-17", 16);
    const e2 = at("2026-11-17", 17);
    const r = edge([
      { account: "A", entryAt: e1, netPnl: 50 },
      { account: "A", entryAt: e1, netPnl: 30 },
      { account: "A", entryAt: e2, netPnl: -40 },
    ]);
    expect(r.entries).toBe(2);
    expect(r.p).toBe(0.5);
    expect(r.b).toBe(2);
    expect(r.breakEvenP).toBeCloseTo(1 / 3, 5);
  });
});

describe("ratios", () => {
  const T = (day, net, h = 10) => ({ account: "a", entryAt: zonedTime(2026, 11, day, h), netPnl: net });
  const r = ratios({ trades: [T(16, -100), T(17, 300), T(18, 100), T(18, -50, 11)], capital: 10000, fees: 50 });

  it("ROI sobre capital y sobre cuotas", () => {
    expect(r.net).toBe(250);
    expect(r.roiCapital).toBeCloseTo(0.025, 6);
    expect(r.roiFees).toBeCloseTo(5, 6);
  });

  it("Sharpe y Sortino diarios anualizados", () => {
    // retornos diarios: -0.01, 0.03, 0.005 -> media 0.008333, desv 0.020207
    expect(r.sharpe).toBeCloseTo((0.025 / 3 / 0.0202073) * Math.sqrt(252), 2);
    expect(r.sortino).toBeCloseTo((0.025 / 3 / Math.sqrt(0.0001 / 3)) * Math.sqrt(252), 2);
  });

  it("drawdown, recuperacion y rachas", () => {
    expect(r.maxDrawdown).toBe(-100);
    expect(r.recoveryFactor).toBeCloseTo(2.5, 6);
    expect(r.winningDays).toBeCloseTo(2 / 3, 6);
    expect(r.maxLossStreak).toBe(1);
  });
});

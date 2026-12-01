import { describe, it, expect } from "vitest";
import { parseTradovatePaste } from "../src/lib/tradovate.js";
import { accountState, edge, dailyNets, ratios, discipline, byKey, rootOf, accountPath, accountsSummary, postMortemStats, withRules } from "../src/lib/metrics.js";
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

describe("disciplina", () => {
  const at = (h, m, sec = 0) => zonedTime(2026, 11, 19, h, m, sec);
  const T = (acc, e, x, net, dir = "long", sym = "MNQZ6", qty = 1) => ({ account: acc, entryAt: e, exitAt: x, netPnl: net, direction: dir, symbol: sym, qty });
  const trades = [
    T("a", at(15, 0), at(15, 2), -50),            // perdida
    T("a", at(15, 3), at(15, 6), 40),             // reentrada a 60 s de la perdida
    T("a", at(15, 5), at(15, 7), 20),             // solapada con la anterior
    T("a", at(15, 5), at(15, 9), 10),             // parcial de la misma entrada
    T("b", at(16, 0), at(16, 10), -30, "short", "MESZ6"),
  ];
  const d = discipline(trades);

  it("junta parciales, cuenta solapadas y reentradas", () => {
    expect(d.entries).toBe(4);
    expect(d.overlaps).toBe(1);
    expect(d.revenge).toBe(1);
    expect(d.perDayMax).toBe(3);
    expect(d.perDayAvg).toBe(2);
  });

  it("duracion de ganadoras frente a perdedoras", () => {
    expect(d.durWin).toBe((180 + 240) / 2);
    expect(d.durLoss).toBe((120 + 600) / 2);
  });

  it("por lado y por activo", () => {
    expect(byKey(trades, (e) => e.direction).find((r) => r.key === "short")).toMatchObject({ entries: 1, net: -30 });
    expect(byKey(trades, (e) => rootOf(e.symbol)).map((r) => r.key)).toEqual(["MNQ", "MES"]);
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

describe("cuentas como unidad", () => {
  const p = (n) => accountPath({ initialBalance: 25000, trades: tradesOf(n), rules: LUCID });

  it("la 002 toca el suelo; 001 y 003 no", () => {
    expect(p("LFE02599636700002").touchedFloor).toBe(true);
    expect(p("LFE02599636700002").net).toBeCloseTo(-1029.5, 2);
    expect(p("LFE02599636700001").touchedFloor).toBe(false);
    expect(p("LFE02599636700003").touchedFloor).toBe(false);
  });

  it("maximo avance hacia el objetivo, entre 0 y 1", () => {
    for (const n of ["LFE02599636700001", "LFE02599636700002", "LFE02599636700003"]) {
      const v = p(n).maxProgress;
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
  });

  it("resumen de cartera: paso y quema", () => {
    const s = accountsSummary([{ status: "burned" }, { status: "passed" }, { status: "active" }]);
    expect(s).toMatchObject({ played: 3, open: 1, closed: 2, passRate: 0.5, burnRate: 0.5 });
  });
});

describe("post-mortem", () => {
  const t = (entryAt, exitAt, qty, netPnl) => ({ account: "a", entryAt: new Date(entryAt), exitAt: new Date(exitAt), qty, netPnl });
  it("separa por tamaño, cuenta las entradas por encima del riesgo, las solapadas y los días con DLL", () => {
    const trades = [
      t("2026-11-16T15:00:00Z", "2026-11-16T15:05:00Z", 1, 50),
      t("2026-11-16T15:10:00Z", "2026-11-16T15:30:00Z", 1, -100),
      t("2026-11-16T15:10:00Z", "2026-11-16T15:20:00Z", 1, -100),
      t("2026-11-16T15:15:00Z", "2026-11-16T15:25:00Z", 3, -450),
    ];
    const s = postMortemStats(trades, { riskMicros: 1, dll: 600 });
    expect(s.entries).toBe(3);
    expect(s.bySize.map((x) => [x.size, x.n, x.net])).toEqual([["1", 1, 50], ["2", 1, -200], ["3+", 1, -450]]);
    expect(s.overRule).toEqual({ n: 2, net: -650 });
    expect(s.overlaps).toEqual({ n: 1, net: -450 });
    expect(s.dllDays).toBe(1);
  });
});

describe("cumpliendo las reglas", () => {
  const t = (entryAt, exitAt, qty, netPnl) => ({ account: "a", entryAt: new Date(entryAt), exitAt: new Date(exitAt), qty, netPnl });
  const rules = { max_drawdown: { value: 1000 }, dd_type: { textValue: "trailing_eod" } };
  it("reduce a 1 micro, quita las promediadas, para con el DLL propio y topa cada trade", () => {
    const trades = [
      t("2026-11-16T15:00:00Z", "2026-11-16T15:30:00Z", 2, -400),
      t("2026-11-16T15:10:00Z", "2026-11-16T15:20:00Z", 2, -300),
      t("2026-11-16T16:00:00Z", "2026-11-16T16:10:00Z", 1, -180),
      t("2026-11-16T17:00:00Z", "2026-11-16T17:10:00Z", 1, 100),
    ];
    const s = Object.fromEntries(withRules(trades, { riskMicros: 1, dailyLoss: 300, perTradeLoss: 150, initialBalance: 25000, rules }).map((x) => [x.key, x]));
    expect(s.real.net).toBe(-780);
    expect(s.real.survives).toBe(true);
    expect(s.size.net).toBe(-430);
    expect(s.noAvg.net).toBe(-280);
    expect(s.dll.net).toBe(-380);
    expect(s.cap.net).toBe(-300);
  });
  it("marca si la cuenta habría tocado el suelo", () => {
    const s = withRules([t("2026-11-16T15:00:00Z", "2026-11-16T15:30:00Z", 3, -1200)], { riskMicros: 1, initialBalance: 25000, rules });
    expect(s[0].survives).toBe(false);
    expect(s[1].survives).toBe(true);
  });
});

import { sizeBreaches, weekOf } from "../src/lib/metrics.js";
describe("incumplimientos de tamaño", () => {
  const t = (entry, exit, qty = 1) => ({ account: "a", entryAt: new Date(entry), exitAt: new Date(exit), qty, netPnl: 0 });
  const trades = [
    t("2026-11-23T15:43:00Z", "2026-11-23T15:50:00Z", 2),
    t("2026-11-24T16:06:05Z", "2026-11-24T16:12:05Z"),
    t("2026-11-24T16:10:59Z", "2026-11-24T16:12:05Z"),
    t("2026-11-24T16:22:20Z", "2026-11-24T16:25:03Z"),
  ];
  it("cuenta las entradas de mas de 1 micro; las solapadas de 1 micro no", () => {
    const r = sizeBreaches(trades, { now: new Date("2026-11-24T22:00:00Z") });
    expect(r.list).toHaveLength(1);
    expect(r.week).toBe(1);
  });
  it("la revision del CRO y la semana nueva reinician la cuenta", () => {
    expect(sizeBreaches(trades, { now: new Date("2026-11-24T22:00:00Z"), since: "2026-11-24T00:00:00Z" }).week).toBe(0);
    expect(sizeBreaches(trades, { now: new Date("2026-12-01T15:00:00Z") }).week).toBe(0);
    expect(weekOf("2026-11-29")).toBe("2026-11-23");
  });
  it("la parada (decisión 27) dura hasta la revisión del CRO, no hasta el lunes", () => {
    const two = [...trades, t("2026-11-25T15:41:13Z", "2026-11-25T15:43:51Z", 2)];
    const monday = new Date("2026-11-30T15:00:00Z");
    expect(sizeBreaches(two, { now: monday, stopAfter: 2 })).toMatchObject({ week: 0, stopped: true });
    expect(sizeBreaches(two, { now: monday, stopAfter: 2, since: "2026-11-28T18:00:00Z" }).stopped).toBe(false);
    expect(sizeBreaches(trades, { now: monday, stopAfter: 2 }).stopped).toBe(false);
  });
  it("cuenta los días operados con la cuenta parada (decisión 38)", () => {
    const two = [
      ...trades,
      t("2026-11-25T15:41:13Z", "2026-11-25T15:43:51Z", 2), // se para aquí
      t("2026-11-25T16:00:00Z", "2026-11-25T16:05:00Z"), // mismo día: no aplaza
      t("2026-11-26T15:00:00Z", "2026-11-26T15:05:00Z"),
      t("2026-11-26T16:00:00Z", "2026-11-26T16:05:00Z"),
      t("2026-11-30T15:00:00Z", "2026-11-30T15:05:00Z"),
    ];
    const r = sizeBreaches(two, { now: new Date("2026-11-30T20:00:00Z"), stopAfter: 2 });
    expect(r.stoppedAt).toEqual(new Date("2026-11-25T15:41:13Z"));
    expect(r.stoppedDays).toBe(2);
  });
});

import { ruleBreaches } from "../src/lib/metrics.js";
describe("decisión 35: solapadas y devolución del 50 %", () => {
  const t = (entry, exit, netPnl) => ({ account: "a", entryAt: new Date(entry), exitAt: new Date(exit), qty: 1, netPnl });
  it("marca la solapada y la entrada tras devolver la mitad del máximo", () => {
    const ts = [
      t("2026-11-25T15:00:00Z", "2026-11-25T15:10:00Z", 200), // max 200
      t("2026-11-25T15:20:00Z", "2026-11-25T15:40:00Z", -120), // net 80 <= 100: dia cerrado
      t("2026-11-25T15:30:00Z", "2026-11-25T15:45:00Z", 10), // solapada (y antes del cierre)
      t("2026-11-25T16:00:00Z", "2026-11-25T16:05:00Z", 5), // tras el cierre
    ];
    const r = ruleBreaches(ts, { since: "2026-11-25T00:00:00Z", now: new Date("2026-11-25T20:00:00Z") });
    expect(r.list.map((b) => b.rule)).toEqual(["solapada", "devolucion"]);
    expect(r.dayClosedToday).toBe(true);
  });
  it("no cuenta nada anterior a la decisión", () => {
    const ts = [t("2026-11-24T16:06:05Z", "2026-11-24T16:12:05Z", -63), t("2026-11-24T16:10:59Z", "2026-11-24T16:12:05Z", 92)];
    expect(ruleBreaches(ts, { since: "2026-11-25T05:00:00Z", now: new Date("2026-11-24T22:00:00Z") }).list).toHaveLength(0);
  });
});

import { rulesFor } from "../src/lib/rules.js";
describe("reglas por fase", () => {
  const plan = { rules: { profit_target: 1500, max_drawdown: 1000 }, fundedRules: { consistency: 0.35 } };
  it("la evaluacion no lleva las reglas de la fondeada", () => {
    expect(Object.keys(rulesFor(plan, { phase: "phase_1" }))).toEqual(["profit_target", "max_drawdown"]);
  });
  it("la fondeada quita el objetivo y añade las suyas", () => {
    expect(Object.keys(rulesFor(plan, { phase: "funded" }))).toEqual(["max_drawdown", "consistency"]);
  });
});

import { currentLeg } from "../src/lib/metrics.js";
describe("una cuenta, varios números", () => {
  const trades = [{ entryAt: "2026-11-24T15:00:00Z", netPnl: 1500 }, { entryAt: "2026-12-02T15:00:00Z", netPnl: 120 }];
  it("sin tramos mide toda la cuenta", () => {
    expect(currentLeg({ initialBalance: 25000 }, trades)).toMatchObject({ initialBalance: 25000, leg: null });
  });
  it("la fondeada arranca con su saldo y solo sus trades", () => {
    const a = { initialBalance: 25000, numbers: [{ number: "E1", from: "2026-11-23" }, { number: "F1", phase: "funded", startBalance: 25000, from: "2026-12-01" }] };
    const r = currentLeg(a, trades);
    expect(r.trades).toHaveLength(1);
    expect(r.leg.number).toBe("F1");
  });
});

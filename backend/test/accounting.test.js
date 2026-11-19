import { describe, it, expect } from "vitest";
import { financeSummary, ledgerCsv, toEur } from "../src/lib/accounting.js";

const luc = { name: "Lucid" };
const mv = (o) => ({ date: "2026-11-16T12:00:00Z", segment: "FUT", currency: "USD", fxRate: 0.9, ...o });

const MOVES = [
  mv({ code: "EV-FUT-LUC-25K-014-261116", type: "EV", amount: 45.5, treasury: "CEO", propFirm: luc }),
  mv({ code: "APO-OPS-CEO-261120", type: "APO", segment: "OPS", amount: 100, currency: "EUR", fxRate: 1, treasury: "WSE-EUR", date: "2026-11-20T12:00:00Z" }),
  mv({ code: "CAM-OPS-WSE-261121", type: "CAM", segment: "OPS", amount: 90, currency: "EUR", fxRate: 1, treasury: "WSE-EUR", toTreasury: "WSE-USD", toAmount: 100, toCurrency: "USD", date: "2026-11-21T12:00:00Z" }),
  mv({ code: "EV-FUT-LUC-25K-017-261122", type: "EV", amount: 50, treasury: "WSE-USD", propFirm: luc, date: "2026-11-22T12:00:00Z" }),
  mv({ code: "PY-FUT-LUC-25K-014-261215", type: "PY", amount: 500, treasury: "WSE-USD", propFirm: luc, date: "2026-12-15T12:00:00Z" }),
  mv({ code: "SW-OPS-TV-261201", type: "SW", segment: "OPS", amount: 15, treasury: "WSE-USD", date: "2026-12-01T12:00:00Z" }),
];

describe("contabilidad", () => {
  it("convierte a EUR y marca lo que no tiene cambio", () => {
    expect(toEur(10, "EUR")).toBe(10);
    expect(toEur(10, "USD", 0.9)).toBe(9);
    expect(toEur(10, "USD")).toBeNull();
  });

  const s = financeSummary(MOVES);

  it("resultado: ingresos menos gastos, sin capital ni cambios", () => {
    expect(s.income).toBe(450); // 500 * 0.9
    expect(s.expenses).toBe(40.95 + 45 + 13.5);
    expect(s.net).toBe(450 - 99.45);
  });

  it("aportacion del CEO: APO más lo pagado con dinero personal, frente al tope", () => {
    expect(s.contribution.eur).toBe(100 + 40.95);
    expect(s.contribution.left).toBe(350 - 140.95);
  });

  it("caja por tesoreria: lo pagado por el CEO no toca la caja", () => {
    const cash = Object.fromEntries(s.cash.map((c) => [`${c.treasury} ${c.currency}`, c.balance]));
    expect(cash["WSE-EUR EUR"]).toBe(10); // 100 − 90
    expect(cash["WSE-USD USD"]).toBe(100 - 50 + 500 - 15);
    expect(cash["CEO USD"]).toBeUndefined();
  });

  it("por firma: cobrado por cada euro de cuota", () => {
    const l = s.byFirm.find((f) => f.firm === "Lucid");
    expect(l.fees).toBe(85.95);
    expect(l.paidOut).toBe(450);
    expect(l.payoutPerFee).toBe(5.24);
  });

  it("por mes y por division", () => {
    expect(s.byMonth.map((m) => m.month)).toEqual(["2026-11", "2026-12"]);
    expect(s.bySegment.find((x) => x.segment === "OPS").expenses).toBe(13.5);
  });

  it("libro: solo ingresos y gastos, con ; y coma decimal", () => {
    const csv = ledgerCsv(MOVES);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(1 + 4);
    expect(lines[1]).toContain("EV-FUT-LUC-25K-014-261116;Evaluación;Gasto");
    expect(lines[1]).toContain("45,50;USD;0,9;40,95");
    expect(csv).not.toContain("APO-");
  });
});

describe("coste medio por cuenta", () => {
  it("cuotas entre cuentas distintas, global y por firma", () => {
    const luc = { name: "Lucid" };
    const s = financeSummary([
      { code: "EV-1", type: "EV", segment: "FUT", currency: "USD", fxRate: 1, amount: 40, account: "a", propFirm: luc, date: "2026-11-16" },
      { code: "RST-1", type: "RST", segment: "FUT", currency: "USD", fxRate: 1, amount: 20, account: "a", propFirm: luc, date: "2026-11-17" },
      { code: "EV-2", type: "EV", segment: "FUT", currency: "USD", fxRate: 1, amount: 40, account: "b", propFirm: luc, date: "2026-11-16" },
      { code: "SW-1", type: "SW", segment: "OPS", currency: "EUR", fxRate: 1, amount: 15, date: "2026-11-16" },
    ]);
    expect(s.costPerAccount).toBe(50);
    expect(s.byFirm[0].costPerAccount).toBe(50);
  });
});

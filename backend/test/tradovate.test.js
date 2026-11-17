import { describe, it, expect } from "vitest";
import { parseTradovatePaste, parseMoney, tradeKeys } from "../src/lib/tradovate.js";
import { zonedTime } from "../src/lib/time.js";

const LONG = "MNQZ6\t3\t27610.25\t11/16/2026 15:58:15\t1min 48sec\t11/16/2026 16:00:03\t27509.50\t$(604.50)";
// Corto: se vendio a las 16:10 a 27500 y se recompro a las 16:12 a 27480.
const SHORT = "MNQZ6\t2\t27480.00\t11/16/2026 16:12:00\t2min\t11/16/2026 16:10:00\t27500.00\t$80.00";

describe("parseTradovatePaste", () => {
  it("lee un largo con horas de Madrid convertidas a UTC", () => {
    const { rows, errors } = parseTradovatePaste(LONG, 1);
    expect(errors).toEqual([]);
    expect(rows[0]).toMatchObject({
      direction: "long", qty: 3, entryPrice: 27610.25, exitPrice: 27509.5, grossPnl: -604.5, commission: 3,
    });
    expect(rows[0].entryAt.toISOString()).toBe("2026-11-16T14:58:15.000Z"); // CET = UTC+1
  });

  it("detecta un corto porque la venta va antes que la compra", () => {
    const [r] = parseTradovatePaste(SHORT, 1).rows;
    expect(r).toMatchObject({ direction: "short", entryPrice: 27500, exitPrice: 27480, grossPnl: 80 });
    expect(r.entryAt < r.exitAt).toBe(true);
  });

  it("ignora la cabecera y reporta filas rotas", () => {
    const header = "Symbol\tQty\tBuy Price\tBuy Time\tDuration\tSell Time\tSell Price\tP&L";
    const { rows, errors } = parseTradovatePaste(`${header}\n${LONG}\nbasura`, 0);
    expect(rows).toHaveLength(1);
    expect(errors).toHaveLength(1);
  });

  it("parseMoney entiende parentesis y miles", () => {
    expect(parseMoney("$(1,204.50)")).toBe(-1204.5);
    expect(parseMoney("$1,204.00")).toBe(1204);
  });
});

describe("tradeKeys", () => {
  it("el mismo trade en dos cuentas son dos claves, y dos parciales identicos tambien", () => {
    const { rows } = parseTradovatePaste(`${LONG}\n${LONG}`, 0);
    expect(new Set([...tradeKeys("A", rows), ...tradeKeys("B", rows)]).size).toBe(4);
  });
});

describe("zonedTime", () => {
  it("respeta el horario de verano", () => {
    expect(zonedTime(2026, 7, 1, 15, 0, 0).toISOString()).toBe("2026-07-01T13:00:00.000Z");
  });
});

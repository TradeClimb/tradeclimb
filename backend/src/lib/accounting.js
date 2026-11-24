/**
 * Contabilidad de gestion de TradeClimb.
 * Catalogo de tipos y segmentos: Drive, Finanzas/Codigos de referencia (decision 20).
 * Importes siempre en positivo; el tipo decide el signo.
 */

/** kind: gasto | ingreso | capital_in | capital_out | cambio */
export const TYPES = {
  EV: { kind: "gasto", label: "Evaluación", fee: true },
  RST: { kind: "gasto", label: "Reset", fee: true },
  ACT: { kind: "gasto", label: "Activación", fee: true },
  MEN: { kind: "gasto", label: "Cuota recurrente", fee: true },
  CM: { kind: "gasto", label: "Comisión" },
  SW: { kind: "gasto", label: "Software" },
  EDU: { kind: "gasto", label: "Formación" },
  PY: { kind: "ingreso", label: "Payout" },
  RF: { kind: "ingreso", label: "Devolución de cuota" },
  COM: { kind: "ingreso", label: "Comisión de Betting" },
  APO: { kind: "capital_in", label: "Aportación del Chairman" },
  RET: { kind: "capital_out", label: "Retirada del Chairman" },
  CAM: { kind: "cambio", label: "Cambio de moneda" },
};

export const SEGMENTS = {
  FUT: "Fondeo · Futures",
  CFD: "Fondeo · CFDs",
  CEX: "Capital externo",
  CAP: "Capital propio",
  BET: "Apuestas",
  TEC: "Technology",
  OPS: "Costes comunes",
};

/** Tesoreria especial: pagado por el Chairman con dinero personal (codigo historico "CEO", decision 25). Cuenta como aportacion. */
export const PAID_BY_CEO = "CEO";
/** Tope de aportacion del Chairman en la resurreccion (decision 6). */
export const CONTRIBUTION_CAP_EUR = 350;

const r2 = (v) => Math.round(v * 100) / 100;

/** Importe en EUR, o null si falta el cambio. fxRate = EUR por unidad de la moneda. */
export function toEur(amount, currency, fxRate) {
  if (currency === "EUR") return r2(amount);
  return fxRate ? r2(amount * fxRate) : null;
}

/** Efecto en el resultado (EUR): ingresos +, gastos −, capital y cambios 0. */
export function resultEur(m) {
  const k = TYPES[m.type]?.kind;
  const eur = toEur(m.amount, m.currency, m.fxRate);
  if (eur == null) return null;
  return k === "ingreso" ? eur : k === "gasto" ? -eur : 0;
}

/** Movimientos de caja por tesoreria y moneda: [{ treasury, currency, delta }]. */
export function cashLegs(m) {
  const k = TYPES[m.type]?.kind;
  const legs = [];
  if (k === "cambio") {
    if (m.treasury) legs.push({ treasury: m.treasury, currency: m.currency, delta: -m.amount });
    if (m.toTreasury) legs.push({ treasury: m.toTreasury, currency: m.toCurrency, delta: m.toAmount || 0 });
    return legs;
  }
  if (!m.treasury || m.treasury === PAID_BY_CEO) return legs;
  const sign = k === "ingreso" || k === "capital_in" ? 1 : -1;
  legs.push({ treasury: m.treasury, currency: m.currency, delta: sign * m.amount });
  return legs;
}

/** Aportacion neta del Chairman en EUR (APO − RET + gastos pagados con dinero personal). */
export function contributionEur(m) {
  const k = TYPES[m.type]?.kind;
  const eur = toEur(m.amount, m.currency, m.fxRate);
  if (eur == null) return 0;
  if (k === "capital_in") return eur;
  if (k === "capital_out") return -eur;
  if (k === "gasto" && m.treasury === PAID_BY_CEO) return eur;
  return 0;
}

const monthOf = (d) => new Date(d).toISOString().slice(0, 7);

/**
 * Todo lo que pinta Finanzas para un conjunto de movimientos.
 * `firmName(m)` devuelve el nombre de la firma del movimiento (o null).
 */
export function financeSummary(movements, firmName = (m) => m.firm?.name ?? null) {
  const cash = {};
  const byMonth = {};
  const bySegment = {};
  const byFirm = {};
  const feeAccounts = new Set();
  let feesTotal = 0;
  let income = 0;
  let expenses = 0;
  let contributed = 0;
  let missingFx = 0;

  for (const m of movements) {
    const t = TYPES[m.type];
    if (!t) continue;
    for (const l of cashLegs(m)) {
      const key = `${l.treasury} ${l.currency}`;
      cash[key] = r2((cash[key] ?? 0) + l.delta);
    }
    contributed += contributionEur(m);

    const res = resultEur(m);
    if (res == null) { missingFx++; continue; }
    if (t.kind !== "ingreso" && t.kind !== "gasto") continue;
    if (res > 0) income += res; else expenses -= res;
    if (t.fee) { feesTotal -= res; if (m.account) feeAccounts.add(String(m.account._id ?? m.account)); }

    const mo = (byMonth[monthOf(m.date)] ??= { income: 0, expenses: 0 });
    const sg = (bySegment[m.segment] ??= { income: 0, expenses: 0 });
    for (const b of [mo, sg]) res > 0 ? (b.income += res) : (b.expenses -= res);

    const name = firmName(m);
    if (name) {
      const f = (byFirm[name] ??= { fees: 0, paidOut: 0, income: 0, expenses: 0, accounts: new Set() });
      res > 0 ? (f.income += res) : (f.expenses -= res);
      if (t.fee) { f.fees -= res; if (m.account) f.accounts.add(String(m.account._id ?? m.account)); }
      if (m.type === "PY") f.paidOut += res;
    }
  }

  const close = (b) => ({ income: r2(b.income), expenses: r2(b.expenses), net: r2(b.income - b.expenses) });
  return {
    income: r2(income),
    expenses: r2(expenses),
    net: r2(income - expenses),
    missingFx,
    costPerAccount: feeAccounts.size ? r2(feesTotal / feeAccounts.size) : null,
    contribution: { eur: r2(contributed), cap: CONTRIBUTION_CAP_EUR, left: r2(CONTRIBUTION_CAP_EUR - contributed) },
    cash: Object.entries(cash).map(([k, balance]) => {
      const [treasury, currency] = k.split(" ");
      return { treasury, currency, balance };
    }),
    byMonth: Object.entries(byMonth).sort().map(([month, b]) => ({ month, ...close(b) })),
    bySegment: Object.entries(bySegment).map(([segment, b]) => ({ segment, label: SEGMENTS[segment] ?? segment, ...close(b) })),
    byFirm: Object.entries(byFirm).map(([firm, f]) => ({
      firm, ...close(f), fees: r2(f.fees), paidOut: r2(f.paidOut),
      costPerAccount: f.accounts.size ? r2(f.fees / f.accounts.size) : null,
      payoutPerFee: f.fees ? r2(f.paidOut / f.fees) : null,
    })),
  };
}

const csvCell = (v) => {
  const s = v == null ? "" : String(v);
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Libro de ingresos y gastos (CSV con ; para Excel en español). Capital y cambios fuera. */
export function ledgerCsv(movements, firmName = (m) => m.firm?.name ?? "") {
  const head = ["Fecha", "Código", "Tipo", "Ingreso/Gasto", "División", "Firma o proveedor", "Concepto", "Importe", "Moneda", "Cambio EUR", "Importe EUR"];
  const rows = movements
    .filter((m) => ["ingreso", "gasto"].includes(TYPES[m.type]?.kind))
    .sort((a, b) => new Date(a.date) - new Date(b.date) || a.code.localeCompare(b.code))
    .map((m) => [
      new Date(m.date).toISOString().slice(0, 10), m.code, TYPES[m.type].label,
      TYPES[m.type].kind === "ingreso" ? "Ingreso" : "Gasto", SEGMENTS[m.segment] ?? m.segment,
      firmName(m) ?? "", m.note ?? "", m.amount.toFixed(2).replace(".", ","), m.currency,
      m.currency === "EUR" ? "1" : m.fxRate ? String(m.fxRate).replace(".", ",") : "",
      (toEur(m.amount, m.currency, m.fxRate)?.toFixed(2) ?? "").replace(".", ","),
    ]);
  return "﻿" + [head, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

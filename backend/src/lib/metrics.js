import { TRADING_TZ, dayKey, hourIn, todayKey } from "./time.js";

/**
 * Calculos puros sobre trades ya cargados. Sin base de datos: se prueban con Vitest
 * y los usan las rutas. Un trade aqui es { account, entryAt, exitAt, netPnl, ... }.
 */

const sum = (xs) => xs.reduce((a, b) => a + b, 0);

/** { "2026-11-16": -607.5, ... } ordenado por dia (dia = fecha de entrada en la zona de trading). */
export function dailyNets(trades, tz = TRADING_TZ) {
  const out = {};
  for (const t of trades) {
    const d = dayKey(t.entryAt, tz);
    out[d] = (out[d] || 0) + (t.netPnl || 0);
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * Estado de una cuenta frente a sus reglas, con el vocabulario de modelo.json.
 *
 * Suelo segun dd_type:
 *  - static:            saldo inicial - DD maximo
 *  - trailing_eod:      maximo CIERRE de dia (dias ya cerrados, no hoy) - DD maximo
 *  - trailing_intraday: maximo saldo tras cada trade - DD maximo
 * floor_lock es un SALDO: el suelo sube hasta ahi y se queda.
 */
export function accountState({ initialBalance = 0, trades = [], rules = {}, tz = TRADING_TZ, now = new Date() }) {
  const val = (k) => (rules[k]?.value ?? null);
  const maxDd = val("max_drawdown");
  const ddType = rules.dd_type?.textValue ?? "static";
  const floorLock = val("floor_lock");
  const target = val("profit_target");
  const consistency = val("consistency");
  const dll = val("daily_loss_limit");
  const minWinDay = val("min_winning_day_amount") ?? 0;

  const today = todayKey(tz, now);
  const days = dailyNets(trades, tz);
  const netPnl = sum(Object.values(days));
  const balance = initialBalance + netPnl;
  const todayPnl = days[today] || 0;

  let peak = initialBalance;
  if (ddType === "trailing_eod") {
    let running = initialBalance;
    for (const [d, v] of Object.entries(days)) {
      if (d >= today) break;
      running += v;
      peak = Math.max(peak, running);
    }
  } else if (ddType === "trailing_intraday") {
    let running = initialBalance;
    for (const t of [...trades].sort((a, b) => new Date(a.exitAt || a.entryAt) - new Date(b.exitAt || b.entryAt))) {
      running += t.netPnl || 0;
      peak = Math.max(peak, running);
    }
  }

  let floor = null;
  let locked = false;
  if (maxDd != null) {
    floor = ddType === "static" ? initialBalance - maxDd : peak - maxDd;
    if (floorLock != null && ddType !== "static" && floor >= floorLock) {
      floor = floorLock;
      locked = true;
    }
  }
  const cushion = floor != null ? balance - floor : null;

  const values = Object.values(days);
  const bestDay = values.length ? Math.max(0, ...values) : 0;
  // Con regla de consistencia, el mejor dia no puede pasar de esa fraccion del beneficio:
  // si se pasa, el objetivo efectivo sube.
  const effectiveTarget =
    target != null ? Math.max(target, consistency ? bestDay / consistency : 0) : null;

  return {
    balance,
    netPnl,
    todayPnl,
    ddType,
    peak,
    floor,
    locked,
    cushion,
    ddUsed: maxDd && cushion != null ? Math.min(1, Math.max(0, 1 - cushion / maxDd)) : null,
    dll,
    dllRemaining: dll != null ? Math.max(0, dll + Math.min(0, todayPnl)) : null,
    dllHit: dll != null && todayPnl <= -dll,
    target,
    effectiveTarget,
    toTarget: effectiveTarget != null ? Math.max(0, effectiveTarget - netPnl) : null,
    bestDay,
    maxDayAllowed: consistency && effectiveTarget != null ? consistency * effectiveTarget : null,
    daysTraded: values.length,
    winningDays: values.filter((v) => v > 0 && v >= minWinDay).length,
    days,
  };
}

/** Intervalo de Wilson al 95%: mas honesto que el normal con muestras pequenas. */
export function wilson(k, n, z = 1.96) {
  if (!n) return null;
  const p = k / n;
  const d = 1 + (z * z) / n;
  const centre = (p + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/**
 * Ventaja medida en $: p (acierto) y b (ganancia media / perdida media).
 * Las salidas parciales de una misma entrada (misma cuenta y hora de entrada)
 * cuentan como UNA decision.
 */
export function edge(trades) {
  const groups = new Map();
  for (const t of trades) {
    const k = `${t.account}|${new Date(t.entryAt).toISOString()}`;
    groups.set(k, (groups.get(k) || 0) + (t.netPnl || 0));
  }
  const nets = [...groups.values()];
  const n = nets.length;
  const wins = nets.filter((v) => v > 0);
  const losses = nets.filter((v) => v <= 0);
  const avgWin = wins.length ? sum(wins) / wins.length : null;
  const avgLoss = losses.length ? -sum(losses) / losses.length : null;
  const p = n ? wins.length / n : null;
  const b = avgWin != null && avgLoss ? avgWin / avgLoss : null;
  const ic95 = wilson(wins.length, n);
  return {
    entries: n,
    trades: trades.length,
    p,
    b,
    avgWin,
    avgLoss,
    breakEvenP: b ? 1 / (1 + b) : null,
    expectancyR: p != null && b != null ? p * b - (1 - p) : null,
    // Con el extremo bajo del intervalo: lo que se puede afirmar con prudencia.
    expectancyRLow: ic95 && b != null ? ic95[0] * b - (1 - ic95[0]) : null,
    ic95,
    sampleOk: n >= 30,
  };
}

export function byHour(trades, tz = TRADING_TZ) {
  const out = {};
  for (const t of trades) {
    const h = hourIn(t.entryAt, tz);
    out[h] ??= { hour: h, pnl: 0, trades: 0, wins: 0 };
    out[h].pnl += t.netPnl || 0;
    out[h].trades += 1;
    if ((t.netPnl || 0) > 0) out[h].wins += 1;
  }
  return Object.values(out).sort((a, b) => a.hour - b.hour);
}

export function byDayAndAccount(trades, tz = TRADING_TZ) {
  const out = {};
  for (const t of trades) {
    const day = dayKey(t.entryAt, tz);
    const k = `${day}|${t.account}`;
    out[k] ??= { day, account: String(t.account), pnl: 0, trades: 0, wins: 0, worst: null, commission: 0 };
    const r = out[k];
    r.pnl += t.netPnl || 0;
    r.trades += 1;
    r.commission += t.commission || 0;
    if ((t.netPnl || 0) > 0) r.wins += 1;
    r.worst = r.worst == null ? t.netPnl || 0 : Math.min(r.worst, t.netPnl || 0);
  }
  return Object.values(out).sort((a, b) => a.day.localeCompare(b.day));
}

export function summary(trades) {
  const nets = trades.map((t) => t.netPnl || 0);
  const wins = nets.filter((v) => v > 0);
  const losses = nets.filter((v) => v < 0);
  const gw = sum(wins);
  const gl = -sum(losses);
  let cum = 0;
  let peak = 0;
  let maxDd = 0;
  for (const t of [...trades].sort((a, b) => new Date(a.exitAt || a.entryAt) - new Date(b.exitAt || b.entryAt))) {
    cum += t.netPnl || 0;
    peak = Math.max(peak, cum);
    maxDd = Math.min(maxDd, cum - peak);
  }
  return {
    trades: trades.length,
    net: sum(nets),
    commission: sum(trades.map((t) => t.commission || 0)),
    contracts: sum(trades.map((t) => t.qty || 0)),
    winRate: trades.length ? wins.length / trades.length : null,
    profitFactor: gl ? gw / gl : wins.length ? Infinity : null,
    expectancy: trades.length ? sum(nets) / trades.length : null,
    best: nets.length ? Math.max(...nets) : null,
    worst: nets.length ? Math.min(...nets) : null,
    maxDrawdown: maxDd,
  };
}

/** Entradas: los parciales de una misma entrada (cuenta + hora de entrada) se juntan. */
export function entriesOf(trades) {
  const m = new Map();
  for (const t of trades) {
    const k = `${t.account}|${new Date(t.entryAt).toISOString()}`;
    const e = m.get(k) ?? { account: String(t.account), entryAt: new Date(t.entryAt), exitAt: null, net: 0, qty: 0, direction: t.direction, symbol: t.symbol };
    e.net += t.netPnl || 0;
    e.qty += t.qty || 0;
    const x = new Date(t.exitAt || t.entryAt);
    if (!e.exitAt || x > e.exitAt) e.exitAt = x;
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => a.entryAt - b.entryAt);
}

/**
 * Disciplina: lo que de verdad hay que corregir.
 * - solapadas: entradas abiertas con otra posicion viva en la misma cuenta
 * - reentradas: entradas a menos de `revengeSec` del cierre de una perdida (misma cuenta)
 * - por dia: entradas por cuenta y dia (media y maximo)
 * - duracion media de ganadoras frente a perdedoras
 */
export function discipline(trades, { revengeSec = 120, tz = TRADING_TZ } = {}) {
  const entries = entriesOf(trades);
  const lastExit = {};
  const lastLoss = {};
  let overlaps = 0, revenge = 0;
  const perDay = {};
  const dur = { win: [], loss: [] };
  for (const e of entries) {
    if (lastExit[e.account] && e.entryAt < lastExit[e.account]) overlaps++;
    if (lastLoss[e.account] && e.entryAt >= lastLoss[e.account] && (e.entryAt - lastLoss[e.account]) / 1000 < revengeSec) revenge++;
    if (!lastExit[e.account] || e.exitAt > lastExit[e.account]) lastExit[e.account] = e.exitAt;
    if (e.net < 0) lastLoss[e.account] = e.exitAt;
    const k = `${e.account}|${dayKey(e.entryAt, tz)}`;
    perDay[k] = (perDay[k] || 0) + 1;
    (e.net > 0 ? dur.win : dur.loss).push((e.exitAt - e.entryAt) / 1000);
  }
  const days = Object.values(perDay);
  const avg = (xs) => (xs.length ? sum(xs) / xs.length : null);
  return {
    entries: entries.length,
    overlaps,
    revenge,
    perDayAvg: avg(days),
    perDayMax: days.length ? Math.max(...days) : null,
    durWin: avg(dur.win),
    durLoss: avg(dur.loss),
  };
}

/**
 * La parte del post-mortem que sale de los datos: resultado por tamaño de entrada,
 * entradas por encima del riesgo fijado, solapadas y días que tocaron el DLL.
 */
export function postMortemStats(trades, { riskMicros = 1, dll = null, tz = TRADING_TZ } = {}) {
  const entries = entriesOf(trades);
  const sizes = { 1: { size: "1", n: 0, net: 0, wins: 0 }, 2: { size: "2", n: 0, net: 0, wins: 0 }, 3: { size: "3+", n: 0, net: 0, wins: 0 } };
  const over = { n: 0, net: 0 }, overlap = { n: 0, net: 0 };
  let lastExit = null;
  for (const e of entries) {
    const s = sizes[Math.min(e.qty, 3)];
    s.n++; s.net += e.net; if (e.net > 0) s.wins++;
    if (e.qty > riskMicros) { over.n++; over.net += e.net; }
    if (lastExit && e.entryAt < lastExit) { overlap.n++; overlap.net += e.net; }
    if (!lastExit || e.exitAt > lastExit) lastExit = e.exitAt;
  }
  const days = Object.values(dailyNets(trades, tz));
  return {
    entries: entries.length,
    net: sum(entries.map((e) => e.net)),
    bySize: Object.values(sizes).filter((s) => s.n),
    overRule: over,
    overlaps: overlap,
    dllDays: dll ? days.filter((net) => net <= -dll).length : null,
    days: days.length,
  };
}

/**
 * Que habria pasado cumpliendo las reglas, acumulandolas: 1 micro, sin promediar,
 * DLL propio y tope por trade. Mismas entradas y salidas: es una estimacion optimista.
 */
export function withRules(trades, { riskMicros = 1, dailyLoss = null, perTradeLoss = null, initialBalance = 0, rules = {}, tz = TRADING_TZ } = {}) {
  const entries = entriesOf(trades);
  const run = ({ size = false, noAvg = false, dll = false, cap = false }) => {
    const out = [];
    let lastExit = null, day = null, dayNet = 0, stopped = false;
    for (const e of entries) {
      const d = dayKey(e.entryAt, tz);
      if (d !== day) { day = d; dayNet = 0; stopped = false; }
      if (stopped || (noAvg && lastExit && e.entryAt < lastExit)) continue;
      let net = size && e.qty > riskMicros ? (e.net / e.qty) * riskMicros : e.net;
      if (cap && perTradeLoss != null) net = Math.max(net, -perTradeLoss);
      out.push({ entryAt: e.entryAt, exitAt: e.exitAt, netPnl: net });
      dayNet += net;
      if (!lastExit || e.exitAt > lastExit) lastExit = e.exitAt;
      if (dll && dailyLoss != null && dayNet <= -dailyLoss) stopped = true;
    }
    const p = accountPath({ initialBalance, trades: out, rules, tz });
    return { net: p.net, survives: !p.touchedFloor, maxProgress: p.maxProgress };
  };
  return [
    { key: "real", label: "Real", ...run({}) },
    { key: "size", label: `${riskMicros} micro`, ...run({ size: true }) },
    { key: "noAvg", label: "+ sin promediar", ...run({ size: true, noAvg: true }) },
    ...(dailyLoss != null ? [{ key: "dll", label: `+ DLL propio $${dailyLoss}`, ...run({ size: true, noAvg: true, dll: true }) }] : []),
    ...(perTradeLoss != null ? [{ key: "cap", label: `+ tope $${perTradeLoss} por trade`, ...run({ size: true, noAvg: true, dll: true, cap: true }) }] : []),
  ];
}

/** Resultado por una clave de la entrada (lado, activo…): entradas, acierto y neto. */
export function byKey(trades, keyOf) {
  const out = {};
  for (const e of entriesOf(trades)) {
    const k = keyOf(e);
    const r = (out[k] ??= { key: k, entries: 0, wins: 0, net: 0 });
    r.entries++;
    r.net += e.net;
    if (e.net > 0) r.wins++;
  }
  return Object.values(out).sort((a, b) => b.net - a.net);
}

/** "MNQZ6" -> "MNQ" */
export const rootOf = (s) => (/^([A-Z0-9]*?[A-Z])[FGHJKMNQUVXZ]\d{1,2}$/.exec(s || "") || [])[1] || s;

/**
 * Ratios de rendimiento sobre dias de trading (retorno diario = neto del dia / capital).
 * Sin tasa libre de riesgo y anualizados con 252 dias. Con pocos dias son orientativos.
 * capital: suma de saldos iniciales; fees: cuotas pagadas por esas cuentas.
 */
export function ratios({ trades = [], capital = 0, fees = 0, tz = TRADING_TZ }) {
  const days = Object.values(dailyNets(trades, tz));
  const n = days.length;
  const net = sum(days);
  const r = capital ? days.map((v) => v / capital) : [];
  const mean = r.length ? sum(r) / r.length : null;
  const sd = r.length > 1 ? Math.sqrt(sum(r.map((x) => (x - mean) ** 2)) / (r.length - 1)) : null;
  const down = r.length ? Math.sqrt(sum(r.map((x) => Math.min(0, x) ** 2)) / r.length) : null;

  // Drawdown maximo sobre la curva de cierres diarios
  let cum = 0, peak = 0, maxDd = 0;
  for (const v of days) { cum += v; peak = Math.max(peak, cum); maxDd = Math.min(maxDd, cum - peak); }

  // Racha maxima de perdidas, por entrada (parciales juntos)
  const entries = new Map();
  for (const t of [...trades].sort((a, b) => new Date(a.entryAt) - new Date(b.entryAt))) {
    const k = `${t.account}|${new Date(t.entryAt).toISOString()}`;
    entries.set(k, (entries.get(k) || 0) + (t.netPnl || 0));
  }
  let streak = 0, maxLossStreak = 0;
  for (const v of entries.values()) { streak = v < 0 ? streak + 1 : 0; maxLossStreak = Math.max(maxLossStreak, streak); }

  const winDays = days.filter((v) => v > 0).length;
  return {
    days: n,
    net,
    roiCapital: capital ? net / capital : null,
    roiFees: fees ? net / fees : null,
    sharpe: sd ? (mean / sd) * Math.sqrt(252) : null,
    sortino: down ? (mean / down) * Math.sqrt(252) : null,
    maxDrawdown: maxDd,
    maxDrawdownPct: capital ? maxDd / capital : null,
    recoveryFactor: maxDd ? net / -maxDd : null,
    winningDays: n ? winDays / n : null,
    bestDay: n ? Math.max(...days) : null,
    worstDay: n ? Math.min(...days) : null,
    maxLossStreak,
  };
}

/**
 * Recorrido de una cuenta, trade a trade: hasta donde llego hacia el objetivo y
 * lo cerca que estuvo del suelo. El suelo se calcula como en accountState
 * (trailing por cierre de dia, con bloqueo), dia a dia.
 */
export function accountPath({ initialBalance = 0, trades = [], rules = {}, tz = TRADING_TZ }) {
  const val = (k) => rules[k]?.value ?? null;
  const maxDd = val("max_drawdown");
  const ddType = rules.dd_type?.textValue ?? "static";
  const lock = val("floor_lock");
  const target = val("profit_target");
  const floorFrom = (peak) => {
    if (maxDd == null) return null;
    const f = ddType === "static" ? initialBalance - maxDd : peak - maxDd;
    return lock != null && ddType !== "static" && f >= lock ? lock : f;
  };

  const sorted = [...trades].sort((a, b) => new Date(a.exitAt || a.entryAt) - new Date(b.exitAt || b.entryAt));
  let bal = initialBalance, peakClose = initialBalance, peakIntra = initialBalance, maxNet = 0, minCushion = null, day = null;
  for (const t of sorted) {
    const d = dayKey(t.entryAt, tz);
    if (day && d !== day) peakClose = Math.max(peakClose, bal); // cierre del dia anterior
    day = d;
    bal += t.netPnl || 0;
    peakIntra = Math.max(peakIntra, bal);
    maxNet = Math.max(maxNet, bal - initialBalance);
    const floor = floorFrom(ddType === "trailing_intraday" ? peakIntra : peakClose);
    if (floor != null) minCushion = minCushion == null ? bal - floor : Math.min(minCushion, bal - floor);
  }
  return {
    net: bal - initialBalance,
    maxProgress: target ? Math.min(1, maxNet / target) : null,
    minCushion,
    touchedFloor: minCushion != null && minCushion <= 0,
  };
}

/** Resumen de la cartera de cuentas. accounts: [{ status }] */
export function accountsSummary(accounts) {
  const closed = accounts.filter((a) => a.status !== "active");
  const passed = closed.filter((a) => a.status === "passed");
  const burned = closed.filter((a) => a.status === "burned");
  return {
    played: accounts.length,
    open: accounts.length - closed.length,
    closed: closed.length,
    passRate: closed.length ? passed.length / closed.length : null,
    burnRate: closed.length ? burned.length / closed.length : null,
  };
}

/** Lunes (AAAA-MM-DD) de la semana de un dia AAAA-MM-DD. */
export function weekOf(day) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/**
 * Incumplimientos de tamaño (decisiones 24 y 27): entradas de mas de `riskMicros`.
 * Las solapadas (otra entrada viva) se marcan, pero no cuentan: la regla es por trade.
 * `week`: las de la semana de `now` posteriores a `since` (la ultima revision del CRO).
 * `stopped`: alguna semana posterior a `since` llego a `stopAfter`. La parada dura hasta la
 * siguiente revision del CRO (decision 27), no hasta el lunes.
 */
export function sizeBreaches(trades, { riskMicros = 1, since = null, stopAfter = Infinity, now = new Date(), tz = TRADING_TZ } = {}) {
  const list = [];
  let lastExit = null;
  for (const e of entriesOf(trades)) {
    const overlap = lastExit && e.entryAt < lastExit;
    if (e.qty > riskMicros) list.push({ at: e.entryAt, qty: e.qty, overlap: !!overlap, net: e.net });
    if (!lastExit || e.exitAt > lastExit) lastExit = e.exitAt;
  }
  const after = list.filter((b) => !since || b.at > new Date(since));
  const byWeek = {};
  let stoppedAt = null;
  for (const b of after) {
    const w = weekOf(dayKey(b.at, tz));
    byWeek[w] = (byWeek[w] ?? 0) + 1;
    if (!stoppedAt && byWeek[w] >= stopAfter) stoppedAt = b.at;
  }
  const week = byWeek[weekOf(dayKey(now, tz))] ?? 0;
  // Decision 38: cada dia operado con la cuenta parada aplaza una semana la revision.
  const stoppedDays = stoppedAt
    ? new Set(entriesOf(trades).filter((e) => e.entryAt > stoppedAt && dayKey(e.entryAt, tz) !== dayKey(stoppedAt, tz)).map((e) => dayKey(e.entryAt, tz))).size
    : 0;
  return { week, stopped: !!stoppedAt, stoppedAt, stoppedDays, list };
}

/**
 * Limites propios de la decision 35 (desde `since`):
 * - "solapada": entrada abierta con otra viva;
 * - "devolucion": entrada despues de que el neto del dia cayera al `giveBack` (50 %) de su maximo positivo.
 * Devuelve la lista, las de la semana de `now` y si hoy el dia ya esta cerrado por devolucion.
 */
export function ruleBreaches(trades, { since = null, giveBack = 0.5, now = new Date(), tz = TRADING_TZ } = {}) {
  const list = [];
  let lastExit = null;
  const day = {}; // por dia: { net, max, closedAt }
  for (const e of entriesOf(trades)) {
    const d = dayKey(e.entryAt, tz);
    const s = (day[d] ??= { net: 0, max: 0, closedAt: null });
    const counts = !since || e.entryAt >= new Date(since);
    if (counts && lastExit && e.entryAt < lastExit) list.push({ at: e.entryAt, rule: "solapada", net: e.net });
    if (counts && s.closedAt && e.entryAt >= s.closedAt) list.push({ at: e.entryAt, rule: "devolucion", net: e.net });
    if (!lastExit || e.exitAt > lastExit) lastExit = e.exitAt;
    s.net += e.net;
    s.max = Math.max(s.max, s.net);
    if (!s.closedAt && s.max > 0 && s.net <= s.max * giveBack) s.closedAt = e.exitAt;
  }
  const today = day[dayKey(now, tz)];
  const week = weekOf(dayKey(now, tz));
  return {
    list,
    week: list.filter((b) => weekOf(dayKey(b.at, tz)) === week).length,
    dayClosedToday: !!(today?.closedAt && (!since || today.closedAt >= new Date(since))),
  };
}

/** Tramo vigente de una cuenta (el ultimo numero de plataforma) y sus trades. Sin tramos, toda la cuenta. */
export function currentLeg(account, trades) {
  const leg = account.numbers?.at(-1);
  if (!leg?.from) return { initialBalance: account.initialBalance, trades, leg: null };
  const from = new Date(leg.from);
  return { initialBalance: leg.startBalance ?? account.initialBalance, trades: trades.filter((t) => new Date(t.entryAt) >= from), leg };
}

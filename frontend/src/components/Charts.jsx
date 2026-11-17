import {
  Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { dayLabel, money, money0, shortAcct } from "../lib/format.js";

const axis = { stroke: "var(--muted)", fontSize: 11, tickLine: false, axisLine: false };
const grid = <CartesianGrid stroke="var(--line)" strokeDasharray="2 4" vertical={false} />;

function TipBox({ active, payload, label, render }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="num whitespace-pre-line rounded-md bg-fg px-2.5 py-1.5 text-xs text-bg shadow">{render(payload, label)}</div>
  );
}

/** P&L acumulado por cuenta, trade a trade (eje X = numero de trade). */
export function EquityChart({ trades, accounts, colors }) {
  const seq = [...trades].sort((a, b) => new Date(a.exitAt || a.entryAt) - new Date(b.exitAt || b.entryAt));
  const cum = {};
  const rows = [{ i: 0, ...Object.fromEntries(accounts.map((a) => [a, 0])) }];
  seq.forEach((t, i) => {
    const k = String(t.account);
    cum[k] = (cum[k] || 0) + (t.netPnl || 0);
    rows.push({ i: i + 1, ...Object.fromEntries(accounts.map((a) => [a, cum[a] ?? 0])), t });
  });
  const ends = accounts.map((a) => `${a.label || a}`);
  return (
    <div role="img" aria-label={`Curva de P&L acumulado. ${ends.length} cuentas. El detalle está en Trades.`} className="h-60">
      <ResponsiveContainer>
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          {grid}
          <XAxis dataKey="i" {...axis} />
          <YAxis {...axis} tickFormatter={money0} width={64} />
          <ReferenceLine y={0} stroke="var(--line)" strokeWidth={1.5} />
          <Tooltip
            content={
              <TipBox
                render={(p) => {
                  const t = p[0].payload.t;
                  return t ? `${shortAcct(t.accountNumber)} · trade ${money(t.netPnl)}\nAcumulado ${money(p.find((x) => x.dataKey === String(t.account))?.value)}` : "Inicio";
                }}
              />
            }
          />
          {accounts.map((a, k) => (
            <Line key={a} type="linear" dataKey={a} stroke={colors[k]} strokeWidth={2} dot={false} isAnimationActive={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** P&L por dia y cuenta, con la linea del DLL. */
export function DailyChart({ rows, accounts, colors, names, dll }) {
  const days = [...new Set(rows.map((r) => r.day))].sort().slice(-20);
  const data = days.map((d) => ({
    day: d,
    ...Object.fromEntries(accounts.map((a) => [a, rows.find((r) => r.day === d && r.account === a)?.pnl ?? null])),
  }));
  return (
    <div className="h-60">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
          {grid}
          <XAxis dataKey="day" tickFormatter={dayLabel} {...axis} />
          <YAxis {...axis} tickFormatter={money0} width={64} />
          <ReferenceLine y={0} stroke="var(--line)" strokeWidth={1.5} />
          {dll && <ReferenceLine y={-dll} stroke="var(--neg)" strokeDasharray="6 4" strokeWidth={1.5} />}
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            content={<TipBox render={(p, d) => [dayLabel(d), ...p.filter((x) => x.value != null).map((x) => `${names[x.dataKey]} ${money(x.value)}`)].join("\n")} />}
          />
          {accounts.map((a, k) => (
            <Bar key={a} dataKey={a} fill={colors[k]} radius={2} maxBarSize={28} isAnimationActive={false} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** P&L por hora de entrada (hora de Madrid). */
export function HourChart({ rows }) {
  const data = rows.map((r) => ({ ...r, label: `${String(r.hour).padStart(2, "0")}h` }));
  return (
    <div className="h-60">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
          {grid}
          <XAxis dataKey="label" {...axis} />
          <YAxis {...axis} tickFormatter={money0} width={64} />
          <ReferenceLine y={0} stroke="var(--line)" strokeWidth={1.5} />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            content={<TipBox render={(p) => { const r = p[0].payload; return `${r.label}\n${r.trades} trades · ${Math.round((r.wins / r.trades) * 100)}% ganadores\n${money(r.pnl)}`; }} />}
          />
          <Bar dataKey="pnl" radius={2} maxBarSize={56} isAnimationActive={false}>
            {data.map((r) => <Cell key={r.hour} fill={r.pnl >= 0 ? "var(--pos)" : "var(--neg)"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Piezas pequenas reutilizadas por todas las pantallas. */

export function Panel({ title, note, actions, children, className = "" }) {
  return (
    <section className={`card flex min-w-0 flex-col gap-3 p-4 ${className}`}>
      {(title || note || actions) && (
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          {title && <h2 className="text-[15px] font-semibold">{title}</h2>}
          {note && <span className="text-xs text-muted">{note}</span>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Kpi({ label, value, detail, toneClass = "" }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-surface px-4 py-3.5">
      <span className="label">{label}</span>
      <span className={`num whitespace-nowrap text-[21px] font-semibold ${toneClass}`}>{value}</span>
      {detail && <span className="text-xs text-muted">{detail}</span>}
    </div>
  );
}

export function KpiGrid({ children }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-px overflow-hidden rounded-[10px] border border-line bg-line">
      {children}
    </div>
  );
}

export function Meter({ value, color = "var(--pos)", label, height = 8 }) {
  const w = Math.round(Math.max(0, Math.min(1, value || 0)) * 100);
  return (
    <div className="overflow-hidden rounded bg-surface-2" style={{ height }} role="img" aria-label={label}>
      <i className="block h-full rounded" style={{ width: `${w}%`, background: color }} />
    </div>
  );
}

export function Empty({ children }) {
  return <div className="py-6 text-center text-[13px] text-muted">{children}</div>;
}

export function Status({ error, loading, children }) {
  if (error) return <div role="status" className="rounded-lg bg-neg-bg px-3 py-2.5 text-[13px] text-neg">No se pudo cargar: {error}</div>;
  if (loading) return <div role="status" className="py-6 text-center text-[13px] text-muted">Cargando…</div>;
  return children;
}

export function Dot({ color }) {
  return <span className="inline-block h-2.5 w-2.5 flex-none rounded-full" style={{ background: color }} aria-hidden="true" />;
}

/** Selector segmentado accesible (aria-pressed). */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-0.5 rounded-lg border border-line bg-surface-2 p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-[30px] rounded-md border-0 px-2.5 text-[13px] ${
            value === v ? "bg-surface font-semibold text-fg shadow-sm" : "bg-transparent text-muted"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

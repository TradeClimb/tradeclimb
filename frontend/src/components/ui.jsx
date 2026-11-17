/** Piezas pequenas reutilizadas por todas las pantallas. */

export function PageHead({ title, children, aside }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex max-w-[640px] flex-col gap-2">
        <h1>{title}</h1>
        {children && <p className="text-[14px] text-muted">{children}</p>}
      </div>
      {aside}
    </header>
  );
}

/** Seccion separada por espacio y una linea fina (no una caja). */
export function Section({ title, hint, aside, children, className = "" }) {
  return (
    <section className={`section ${className}`}>
      {(title || hint || aside) && (
        <div className="section-head">
          <div className="flex flex-col gap-1">
            {title && <h2>{title}</h2>}
            {hint && <span className="hint">{hint}</span>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Cifra con su etiqueta debajo. `big` para la cifra principal de una pantalla. */
export function Figure({ label, value, note, toneClass = "", big = false }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className={`${big ? "text-[40px] leading-none" : "text-[22px] leading-tight"} font-semibold ${toneClass}`}>{value}</span>
      <span className="text-[13px] text-muted">{label}</span>
      {note && <span className="text-[12px] text-faint">{note}</span>}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="py-6 text-[14px] text-muted">{children}</p>;
}

export function Status({ error, loading, children }) {
  if (error) return <p role="status" className="rounded-md bg-[var(--neg-soft)] px-4 py-3 text-[14px] text-neg">No se pudo cargar: {error}</p>;
  if (loading) return <p role="status" className="py-10 text-[14px] text-muted">Cargando…</p>;
  return children;
}

export function Swatch({ color }) {
  return <span className="inline-block h-2 w-2 flex-none rounded-full" style={{ background: color }} aria-hidden="true" />;
}

/** Selector segmentado accesible (aria-pressed). */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-[32px] rounded-md border px-3 text-[13px] ${
            value === v ? "border-gold bg-[var(--gold-soft)] font-medium text-fg" : "border-line-strong bg-transparent text-muted hover:text-fg"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

/** Mensaje de estado anunciado a lectores de pantalla. */
export function Live({ text, fallback = "" }) {
  return <span role="status" aria-live="polite" className="text-[13px] text-muted">{text || fallback}</span>;
}

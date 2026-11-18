/**
 * La montaña de TradeClimb redibujada en SVG desde los logos de marca, para que tome
 * el color del tema (oro por defecto, o el de una division).
 */
export function Mark({ size = 28, color = "var(--gold)", title }) {
  return (
    <svg
      width={size}
      height={size * 0.8}
      viewBox="-4 -6 108 86"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
      stroke={color}
      strokeWidth="7"
      strokeLinejoin="miter"
    >
      {/* Ladera derecha cortada donde la cruza la linea, como en el logo */}
      <path d="M74 36 L50 0 L0 75 L100 75 L82 48" />
      <path d="M24 75 L53 33 L65.5 52 L86 26" />
      <path d="M75.5 23.5 L91 21.5 L89 37 Z" fill={color} strokeWidth="2" />
    </svg>
  );
}

/** Como en los logos: montaña y division en el color de la division, TradeClimb en oro. */
export function Wordmark({ division = null, divisionColor = "var(--gold)", size = 30 }) {
  return (
    <span className="flex items-center gap-3">
      <Mark size={size} color={divisionColor} />
      <span className="flex flex-col leading-none">
        <span className="wordmark text-[15px] text-gold">TradeClimb</span>
        {division && (
          <span className="wordmark mt-1 text-[9.5px]" style={{ color: divisionColor, letterSpacing: "0.3em" }}>
            {division}
          </span>
        )}
      </span>
    </span>
  );
}

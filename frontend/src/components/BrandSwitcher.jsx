import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, ChevronsUpDown } from "lucide-react";
import { Wordmark } from "./Logo.jsx";

/** El logo es el selector: cada departamento con su marca. */
export default function BrandSwitcher({ departments, current }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const close = (e) => (e.key === "Escape" || !root.current?.contains(e.target)) && setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Departamento: ${current.name}`}
        onClick={() => setOpen(!open)}
        className="-mx-2 flex items-center gap-2 rounded-md border-0 bg-transparent px-2 py-1 transition-colors duration-150 hover:bg-[var(--surface-2)]"
      >
        <Wordmark division={current.brand} divisionColor={current.color} />
        <ChevronsUpDown size={14} className="text-faint" aria-hidden="true" />
      </button>

      {open && (
        <ul className="absolute left-0 top-full z-20 m-0 mt-2 flex w-64 list-none flex-col gap-1 rounded-lg border border-line bg-[var(--surface)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
          {departments.map((d) => {
            const active = d === current;
            return (
              <li key={d.name}>
                <button
                  type="button"
                  aria-current={active || undefined}
                  onClick={() => { setOpen(false); if (!active) navigate(d.nav[0][0]); }}
                  className={`flex w-full items-center border-0 justify-between gap-3 rounded-md px-3 py-2 text-left transition-colors duration-150 hover:bg-[var(--surface-2)] ${active ? "bg-[var(--surface-2)]" : "bg-transparent"}`}
                >
                  <span className="flex flex-col gap-2">
                    <Wordmark division={d.brand} divisionColor={d.color} size={24} />
                    <span className="text-[12px] text-muted">{d.name}</span>
                  </span>
                  {active && <Check size={16} className="text-gold" aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

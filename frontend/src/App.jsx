import { useEffect, useState } from "react";
import { NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Moon, Sun } from "lucide-react";
import { Wordmark } from "./components/Logo.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Trades from "./pages/Trades.jsx";
import Accounts from "./pages/Accounts.jsx";
import Finance from "./pages/Finance.jsx";
import Stats from "./pages/Stats.jsx";

/**
 * Departamentos. `brand` es la marca que se muestra bajo TradeClimb (solo las mesas la tienen);
 * los departamentos de empresa van con la marca TradeClimb a secas.
 */
const DEPARTMENTS = [
  {
    name: "Mesa · Futures",
    brand: "Futures",
    color: "var(--futures)",
    nav: [["/", "Hoy"], ["/trades", "Trades"], ["/estadisticas", "Ventaja"], ["/cuentas", "Cuentas"]],
  },
  { name: "Finanzas", nav: [["/finanzas", "Finanzas"]] },
];
const deptOf = (path) =>
  DEPARTMENTS.find((d) => d.nav.some(([to]) => to !== "/" && path.startsWith(to))) ?? DEPARTMENTS[0];

function useTheme() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("tc_theme") || "dark"; } catch { return "dark"; }
  });
  useEffect(() => {
    try { localStorage.setItem("tc_theme", theme); } catch { /* sin storage */ }
    // Suelta, el fondo de la pagina sigue al tema (se ve al hacer scroll elastico).
    // Embebida no se toca: el body es de la app anfitriona.
    if (document.body.hasAttribute("data-tc-standalone")) {
      document.body.style.background = theme === "dark" ? "#0d0c0a" : "#f6f3ec";
    }
  }, [theme]);
  return [theme, () => setTheme(theme === "dark" ? "light" : "dark")];
}

export default function App() {
  const [theme, toggle] = useTheme();
  const dept = deptOf(useLocation().pathname);
  const navigate = useNavigate();
  return (
    <div className="tc-root" data-theme={theme}>
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-10 gap-y-3 px-4 py-4 sm:px-6">
          <Wordmark division={dept.brand ?? null} divisionColor={dept.color} />
          <select
            aria-label="Departamento"
            className="input !w-auto min-h-[36px] text-[14px]"
            value={dept.name}
            onChange={(e) => navigate(DEPARTMENTS.find((d) => d.name === e.target.value).nav[0][0])}
          >
            {DEPARTMENTS.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
          </select>
          {dept.nav.length > 1 && <nav aria-label="Secciones" className="order-3 -mx-1 w-full overflow-x-auto overflow-y-hidden sm:order-none sm:w-auto sm:overflow-visible">
            <ul className="m-0 flex list-none items-center gap-1 p-0">
              {dept.nav.map(([to, label]) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === "/"}
                    className={({ isActive }) =>
                      `relative flex min-h-[36px] items-center whitespace-nowrap px-3 text-[14px] no-underline ${
                        isActive
                          ? "font-medium text-fg after:absolute after:inset-x-3 after:bottom-0 sm:after:-bottom-[16px] after:h-[2px] after:bg-[var(--gold)] after:content-['']"
                          : "text-muted hover:text-fg"
                      }`
                    }
                  >
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>}
          <button
            type="button"
            onClick={toggle}
            className="btn-quiet ml-auto"
            aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
          >
            {theme === "dark" ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
        </div>
      </header>
      <main className="mx-auto flex max-w-[1180px] flex-col gap-8 px-4 pb-16 pt-8 sm:px-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/trades" element={<Trades />} />
          <Route path="/estadisticas" element={<Stats />} />
          <Route path="/cuentas" element={<Accounts />} />
          <Route path="/finanzas" element={<Finance />} />
          <Route path="*" element={<p className="text-muted">Esta página no existe.</p>} />
        </Routes>
      </main>
    </div>
  );
}

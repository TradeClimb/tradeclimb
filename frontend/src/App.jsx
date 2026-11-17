import { NavLink, Route, Routes } from "react-router-dom";
import { LayoutDashboard, ListOrdered, Wallet, BarChart3, Landmark } from "lucide-react";
import Dashboard from "./pages/Dashboard.jsx";
import Trades from "./pages/Trades.jsx";
import Accounts from "./pages/Accounts.jsx";
import Finance from "./pages/Finance.jsx";
import Stats from "./pages/Stats.jsx";

const NAV = [
  ["/", "Resumen", LayoutDashboard],
  ["/trades", "Trades", ListOrdered],
  ["/estadisticas", "Estadísticas", BarChart3],
  ["/cuentas", "Cuentas", Landmark],
  ["/finanzas", "Finanzas", Wallet],
];

export default function App() {
  return (
    <div className="tc-root">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-4 pb-12 pt-4 md:flex-row md:gap-6">
        <nav aria-label="Secciones" className="md:sticky md:top-4 md:h-fit md:w-48 md:flex-none">
          <div className="mb-3 flex items-center gap-2 px-2 text-[17px] font-bold">
            <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width="22" height="22" />
            TradeClimb
          </div>
          <ul className="m-0 flex list-none gap-1 overflow-x-auto p-0 md:flex-col">
            {NAV.map(([to, label, Icon]) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    `flex min-h-[36px] items-center gap-2 whitespace-nowrap rounded-lg px-3 text-[13px] no-underline ${
                      isActive ? "bg-surface font-semibold text-fg shadow-sm" : "text-muted hover:text-fg"
                    }`
                  }
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex min-w-0 flex-1 flex-col gap-5">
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
    </div>
  );
}

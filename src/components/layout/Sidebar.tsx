import type { FC } from "react";
import { NavLink } from "react-router";
import { RUTAS } from "../../rutas";

export const Sidebar: FC = () => {
  return (
    <aside className="shrink-0 border-b border-slate-800 bg-slate-900 text-slate-100 md:flex md:w-56 md:flex-col md:border-b-0 md:border-r">
      <nav className="flex max-w-full flex-row gap-0 overflow-x-auto md:flex-col md:overflow-visible md:py-2">
        <ul className="flex min-w-min flex-row md:w-full md:flex-col">
          {RUTAS.map((item) => (
            <li key={item.path} className="shrink-0 md:w-full">
              <NavLink
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `block w-full whitespace-nowrap px-4 py-3 text-left text-sm transition-colors md:py-2.5 ${
                    isActive
                      ? "border-b-2 border-emerald-500 bg-slate-800/80 font-semibold text-white md:border-b-0 md:border-l-4 md:border-l-emerald-500"
                      : "border-b-2 border-transparent text-slate-300 hover:bg-slate-800/50 md:border-l-4 md:border-l-transparent"
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden px-4 pb-3 pt-2 text-[10px] text-slate-500 md:block md:border-t md:border-slate-800">
        Librería POS • {new Date().getFullYear()}
      </div>
    </aside>
  );
};

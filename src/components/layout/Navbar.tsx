import type { FC } from "react";
import { Link } from "react-router";
import { useAuth } from "../../auth/useAuth";
import { useCola } from "../../offline/useCola";

interface NavbarProps {
  title?: string;
}

export const Navbar: FC<NavbarProps> = ({ title = "Librería POS" }) => {
  const { perfil, session, cerrarSesion } = useAuth();
  const email = perfil?.email ?? session?.user.email ?? "";
  const { enLinea, pendientes, sincronizando } = useCola();
  const conError = pendientes.filter((v) => v.error).length;

  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-900/50 bg-gradient-to-r from-slate-900 to-slate-800 px-4 py-3 text-white shadow-md">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold"
          aria-hidden
        >
          B
        </span>
        <h1 className="truncate text-base font-semibold tracking-tight md:text-lg">
          {title}
        </h1>
      </div>
      <div className="flex min-w-0 items-center gap-3 text-xs text-slate-300">
        {!enLinea || pendientes.length > 0 ? (
          <Link
            to="/ventas#pendientes"
            className={`shrink-0 rounded-full px-2.5 py-1 font-medium ${
              conError > 0 ? "bg-red-500/90 text-white" : !enLinea ? "bg-amber-400 text-slate-900" : "bg-white/15 text-white"
            }`}
          >
            {!enLinea ? "Sin conexión" : sincronizando ? "Sincronizando…" : "Por enviar"}
            {pendientes.length > 0 ? ` · ${pendientes.length}` : ""}
          </Link>
        ) : null}
        <span className="hidden truncate sm:inline">
          {email}
          {perfil ? ` · ${perfil.rol === "admin" ? "Administrador" : "Cajero"}` : ""}
        </span>
        <button
          type="button"
          onClick={() => void cerrarSesion()}
          className="shrink-0 rounded-md border border-white/20 px-2.5 py-1.5 font-medium text-white hover:bg-white/10"
        >
          Salir
        </button>
      </div>
    </header>
  );
};

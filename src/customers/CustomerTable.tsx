import { useMemo, useState, type FC } from "react";
import type { Cliente } from "../types/cliente";
import { formatFecha } from "../utils/format";
import { coincideBusqueda } from "../utils/busqueda";

interface CustomerTableProps {
  clientes: Cliente[];
  puedeBorrar?: boolean;
  onEditar?(c: Cliente): void;
  onBorrar?(c: Cliente): void;
}

function nombreCompleto(c: Cliente): string {
  return [c.nombre, c.apellido].filter(Boolean).join(" ").trim() || "—";
}

export const CustomerTable: FC<CustomerTableProps> = ({
  clientes,
  puedeBorrar = false,
  onEditar,
  onBorrar,
}) => {
  const [filtro, setFiltro] = useState("");
  const visibles = useMemo(
    () =>
      clientes.filter((c) =>
        coincideBusqueda(filtro, [c.nombre, c.apellido, c.email, c.telefono])
      ),
    [clientes, filtro]
  );

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Clientes</h2>
          <p className="text-xs text-slate-500">
            {visibles.length} de {clientes.length}
          </p>
        </div>
        <input
          id="clientes-filtro"
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar cliente…"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-56"
        />
      </header>
      <div className="overflow-x-auto text-sm">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Teléfono</th>
              <th className="px-4 py-3">Alta</th>
              <th className="px-4 py-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {visibles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  {clientes.length === 0 ? "No hay clientes registrados." : "Ningún cliente coincide."}
                </td>
              </tr>
            ) : (
              visibles.map((cliente, idx) => (
                <tr key={cliente.id} className={`hover:bg-slate-50/90 ${idx % 2 === 1 ? "bg-slate-50/40" : ""}`}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{nombreCompleto(cliente)}</td>
                  <td className="px-4 py-2.5 text-slate-600">{cliente.email?.trim() || "—"}</td>
                  <td className="px-4 py-2.5 text-slate-600">{cliente.telefono?.trim() || "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                    {cliente.created_at ? formatFecha(cliente.created_at) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => onEditar?.(cliente)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Editar
                    </button>
                    {puedeBorrar ? (
                      <button
                        type="button"
                        onClick={() => onBorrar?.(cliente)}
                        className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Borrar
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

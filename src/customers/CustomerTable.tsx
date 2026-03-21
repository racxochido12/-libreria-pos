import type { FC } from "react";
import type { Cliente } from "../types/cliente";
import { formatFecha } from "../utils/format";

interface CustomerTableProps {
  clientes: Cliente[];
}

function nombreCompleto(c: Cliente): string {
  return [c.nombre, c.apellido].filter(Boolean).join(" ").trim() || "—";
}

export const CustomerTable: FC<CustomerTableProps> = ({ clientes }) => {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Clientes</h2>
        <p className="text-xs text-slate-500">Listado de contacto</p>
      </header>
      <div className="overflow-x-auto text-sm">
        <table className="w-full min-w-[480px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-4 py-3">Nombre</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Teléfono</th>
              <th className="px-4 py-3">Alta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {clientes.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  No hay clientes registrados.
                </td>
              </tr>
            ) : (
              clientes.map((cliente, idx) => (
                <tr
                  key={cliente.id}
                  className={`hover:bg-slate-50/90 ${
                    idx % 2 === 1 ? "bg-slate-50/40" : ""
                  }`}
                >
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {nombreCompleto(cliente)}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {cliente.email?.trim() || "—"}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {cliente.telefono?.trim() || "—"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-500">
                    {cliente.created_at
                      ? formatFecha(cliente.created_at)
                      : "—"}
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

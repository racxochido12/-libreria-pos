import type { FC } from "react";
import { useVentas } from "../hooks/useVentas";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency, formatFecha } from "../utils/format";

export const Ventas: FC = () => {
  const { ventas, loading, error, refetch } = useVentas();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">
            Historial de ventas
          </h2>
          <p className="text-sm text-slate-500">
            Folios y totales registrados
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Actualizar
        </button>
      </div>

      {error ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error.message}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
        <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-800">Ventas</h3>
        </header>
        <div className="overflow-x-auto">
          {loading ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Cargando ventas…
            </p>
          ) : ventas.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">
              No se han registrado ventas.
            </p>
          ) : (
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <th className="px-4 py-3">Folio</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Método de pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ventas.map((venta, idx) => (
                  <tr
                    key={venta.id}
                    className={`hover:bg-slate-50/90 ${
                      idx % 2 === 1 ? "bg-slate-50/40" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900">
                      {venta.folio}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      {formatFecha(venta.fecha)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(Number(venta.total ?? 0))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                      {METODO_PAGO_LABELS[venta.metodoPago] ?? venta.metodoPago}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};

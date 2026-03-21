import type { FC } from "react";
import { useVentas } from "../hooks/useVentas";
import { formatCurrency } from "../utils/format";

export const Reportes: FC = () => {
  const { ventas, loading, error } = useVentas();

  const total = ventas.reduce((acc, v) => acc + Number(v.total ?? 0), 0);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Reportes
        </h2>
        <p className="text-sm text-slate-500">
          Resumen global (ampliación por fechas próximamente)
        </p>
      </div>

      {error ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error.message}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-sm">
        {loading ? (
          <div className="h-24 animate-pulse rounded-lg bg-slate-200/80" />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div>
              <div className="text-xs font-medium text-slate-500">
                Ventas registradas
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
                {ventas.length}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">
                Total vendido
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                {formatCurrency(total)}
              </div>
            </div>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">
          Esta sección puede ampliarse con filtros por rango de fechas, método
          de pago y exportación.
        </p>
      </section>
    </div>
  );
};

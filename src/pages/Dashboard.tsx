import type { FC } from "react";
import { Link } from "react-router";
import { useConsulta } from "../hooks/useConsulta";
import {
  fetchResumen,
  fetchResumenInventario,
  fetchStockBajo,
  type ResumenInventario,
  type ResumenVentas,
  type StockBajo,
} from "../services/reportesService";
import { formatCurrency } from "../utils/format";
import { rangoPreset } from "../utils/fechas";
import { mensajeError } from "../services/errores";
import { Kpi } from "../reports/Kpi";

export const Dashboard: FC = () => {
  const hoy = useConsulta<ResumenVentas | null>(() => fetchResumen(rangoPreset("hoy")), null);
  const inv = useConsulta<ResumenInventario | null>(fetchResumenInventario, null);
  const bajo = useConsulta<StockBajo[]>(fetchStockBajo, []);

  const error = hoy.error ?? inv.error ?? bajo.error;
  const loading = hoy.loading || inv.loading;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Resumen de hoy</h2>
        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {mensajeError(error, error.message)}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-200/80" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Kpi
            etiqueta="Vendido hoy"
            valor={formatCurrency(hoy.data?.total_neto ?? 0)}
            tono="bueno"
            nota={(hoy.data?.devoluciones ?? 0) > 0 ? `Incluye −${formatCurrency(hoy.data?.devoluciones ?? 0)} de devoluciones` : undefined}
          />
          <Kpi
            etiqueta="Ventas hoy"
            valor={hoy.data?.num_ventas ?? 0}
            nota={`Ticket promedio ${formatCurrency(hoy.data?.ticket_promedio ?? 0)}`}
          />
          <Kpi
            etiqueta="Valor del inventario"
            valor={formatCurrency(inv.data?.valor_venta ?? 0)}
            nota={`${inv.data?.piezas ?? 0} piezas · costo ${formatCurrency(inv.data?.valor_costo ?? 0)}`}
          />
          <Kpi
            etiqueta="Libros con stock bajo"
            valor={inv.data?.stock_bajo ?? 0}
            nota={`${inv.data?.agotados ?? 0} agotados`}
            tono={(inv.data?.stock_bajo ?? 0) > 0 ? "alerta" : "normal"}
          />
        </div>
      )}

      {bajo.data.length > 0 ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-amber-900">Hay que resurtir</h3>
            <Link to="/reportes#stock" className="text-xs font-medium text-amber-900 underline">
              Ver lista completa
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-amber-200/70 text-sm">
            {bajo.data.slice(0, 5).map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-1.5">
                <span className="truncate text-amber-950">{p.titulo}</span>
                <span className="whitespace-nowrap tabular-nums text-amber-900">
                  {p.stock} / mín. {p.stock_minimo}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
};

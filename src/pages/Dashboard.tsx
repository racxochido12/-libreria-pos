import type { FC } from "react";
import { useProductos } from "../hooks/useProductos";
import { useVentas } from "../hooks/useVentas";
import { formatCurrency } from "../utils/format";

export const Dashboard: FC = () => {
  const { productos, loading: loadingProd, error: errProd } = useProductos();
  const { ventas, loading: loadingVent, error: errVent } = useVentas();

  const loading = loadingProd || loadingVent;

  const valorInventario = productos.reduce(
    (acc, p) => acc + Number(p.precio_venta ?? 0) * Number(p.stock ?? 0),
    0
  );
  const totalVendido = ventas.reduce((acc, v) => acc + Number(v.total ?? 0), 0);

  const errorMsg = errProd?.message ?? errVent?.message;

  const statClass =
    "rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm";

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Resumen
        </h2>
        <p className="text-sm text-slate-500">
          Indicadores del día y del inventario
        </p>
      </div>

      {errorMsg ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {errorMsg}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-xl bg-slate-200/80"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className={statClass}>
            <div className="text-xs font-medium text-slate-500">Productos</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {productos.length}
            </div>
          </div>
          <div className={statClass}>
            <div className="text-xs font-medium text-slate-500">Ventas</div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
              {ventas.length}
            </div>
          </div>
          <div className={statClass}>
            <div className="text-xs font-medium text-slate-500">
              Valor inventario
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums text-slate-900">
              {formatCurrency(valorInventario)}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              P. venta × stock
            </p>
          </div>
          <div className={statClass}>
            <div className="text-xs font-medium text-slate-500">
              Total vendido
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums text-emerald-700">
              {formatCurrency(totalVendido)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

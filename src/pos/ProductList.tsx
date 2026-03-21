import type { FC } from "react";
import type { Producto } from "../types/producto";
import { formatCurrency } from "../utils/format";

interface ProductListProps {
  productos: Producto[];
  onAddToCart(producto: Producto): void;
  loading?: boolean;
}

export const ProductList: FC<ProductListProps> = ({
  productos,
  onAddToCart,
  loading = false,
}) => {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Catálogo</h2>
        <p className="text-xs text-slate-500">
          Toque «Agregar» o use el buscador / lector
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[320px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-4 py-3">Título</th>
              <th className="px-4 py-3 text-right">P. venta</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right"> </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  Cargando productos…
                </td>
              </tr>
            ) : productos.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  No hay productos que coincidan.
                </td>
              </tr>
            ) : (
              productos.map((producto, idx) => {
                const stock = Number(producto.stock ?? 0);
                const sinStock = stock <= 0;
                return (
                  <tr
                    key={producto.id}
                    className={`transition-colors hover:bg-slate-50/90 ${
                      idx % 2 === 1 ? "bg-slate-50/40" : "bg-white"
                    }`}
                  >
                    <td className="max-w-[200px] px-4 py-2.5">
                      <div className="truncate font-medium text-slate-900">
                        {producto.titulo ?? "—"}
                      </div>
                      {producto.autor ? (
                        <div className="truncate text-xs text-slate-500">
                          {producto.autor}
                        </div>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-slate-800">
                      {formatCurrency(Number(producto.precio_venta ?? 0))}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <span
                        className={
                          sinStock
                            ? "font-semibold text-red-600"
                            : stock <= (producto.stock_minimo ?? 0)
                              ? "font-medium text-amber-700"
                              : "text-slate-700"
                        }
                      >
                        {stock}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onAddToCart(producto)}
                        disabled={sinStock}
                        className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        Agregar
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};

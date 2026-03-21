import type { FC } from "react";
import type { Producto } from "../types/producto";
import { formatCurrency } from "../utils/format";

interface ProductTableProps {
  productos: Producto[];
  loading?: boolean;
}

export const ProductTable: FC<ProductTableProps> = ({
  productos,
  loading = false,
}) => {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">
          Inventario de libros
        </h2>
        <p className="text-xs text-slate-500">Existencias y precio de venta</p>
      </header>

      <div className="overflow-x-auto text-sm">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Título</th>
              <th className="px-4 py-3">Autor</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right">P. venta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  Cargando inventario…
                </td>
              </tr>
            ) : productos.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                  No hay productos registrados.
                </td>
              </tr>
            ) : (
              productos.map((producto, idx) => (
                <tr
                  key={producto.id}
                  className={`transition-colors hover:bg-slate-50/90 ${
                    idx % 2 === 1 ? "bg-slate-50/40" : ""
                  }`}
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                    {producto.codigo_barras?.trim() || "—"}
                  </td>
                  <td className="max-w-[220px] px-4 py-2.5 font-medium text-slate-900">
                    <span className="line-clamp-2">{producto.titulo ?? "—"}</span>
                  </td>
                  <td className="max-w-[160px] px-4 py-2.5 text-slate-600">
                    <span className="line-clamp-2">
                      {producto.autor?.trim() || "—"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                    <span
                      className={
                        Number(producto.stock ?? 0) <=
                        Number(producto.stock_minimo ?? 0)
                          ? "font-semibold text-amber-700"
                          : "text-slate-800"
                      }
                    >
                      {producto.stock ?? 0}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                    {formatCurrency(Number(producto.precio_venta ?? 0))}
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

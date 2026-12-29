import { useMemo, useState, type FC } from "react";
import type { Producto } from "../types/producto";
import { formatCurrency } from "../utils/format";
import { coincideBusqueda } from "../utils/busqueda";

interface ProductTableProps {
  productos: Producto[];
  loading?: boolean;
  puedeEditar?: boolean;
  onEditar?(p: Producto): void;
  onBorrar?(p: Producto): void;
  onReactivar?(p: Producto): void;
}

export const ProductTable: FC<ProductTableProps> = ({
  productos,
  loading = false,
  puedeEditar = false,
  onEditar,
  onBorrar,
  onReactivar,
}) => {
  const [filtro, setFiltro] = useState("");
  const visibles = useMemo(
    () =>
      productos.filter((p) =>
        coincideBusqueda(filtro, [p.titulo, p.autor, p.isbn, p.codigo_barras])
      ),
    [productos, filtro]
  );
  const columnas = puedeEditar ? 6 : 5;

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Inventario de libros</h2>
          <p className="text-xs text-slate-500">
            {visibles.length} de {productos.length} libros
          </p>
        </div>
        <input
          id="inventario-filtro"
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Filtrar por título, autor o código…"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm sm:w-64"
        />
      </header>

      <div className="overflow-x-auto text-sm">
        <table className="w-full min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-4 py-3">Código</th>
              <th className="px-4 py-3">Título</th>
              <th className="px-4 py-3">Autor</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3 text-right">P. venta</th>
              {puedeEditar ? <th className="px-4 py-3 text-right">Acciones</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={columnas} className="px-4 py-10 text-center text-slate-500">
                  Cargando inventario…
                </td>
              </tr>
            ) : visibles.length === 0 ? (
              <tr>
                <td colSpan={columnas} className="px-4 py-10 text-center text-slate-500">
                  {productos.length === 0 ? "No hay productos registrados." : "Ningún libro coincide con el filtro."}
                </td>
              </tr>
            ) : (
              visibles.map((producto, idx) => {
                const inactivo = producto.activo === false;
                return (
                  <tr
                    key={producto.id}
                    className={`transition-colors hover:bg-slate-50/90 ${idx % 2 === 1 ? "bg-slate-50/40" : ""} ${
                      inactivo ? "text-slate-400" : ""
                    }`}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      {producto.codigo_barras?.trim() || producto.isbn?.trim() || "—"}
                    </td>
                    <td className="max-w-[220px] px-4 py-2.5 font-medium text-slate-900">
                      <span className="line-clamp-2">{producto.titulo ?? "—"}</span>
                      {inactivo ? (
                        <span className="mt-0.5 inline-block rounded bg-slate-200 px-1.5 text-[11px] font-medium text-slate-600">
                          Dado de baja
                        </span>
                      ) : null}
                    </td>
                    <td className="max-w-[160px] px-4 py-2.5 text-slate-600">
                      <span className="line-clamp-2">{producto.autor?.trim() || "—"}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                      <span
                        className={
                          Number(producto.stock ?? 0) <= Number(producto.stock_minimo ?? 0)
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
                    {puedeEditar ? (
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => onEditar?.(producto)}
                          className="rounded-md px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Editar
                        </button>
                        {inactivo ? (
                          <button
                            type="button"
                            onClick={() => onReactivar?.(producto)}
                            className="rounded-md px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                          >
                            Reactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onBorrar?.(producto)}
                            className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Borrar
                          </button>
                        )}
                      </td>
                    ) : null}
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

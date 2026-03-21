import type { FC } from "react";
import type { Producto } from "../types/producto";
import { formatCurrency } from "../utils/format";

type CartItem = Producto & { cantidad: number };

interface CartProps {
  items: CartItem[];
  onRemove(productoId: number): void;
}

export const Cart: FC<CartProps> = ({ items, onRemove }) => {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-800">Carrito</h2>
        <p className="text-xs text-slate-500">Artículos de la venta actual</p>
      </header>

      <div className="max-h-[min(50vh,420px)] space-y-0 overflow-y-auto p-3 text-sm">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-500">
            No hay productos en el carrito.
            <br />
            <span className="text-xs text-slate-400">
              Busque o escanee para agregar.
            </span>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between gap-2 border-b border-slate-100 py-3 last:border-0"
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium leading-snug text-slate-900">
                  {item.titulo ?? "—"}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {item.cantidad} × {formatCurrency(Number(item.precio_venta ?? 0))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
              >
                Quitar
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

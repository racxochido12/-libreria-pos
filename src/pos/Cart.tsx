import type { FC } from "react";
import type { CartItem } from "../types/carrito";
import { formatCurrency } from "../utils/format";
import { aCentavos, aPesos } from "../utils/money";

interface CartProps {
  items: CartItem[];
  onRemove(productoId: number): void;
  onCambiarCantidad(productoId: number, cantidad: number): void;
}

const btn =
  "flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 text-base font-semibold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40";

export const Cart: FC<CartProps> = ({ items, onRemove, onCambiarCantidad }) => {
  const piezas = items.reduce((acc, i) => acc + i.cantidad, 0);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      <header className="flex items-baseline justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Carrito</h2>
          <p className="text-xs text-slate-500">Artículos de la venta actual</p>
        </div>
        {piezas > 0 ? (
          <span className="text-xs font-medium text-slate-600">
            {piezas} {piezas === 1 ? "pieza" : "piezas"}
          </span>
        ) : null}
      </header>

      <div className="max-h-[min(50vh,420px)] overflow-y-auto p-3 text-sm">
        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-sm text-slate-500">
            No hay productos en el carrito.
            <br />
            <span className="text-xs text-slate-400">Busque o escanee para agregar.</span>
          </div>
        ) : (
          items.map((item) => {
            const subtotal = aPesos(aCentavos(item.precio_venta) * item.cantidad);
            return (
              <div key={item.id} className="border-b border-slate-100 py-3 last:border-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 font-medium leading-snug text-slate-900">
                    {item.titulo ?? "—"}
                  </div>
                  <div className="whitespace-nowrap font-semibold tabular-nums text-slate-900">
                    {formatCurrency(subtotal)}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      className={btn}
                      aria-label={`Quitar uno de ${item.titulo}`}
                      onClick={() =>
                        item.cantidad > 1
                          ? onCambiarCantidad(item.id, item.cantidad - 1)
                          : onRemove(item.id)
                      }
                    >
                      −
                    </button>
                    <span className="w-8 text-center tabular-nums" aria-live="polite">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      className={btn}
                      aria-label={`Agregar uno de ${item.titulo}`}
                      disabled={item.cantidad >= item.stock}
                      onClick={() => onCambiarCantidad(item.id, item.cantidad + 1)}
                    >
                      +
                    </button>
                    <span className="ml-1 text-xs text-slate-500">
                      × {formatCurrency(Number(item.precio_venta ?? 0))}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Quitar
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

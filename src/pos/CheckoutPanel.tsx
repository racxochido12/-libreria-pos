import type { FC, ReactNode } from "react";
import type { MetodoPago } from "../types/venta";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency } from "../utils/format";

const METODOS = Object.keys(METODO_PAGO_LABELS) as MetodoPago[];

interface CheckoutPanelProps {
  total: number;
  onCheckout: () => void;
  loading?: boolean;
  metodoPago: MetodoPago;
  onMetodoPagoChange: (m: MetodoPago) => void;
  customerSlot?: ReactNode;
}

export const CheckoutPanel: FC<CheckoutPanelProps> = ({
  total,
  onCheckout,
  loading = false,
  metodoPago,
  onMetodoPagoChange,
  customerSlot,
}) => {
  const safe = Number.isFinite(total) ? total : 0;

  return (
    <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
      {customerSlot}

      <div>
        <label
          htmlFor="pos-metodo-pago"
          className="mb-1.5 block text-xs font-medium text-slate-600"
        >
          Método de pago
        </label>
        <select
          id="pos-metodo-pago"
          value={metodoPago}
          onChange={(e) => onMetodoPagoChange(e.target.value as MetodoPago)}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
        >
          {METODOS.map((m) => (
            <option key={m} value={m}>
              {METODO_PAGO_LABELS[m]}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 px-4 py-4 text-white shadow-inner">
        <div className="text-xs font-medium uppercase tracking-wider text-slate-300">
          Total a cobrar
        </div>
        <div className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
          {formatCurrency(safe)}
        </div>
      </div>

      <button
        type="button"
        onClick={onCheckout}
        disabled={safe <= 0 || loading}
        className="w-full min-h-[52px] rounded-xl bg-emerald-600 py-4 text-base font-bold uppercase tracking-widest text-white shadow-md transition hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:pointer-events-none disabled:opacity-50"
      >
        {loading ? "Procesando…" : "COBRAR"}
      </button>
    </section>
  );
};

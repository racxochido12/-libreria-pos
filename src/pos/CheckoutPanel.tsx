import { useState, type FC, type ReactNode } from "react";
import type { MetodoPago } from "../types/venta";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency } from "../utils/format";
import { calcularCambio } from "../utils/money";

const METODOS = Object.keys(METODO_PAGO_LABELS) as MetodoPago[];

interface CheckoutPanelProps {
  total: number;
  onCheckout: () => void;
  loading?: boolean;
  metodoPago: MetodoPago;
  onMetodoPagoChange: (m: MetodoPago) => void;
  customerSlot?: ReactNode;
  /** Casilla "Requiere factura": solo se muestra si se pasa. */
  factura?: { marcada: boolean; habilitada: boolean; onChange(v: boolean): void };
  sinConexion?: boolean;
}

export const CheckoutPanel: FC<CheckoutPanelProps> = ({
  total,
  onCheckout,
  loading = false,
  metodoPago,
  onMetodoPagoChange,
  customerSlot,
  factura,
  sinConexion = false,
}) => {
  const safe = Number.isFinite(total) ? total : 0;
  const [pagoConTexto, setPagoConTexto] = useState("");
  const pagoCon = pagoConTexto.trim() === "" ? null : Number(pagoConTexto);
  const cambio = calcularCambio(safe, pagoCon);
  const efectivo = metodoPago === "efectivo";
  const pagoInsuficiente = efectivo && pagoCon != null && cambio == null;

  const cobrar = () => {
    onCheckout();
    setPagoConTexto("");
  };

  return (
    <section className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
      {customerSlot}

      <div>
        <label htmlFor="pos-metodo-pago" className="mb-1.5 block text-xs font-medium text-slate-600">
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

      {factura ? (
        <label className={`flex items-start gap-2 text-sm ${factura.habilitada ? "text-slate-800" : "text-slate-400"}`}>
          <input
            id="pos-factura"
            type="checkbox"
            className="mt-0.5 h-4 w-4"
            checked={factura.marcada}
            disabled={!factura.habilitada}
            onChange={(e) => factura.onChange(e.target.checked)}
          />
          <span>
            Requiere factura
            {!factura.habilitada ? (
              <span className="block text-xs">Seleccione un cliente con datos fiscales completos.</span>
            ) : null}
          </span>
        </label>
      ) : null}

      <div className="rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 px-4 py-4 text-white shadow-inner">
        <div className="text-xs font-medium uppercase tracking-wider text-slate-300">Total a cobrar</div>
        <div className="mt-1 text-3xl font-bold tabular-nums tracking-tight">{formatCurrency(safe)}</div>
      </div>

      {efectivo ? (
        <div className="grid grid-cols-2 items-end gap-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-600">Pagó con</span>
            <input
              id="pos-pago-con"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={pagoConTexto}
              onChange={(e) => setPagoConTexto(e.target.value)}
              placeholder="0.00"
              className={`w-full rounded-lg border px-3 py-2.5 text-base tabular-nums shadow-sm focus:outline-none focus:ring-2 ${
                pagoInsuficiente
                  ? "border-red-400 focus:ring-red-300"
                  : "border-slate-300 focus:ring-slate-400/30"
              }`}
            />
          </label>
          <div className="pb-1">
            <div className="text-xs font-medium text-slate-600">Cambio</div>
            <div
              className={`text-2xl font-bold tabular-nums ${pagoInsuficiente ? "text-red-600" : "text-emerald-700"}`}
              aria-live="polite"
            >
              {pagoInsuficiente ? "Falta" : cambio != null ? formatCurrency(cambio) : "—"}
            </div>
          </div>
          {safe > 0 ? (
            <div className="col-span-2 flex flex-wrap gap-1.5">
              {[50, 100, 200, 500, 1000]
                .filter((b) => b >= safe)
                .slice(0, 4)
                .map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setPagoConTexto(String(b))}
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    ${b}
                  </button>
                ))}
              <button
                type="button"
                onClick={() => setPagoConTexto(String(safe))}
                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Exacto
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={cobrar}
        disabled={safe <= 0 || loading || pagoInsuficiente}
        className="w-full min-h-[52px] rounded-xl bg-emerald-600 py-4 text-base font-bold uppercase tracking-widest text-white shadow-md transition hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:pointer-events-none disabled:opacity-50"
      >
        {loading ? "Procesando…" : sinConexion ? "COBRAR SIN CONEXIÓN" : "COBRAR"}
      </button>
    </section>
  );
};

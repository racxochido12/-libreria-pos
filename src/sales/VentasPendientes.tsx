import { useCola } from "../offline/useCola";
import { formatCurrency, formatFecha } from "../utils/format";
import { METODO_PAGO_LABELS } from "../types/venta";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useState } from "react";

/** Ventas guardadas en esta caja que todavía no llegan a la base. */
export function VentasPendientes() {
  const { pendientes, enLinea, sincronizando, sincronizarAhora, reintentar, descartar } = useCola();
  const [porDescartar, setPorDescartar] = useState<string | null>(null);
  if (pendientes.length === 0) return null;

  return (
    <section id="pendientes" className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-amber-950">
            {pendientes.length} venta(s) guardadas en esta caja sin enviar
          </h3>
          <p className="text-xs text-amber-900">
            {enLinea ? "Se envían solas cada minuto." : "Se enviarán cuando vuelva internet."} No borre los datos del navegador.
          </p>
        </div>
        <Button variant="secondary" onClick={() => void sincronizarAhora()} disabled={!enLinea || sincronizando}>
          {sincronizando ? "Enviando…" : "Enviar ahora"}
        </Button>
      </div>
      <ul className="mt-3 divide-y divide-amber-200/70 text-sm">
        {pendientes.map((v) => (
          <li key={v.idLocal} className="flex flex-wrap items-start justify-between gap-2 py-2">
            <div className="min-w-0">
              <div className="font-medium text-amber-950">
                PEND-{v.idLocal.slice(0, 8).toUpperCase()} · {formatCurrency(v.total)} · {METODO_PAGO_LABELS[v.metodoPago]}
              </div>
              <div className="text-xs text-amber-900">
                {formatFecha(v.fecha)} · {v.items.map((i) => `${i.cantidad}× ${i.titulo}`).join(", ")}
              </div>
              {v.error ? (
                <div className="mt-1 text-xs font-medium text-red-700">
                  Rechazada: {v.error}. Ajuste el inventario y reintente, o descártela si ya se registró a mano.
                </div>
              ) : null}
            </div>
            {v.error ? (
              <div className="flex shrink-0 gap-2">
                <Button variant="secondary" onClick={() => reintentar(v.idLocal)}>Reintentar</Button>
                <Button variant="danger" onClick={() => setPorDescartar(v.idLocal)}>Descartar</Button>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <ConfirmDialog
        abierto={porDescartar != null}
        titulo="Descartar venta pendiente"
        peligro
        textoConfirmar="Descartar"
        mensaje="La venta se borra de esta caja y no llegará a la base. Úselo solo si ya la registró de otra forma."
        onConfirmar={() => {
          if (porDescartar) descartar(porDescartar);
          setPorDescartar(null);
        }}
        onCancelar={() => setPorDescartar(null)}
      />
    </section>
  );
}

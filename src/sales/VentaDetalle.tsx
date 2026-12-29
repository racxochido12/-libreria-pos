import { useState } from "react";
import { Modal } from "../components/ui/Modal";
import { Button } from "../components/ui/Button";
import { useToast } from "../components/ui/useToast";
import { useConsulta } from "../hooks/useConsulta";
import { useAuth } from "../auth/useAuth";
import {
  cancelarVenta,
  devolverArticulos,
  fetchDetalleVenta,
  marcarFactura,
  type DetalleVenta,
} from "../services/ventasService";
import { mensajeError } from "../services/errores";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency, formatFecha } from "../utils/format";
import { aCentavos, aPesos } from "../utils/money";

type Modo = "ver" | "devolver" | "cancelar";

interface Props {
  ventaId: number | null;
  onCerrar(): void;
  onCambio(): void;
}

export function VentaDetalle({ ventaId, onCerrar, onCambio }: Props) {
  const { esAdmin } = useAuth();
  const { show } = useToast();
  const [modo, setModo] = useState<Modo>("ver");
  const [motivo, setMotivo] = useState("");
  const [aDevolver, setADevolver] = useState<Record<number, number>>({});
  const [procesando, setProcesando] = useState(false);
  const [uuidFactura, setUuidFactura] = useState("");

  const { data, loading, error, refetch } = useConsulta<DetalleVenta | null>(
    () => (ventaId == null ? Promise.resolve(null) : fetchDetalleVenta(ventaId)),
    null,
    [ventaId]
  );

  const cerrar = () => {
    setModo("ver");
    setMotivo("");
    setADevolver({});
    onCerrar();
  };

  const venta = data?.venta;
  const cancelada = venta?.estado === "cancelada";
  const montoDevolver = aPesos(
    (data?.lineas ?? []).reduce((acc, l) => acc + aCentavos(l.precioUnitario) * (aDevolver[l.productoId] ?? 0), 0)
  );
  const totalDevuelto = (data?.devoluciones ?? []).reduce((a, d) => a + d.monto, 0);

  const reimprimir = async () => {
    if (!data || !venta) return;
    try {
      const { generarTicket } = await import("../utils/generarTicket");
      generarTicket({
        folio: venta.folio,
        fecha: venta.fecha,
        total: venta.total,
        metodoPago: venta.metodoPago,
        cliente: data.cliente,
        leyenda: cancelada ? "CANCELADA" : "REIMPRESIÓN",
        lineas: data.lineas.map((l) => ({ titulo: l.titulo, cantidad: l.cantidad, precioUnitario: l.precioUnitario })),
      });
    } catch (e) {
      show(mensajeError(e, "No se pudo generar el ticket."), "error");
    }
  };

  const confirmar = async () => {
    if (!venta) return;
    setProcesando(true);
    try {
      if (modo === "cancelar") {
        const piezas = await cancelarVenta(venta.id, motivo);
        show(`Venta ${venta.folio} cancelada; ${piezas} piezas regresaron al inventario.`, "success");
      } else {
        const items = Object.entries(aDevolver)
          .filter(([, c]) => c > 0)
          .map(([id, cantidad]) => ({ productoId: Number(id), cantidad }));
        const monto = await devolverArticulos(venta.id, items, motivo);
        show(`Devolución registrada: entregue ${formatCurrency(monto)} al cliente.`, "success");
      }
      setModo("ver");
      setMotivo("");
      setADevolver({});
      await refetch();
      onCambio();
    } catch (e) {
      show(mensajeError(e, "No se pudo completar la operación."), "error");
    } finally {
      setProcesando(false);
    }
  };

  const guardarFactura = async () => {
    if (!venta) return;
    setProcesando(true);
    try {
      await marcarFactura(venta.id, "timbrada", uuidFactura);
      show(`Factura registrada para ${venta.folio}.`, "success");
      setUuidFactura("");
      await refetch();
      onCambio();
    } catch (e) {
      show(mensajeError(e, "No se pudo guardar la factura."), "error");
    } finally {
      setProcesando(false);
    }
  };

  const pie =
    modo === "ver" ? (
      <>
        <Button variant="secondary" onClick={() => void reimprimir()} disabled={!data}>
          Reimprimir ticket
        </Button>
        {esAdmin && venta && !cancelada ? (
          <>
            <Button variant="secondary" onClick={() => setModo("devolver")}>
              Devolver artículos
            </Button>
            <Button variant="danger" onClick={() => setModo("cancelar")}>
              Cancelar venta
            </Button>
          </>
        ) : null}
      </>
    ) : (
      <>
        <Button variant="secondary" onClick={() => setModo("ver")} disabled={procesando}>
          Volver
        </Button>
        <Button
          variant={modo === "cancelar" ? "danger" : "primary"}
          onClick={() => void confirmar()}
          disabled={
            procesando ||
            (modo === "cancelar" && motivo.trim() === "") ||
            (modo === "devolver" && montoDevolver <= 0)
          }
        >
          {procesando
            ? "Procesando…"
            : modo === "cancelar"
              ? "Confirmar cancelación"
              : `Devolver ${formatCurrency(montoDevolver)}`}
        </Button>
      </>
    );

  return (
    <Modal abierto={ventaId != null} titulo={venta ? `Venta ${venta.folio}` : "Venta"} onCerrar={cerrar} pie={pie} ancho="lg">
      {loading && !data ? (
        <div className="h-32 animate-pulse rounded-lg bg-slate-100" />
      ) : error ? (
        <p role="alert" className="text-red-700">{mensajeError(error, error.message)}</p>
      ) : data && venta ? (
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
            <div><dt className="text-xs text-slate-500">Fecha</dt><dd>{formatFecha(venta.fecha)}</dd></div>
            <div><dt className="text-xs text-slate-500">Pago</dt><dd>{METODO_PAGO_LABELS[venta.metodoPago]}</dd></div>
            <div><dt className="text-xs text-slate-500">Cliente</dt><dd className="truncate">{data.cliente ?? "General"}</dd></div>
            <div><dt className="text-xs text-slate-500">Estado</dt>
              <dd className={cancelada ? "font-semibold text-red-600" : "text-emerald-700"}>{cancelada ? "Cancelada" : "Completada"}</dd>
            </div>
          </dl>
          {venta.requiereFactura ? (
            <div className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-600">Factura (CFDI 4.0)</span>
                <span
                  className={`text-xs font-semibold ${
                    venta.facturaEstado === "timbrada" ? "text-emerald-700" : venta.facturaEstado === "error" ? "text-red-600" : "text-amber-700"
                  }`}
                >
                  {venta.facturaEstado === "timbrada" ? "Timbrada" : venta.facturaEstado === "error" ? "Con error" : "Pendiente"}
                </span>
              </div>
              {venta.facturaUuid ? (
                <p className="mt-1 break-all font-mono text-xs text-slate-600">Folio fiscal: {venta.facturaUuid}</p>
              ) : esAdmin && !cancelada ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    id="factura-uuid"
                    value={uuidFactura}
                    onChange={(e) => setUuidFactura(e.target.value)}
                    placeholder="Folio fiscal (UUID) del CFDI timbrado"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm"
                  />
                  <Button variant="secondary" onClick={() => void guardarFactura()} disabled={procesando || uuidFactura.trim().length < 36}>
                    Marcar timbrada
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
          {cancelada && venta.motivoCancelacion ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-red-900">Motivo: {venta.motivoCancelacion}</p>
          ) : null}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px]">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                  <th className="py-2 font-medium">Libro</th>
                  <th className="py-2 text-right font-medium">Cant.</th>
                  <th className="py-2 text-right font-medium">Precio</th>
                  <th className="py-2 text-right font-medium">Subtotal</th>
                  {modo === "devolver" ? <th className="py-2 text-right font-medium">Devolver</th> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.lineas.map((l) => {
                  const disponibles = l.cantidad - l.devueltas;
                  return (
                    <tr key={l.productoId}>
                      <td className="py-2 pr-2">
                        <div className="font-medium text-slate-900">{l.titulo}</div>
                        {l.devueltas > 0 ? <div className="text-xs text-amber-700">{l.devueltas} devuelta(s)</div> : null}
                      </td>
                      <td className="py-2 text-right tabular-nums">{l.cantidad}</td>
                      <td className="whitespace-nowrap py-2 text-right tabular-nums">{formatCurrency(l.precioUnitario)}</td>
                      <td className="whitespace-nowrap py-2 text-right tabular-nums">{formatCurrency(l.subtotal)}</td>
                      {modo === "devolver" ? (
                        <td className="py-2 text-right">
                          <input
                            id={`devolver-${l.productoId}`}
                            aria-label={`Piezas a devolver de ${l.titulo}`}
                            type="number"
                            min={0}
                            max={disponibles}
                            disabled={disponibles === 0}
                            value={aDevolver[l.productoId] ?? 0}
                            onChange={(e) => {
                              const n = Math.max(0, Math.min(disponibles, Math.floor(Number(e.target.value) || 0)));
                              setADevolver((a) => ({ ...a, [l.productoId]: n }));
                            }}
                            className="w-16 rounded-md border border-slate-300 px-2 py-1 text-right text-base"
                          />
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold">
                  <td className="py-2" colSpan={3}>Total</td>
                  <td className="py-2 text-right tabular-nums">{formatCurrency(venta.total)}</td>
                  {modo === "devolver" ? <td /> : null}
                </tr>
                {totalDevuelto > 0 ? (
                  <tr className="text-amber-700">
                    <td className="py-1" colSpan={3}>Devuelto</td>
                    <td className="py-1 text-right tabular-nums">−{formatCurrency(totalDevuelto)}</td>
                    {modo === "devolver" ? <td /> : null}
                  </tr>
                ) : null}
              </tfoot>
            </table>
          </div>

          {modo !== "ver" ? (
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Motivo {modo === "cancelar" ? <span className="text-red-600">*</span> : "(opcional)"}
              </span>
              <input
                id="venta-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder={modo === "cancelar" ? "Ej. cobro duplicado" : "Ej. libro dañado"}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base"
              />
              {modo === "cancelar" ? (
                <span className="mt-1 block text-xs text-slate-500">
                  Todas las piezas no devueltas regresan al inventario. La venta deja de contar en reportes.
                </span>
              ) : null}
            </label>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}

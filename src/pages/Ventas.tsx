import { useState, type FC } from "react";
import { useConsulta } from "../hooks/useConsulta";
import { fetchTodasLasVentas, fetchVentas, type PaginaVentas } from "../services/ventasService";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency, formatFecha } from "../utils/format";
import { rangoPreset, type Rango } from "../utils/fechas";
import { RangoSelector } from "../reports/RangoSelector";
import { aCSV, descargarCSV } from "../utils/csv";
import { mensajeError } from "../services/errores";
import { useToast } from "../components/ui/useToast";
import { VentaDetalle } from "../sales/VentaDetalle";
import { VentasPendientes } from "../sales/VentasPendientes";

const POR_PAGINA = 25;

export const Ventas: FC = () => {
  const { show } = useToast();
  const [rango, setRango] = useState<Rango>(rangoPreset("30d"));
  const [pagina, setPagina] = useState(0);
  const [exportando, setExportando] = useState(false);
  const [abierta, setAbierta] = useState<number | null>(null);

  const { data, loading, error, refetch } = useConsulta<PaginaVentas>(
    () => fetchVentas({ pagina, porPagina: POR_PAGINA, rango }),
    { ventas: [], total: 0 },
    [pagina, rango.desde, rango.hasta]
  );
  const paginas = Math.max(1, Math.ceil(data.total / POR_PAGINA));

  const exportar = async () => {
    setExportando(true);
    try {
      const todas = await fetchTodasLasVentas(rango);
      descargarCSV(
        `ventas-${rango.desde}-a-${rango.hasta}.csv`,
        aCSV(
          ["Folio", "Fecha", "Total", "Método de pago", "Estado", "Cliente ID"],
          todas.map((v) => [v.folio, formatFecha(v.fecha), v.total.toFixed(2), METODO_PAGO_LABELS[v.metodoPago], v.estado, v.clienteId ?? ""])
        )
      );
    } catch (e) {
      show(mensajeError(e, "No se pudo exportar."), "error");
    } finally {
      setExportando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Historial de ventas</h2>
          <p className="text-sm text-slate-500">{data.total} ventas en el periodo</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void exportar()}
            disabled={exportando || data.total === 0}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            {exportando ? "Exportando…" : "Exportar CSV"}
          </button>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Actualizar
          </button>
        </div>
      </div>

      <VentasPendientes />

      <RangoSelector
        rango={rango}
        onChange={(r) => {
          setRango(r);
          setPagina(0);
        }}
      />

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {mensajeError(error, error.message)}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
        <div className="overflow-x-auto">
          {loading && data.ventas.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Cargando ventas…</p>
          ) : data.ventas.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-slate-500">No hay ventas en este periodo.</p>
          ) : (
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <th className="px-4 py-3">Folio</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Método de pago</th>
                  <th className="px-4 py-3">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.ventas.map((venta, idx) => (
                  <tr
                    key={venta.id}
                    className={`cursor-pointer hover:bg-slate-50/90 ${idx % 2 === 1 ? "bg-slate-50/40" : ""} ${
                      venta.estado === "cancelada" ? "opacity-60" : ""
                    }`}
                    onClick={() => setAbierta(venta.id)}
                  >
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium text-slate-900">
                      <button
                        type="button"
                        className="underline decoration-slate-300 underline-offset-2"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAbierta(venta.id);
                        }}
                      >
                        {venta.folio}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">{formatFecha(venta.fecha)}</td>
                    <td
                      className={`whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-slate-900 ${
                        venta.estado === "cancelada" ? "line-through" : ""
                      }`}
                    >
                      {formatCurrency(venta.total)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-700">
                      {METODO_PAGO_LABELS[venta.metodoPago] ?? venta.metodoPago}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-xs">
                      {venta.estado === "cancelada" ? (
                        <span className="rounded bg-red-50 px-1.5 py-0.5 font-medium text-red-700">Cancelada</span>
                      ) : (
                        <span className="text-emerald-700">Completada</span>
                      )}
                      {venta.requiereFactura && venta.facturaEstado !== "timbrada" && venta.estado !== "cancelada" ? (
                        <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-800">Facturar</span>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {data.total > POR_PAGINA ? (
          <footer className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
            <span>
              Página {pagina + 1} de {paginas}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={pagina === 0}
                onClick={() => setPagina((p) => p - 1)}
                className="rounded-md border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                disabled={pagina + 1 >= paginas}
                onClick={() => setPagina((p) => p + 1)}
                className="rounded-md border border-slate-300 px-3 py-1.5 font-medium disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </footer>
        ) : null}
      </section>

      <VentaDetalle ventaId={abierta} onCerrar={() => setAbierta(null)} onCambio={() => void refetch()} />
    </div>
  );
};

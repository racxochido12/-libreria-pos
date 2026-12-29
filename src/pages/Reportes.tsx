import { useEffect, useState, type FC } from "react";
import { useConsulta } from "../hooks/useConsulta";
import {
  fetchCorteCaja,
  fetchMasVendidos,
  fetchResumen,
  fetchStockBajo,
  type CorteCaja,
  type LibroVendido,
  type ResumenVentas,
  type StockBajo,
} from "../services/reportesService";
import { formatCurrency } from "../utils/format";
import { aFechaISO, rangoPreset, type Rango } from "../utils/fechas";
import { METODO_PAGO_LABELS } from "../types/venta";
import { mensajeError } from "../services/errores";
import { useToast } from "../components/ui/useToast";
import { Barras, Kpi } from "../reports/Kpi";
import { RangoSelector } from "../reports/RangoSelector";
import { aCSV, descargarCSV } from "../utils/csv";

const panel = "rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm";

const etiquetaDia = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "short" });

export const Reportes: FC = () => {
  const { show } = useToast();
  const [rango, setRango] = useState<Rango>(rangoPreset("7d"));
  const deps = [rango.desde, rango.hasta];

  const resumen = useConsulta<ResumenVentas | null>(() => fetchResumen(rango), null, deps);
  const top = useConsulta<LibroVendido[]>(() => fetchMasVendidos(rango, 10), [], deps);
  const bajo = useConsulta<StockBajo[]>(fetchStockBajo, []);

  const [diaCorte, setDiaCorte] = useState(aFechaISO(new Date()));
  const corte = useConsulta<CorteCaja | null>(() => fetchCorteCaja(diaCorte), null, [diaCorte]);
  const [contado, setContado] = useState("");
  const efectivoContado = contado.trim() === "" ? null : Number(contado);
  const diferencia =
    efectivoContado != null && corte.data ? efectivoContado - corte.data.efectivo_esperado : null;

  useEffect(() => {
    if (window.location.hash === "#stock") {
      document.getElementById("stock")?.scrollIntoView();
    }
  }, []);

  const error = resumen.error ?? top.error ?? bajo.error ?? corte.error;
  const r = resumen.data;

  const imprimirCorte = async () => {
    if (!corte.data) return;
    try {
      const { generarCorte } = await import("../utils/generarCorte");
      generarCorte(corte.data, efectivoContado);
    } catch (e) {
      show(mensajeError(e, "No se pudo generar el PDF del corte."), "error");
    }
  };

  const exportarStock = () =>
    descargarCSV(
      `resurtir-${aFechaISO(new Date())}.csv`,
      aCSV(
        ["Título", "Autor", "ISBN", "Stock", "Mínimo", "Sugerido pedir"],
        bajo.data.map((p) => [p.titulo, p.autor, p.isbn, p.stock, p.stock_minimo, p.sugerido_pedir])
      )
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Reportes</h2>
          <p className="text-sm text-slate-500">Ventas, libros más vendidos, resurtido y corte de caja</p>
        </div>
        <RangoSelector rango={rango} onChange={setRango} />
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {mensajeError(error, error.message)}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi
          etiqueta="Total neto"
          valor={formatCurrency(r?.total_neto ?? 0)}
          tono="bueno"
          nota={(r?.devoluciones ?? 0) > 0 ? `Vendido ${formatCurrency(r?.total ?? 0)} − devoluciones ${formatCurrency(r?.devoluciones ?? 0)}` : undefined}
        />
        <Kpi
          etiqueta="Ventas"
          valor={r?.num_ventas ?? 0}
          nota={(r?.canceladas ?? 0) > 0 ? `${r?.canceladas} canceladas (no cuentan)` : undefined}
        />
        <Kpi etiqueta="Ticket promedio" valor={formatCurrency(r?.ticket_promedio ?? 0)} />
        <Kpi etiqueta="Libros vendidos" valor={r?.piezas ?? 0} nota="piezas" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Ventas por día</h3>
          <Barras
            formato={formatCurrency}
            filas={(r?.por_dia ?? []).map((d) => ({
              etiqueta: etiquetaDia(d.dia),
              valor: d.total,
              detalle: `(${d.ventas})`,
            }))}
          />
        </section>
        <section className={panel}>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Por método de pago</h3>
          <Barras
            formato={formatCurrency}
            filas={(r?.por_metodo ?? []).map((m) => ({
              etiqueta: METODO_PAGO_LABELS[m.metodo] ?? m.metodo,
              valor: m.total,
              detalle: `(${m.ventas})`,
            }))}
          />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h3 className="mb-3 text-sm font-semibold text-slate-800">Libros más vendidos</h3>
          {top.data.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Sin ventas en este periodo.</p>
          ) : (
            <ol className="divide-y divide-slate-100 text-sm">
              {top.data.map((l, i) => (
                <li key={l.producto_id} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-2 py-2">
                  <span className="tabular-nums text-slate-400">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">{l.titulo}</span>
                    <span className="block truncate text-xs text-slate-500">{l.autor ?? "—"}</span>
                  </span>
                  <span className="text-right tabular-nums">
                    <span className="block font-semibold text-slate-900">{l.piezas} pzas</span>
                    <span className="block text-xs text-slate-500">{formatCurrency(l.importe)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={panel} id="stock">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-800">Resurtir (stock en el mínimo o debajo)</h3>
            {bajo.data.length > 0 ? (
              <button type="button" onClick={exportarStock} className="text-xs font-medium text-slate-700 underline">
                Exportar CSV
              </button>
            ) : null}
          </div>
          {bajo.data.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Todo el inventario está por encima del mínimo.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs text-slate-500">
                    <th className="py-1.5 font-medium">Título</th>
                    <th className="py-1.5 text-right font-medium">Stock</th>
                    <th className="py-1.5 text-right font-medium">Mín.</th>
                    <th className="py-1.5 text-right font-medium">Pedir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bajo.data.map((p) => (
                    <tr key={p.id}>
                      <td className="max-w-0 truncate py-1.5 pr-2 text-slate-900">{p.titulo}</td>
                      <td className={`py-1.5 text-right tabular-nums ${p.stock === 0 ? "font-semibold text-red-600" : "text-amber-700"}`}>
                        {p.stock}
                      </td>
                      <td className="py-1.5 text-right tabular-nums text-slate-600">{p.stock_minimo}</td>
                      <td className="py-1.5 text-right tabular-nums font-medium text-slate-900">{p.sugerido_pedir}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className={panel}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">Corte de caja</h3>
            <p className="text-xs text-slate-500">Cuente el efectivo del cajón y compárelo con lo vendido</p>
          </div>
          <label className="text-xs text-slate-600">
            <span className="block">Día</span>
            <input
              id="corte-dia"
              type="date"
              value={diaCorte}
              max={aFechaISO(new Date())}
              onChange={(e) => e.target.value && setDiaCorte(e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            />
          </label>
        </div>

        {corte.data ? (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-slate-600">Ventas</span><b className="tabular-nums">{corte.data.num_ventas}</b></div>
              <div className="flex justify-between"><span className="text-slate-600">Folios</span><span className="tabular-nums">{corte.data.primer_folio ? `${corte.data.primer_folio} – ${corte.data.ultimo_folio}` : "—"}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Total</span><b className="tabular-nums">{formatCurrency(corte.data.total)}</b></div>
              {corte.data.devoluciones > 0 ? (
                <div className="flex justify-between text-amber-700"><span>Devoluciones</span><span className="tabular-nums">−{formatCurrency(corte.data.devoluciones)}</span></div>
              ) : null}
              {corte.data.canceladas > 0 ? (
                <div className="flex justify-between text-slate-500"><span>Canceladas</span><span className="tabular-nums">{corte.data.canceladas}</span></div>
              ) : null}
              <div className="mt-2 border-t border-slate-100 pt-2">
                {corte.data.por_metodo.map((m) => (
                  <div key={m.metodo} className="flex justify-between text-slate-700">
                    <span>{METODO_PAGO_LABELS[m.metodo] ?? m.metodo} ({m.ventas})</span>
                    <span className="tabular-nums">{formatCurrency(m.total)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-1 text-sm">
              <div className="text-xs font-medium text-slate-500">Por cajero</div>
              {corte.data.por_cajero.length === 0 ? <p className="text-slate-500">—</p> : null}
              {corte.data.por_cajero.map((c) => (
                <div key={c.cajero} className="flex justify-between gap-2 text-slate-700">
                  <span className="truncate">{c.cajero} ({c.ventas})</span>
                  <span className="tabular-nums">{formatCurrency(c.total)}</span>
                </div>
              ))}
            </div>
            <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
              <div className="flex justify-between"><span>Efectivo esperado</span><b className="tabular-nums">{formatCurrency(corte.data.efectivo_esperado)}</b></div>
              <label className="flex items-center justify-between gap-2">
                <span>Efectivo contado</span>
                <input
                  id="corte-contado"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min={0}
                  value={contado}
                  onChange={(e) => setContado(e.target.value)}
                  className="w-32 rounded-lg border border-slate-300 px-2 py-1.5 text-right text-base tabular-nums"
                />
              </label>
              {diferencia != null ? (
                <div className={`flex justify-between font-semibold ${Math.abs(diferencia) < 0.005 ? "text-emerald-700" : "text-red-600"}`}>
                  <span>{Math.abs(diferencia) < 0.005 ? "Cuadra" : diferencia > 0 ? "Sobrante" : "Faltante"}</span>
                  <span className="tabular-nums">{formatCurrency(Math.abs(diferencia))}</span>
                </div>
              ) : null}
              <button
                type="button"
                onClick={() => void imprimirCorte()}
                className="w-full rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-900"
              >
                Descargar corte (PDF)
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 h-24 animate-pulse rounded-lg bg-slate-100" />
        )}
      </section>
    </div>
  );
};

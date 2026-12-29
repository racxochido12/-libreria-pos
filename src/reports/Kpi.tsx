import type { ReactNode } from "react";

export function Kpi({
  etiqueta,
  valor,
  nota,
  tono = "normal",
}: {
  etiqueta: string;
  valor: ReactNode;
  nota?: ReactNode;
  tono?: "normal" | "bueno" | "alerta";
}) {
  const color =
    tono === "bueno" ? "text-emerald-700" : tono === "alerta" ? "text-amber-700" : "text-slate-900";
  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{etiqueta}</div>
      <div className={`mt-1 text-xl font-bold tabular-nums md:text-2xl ${color}`}>{valor}</div>
      {nota ? <p className="mt-1 text-[11px] text-slate-400">{nota}</p> : null}
    </div>
  );
}

/** Barras horizontales en HTML: etiqueta, barra proporcional y valor. */
export function Barras({
  filas,
  formato,
}: {
  filas: { etiqueta: string; valor: number; detalle?: string }[];
  formato(v: number): string;
}) {
  const max = Math.max(1, ...filas.map((f) => f.valor));
  if (filas.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">Sin datos en este periodo.</p>;
  }
  return (
    <ul className="space-y-2">
      {filas.map((f) => (
        <li key={f.etiqueta} className="grid grid-cols-[7rem_minmax(0,1fr)_auto] items-center gap-3 text-sm">
          <span className="truncate text-slate-600" title={f.etiqueta}>
            {f.etiqueta}
          </span>
          <span className="h-5 rounded bg-slate-100">
            <span
              className="block h-5 rounded bg-emerald-600"
              style={{ width: `${(f.valor / max) * 100}%` }}
            />
          </span>
          <span className="whitespace-nowrap text-right tabular-nums font-medium text-slate-900">
            {formato(f.valor)}
            {f.detalle ? <span className="ml-1 text-xs font-normal text-slate-500">{f.detalle}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}

import { rangoPreset, type Preset, type Rango } from "../utils/fechas";

const PRESETS: { id: Preset; label: string }[] = [
  { id: "hoy", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "mes", label: "Este mes" },
  { id: "30d", label: "30 días" },
];

export function RangoSelector({ rango, onChange }: { rango: Rango; onChange(r: Rango): void }) {
  const activo = PRESETS.find((p) => {
    const r = rangoPreset(p.id);
    return r.desde === rango.desde && r.hasta === rango.hasta;
  })?.id;

  return (
    <div className="flex flex-wrap items-end gap-2">
      <div className="flex flex-wrap gap-1" role="group" aria-label="Periodo">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(rangoPreset(p.id))}
            aria-pressed={activo === p.id}
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              activo === p.id
                ? "border-slate-800 bg-slate-800 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <label className="text-xs text-slate-600">
        <span className="block">Desde</span>
        <input
          id="rango-desde"
          type="date"
          value={rango.desde}
          max={rango.hasta}
          onChange={(e) => e.target.value && onChange({ ...rango, desde: e.target.value })}
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </label>
      <label className="text-xs text-slate-600">
        <span className="block">Hasta</span>
        <input
          id="rango-hasta"
          type="date"
          value={rango.hasta}
          min={rango.desde}
          onChange={(e) => e.target.value && onChange({ ...rango, hasta: e.target.value })}
          className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
        />
      </label>
    </div>
  );
}

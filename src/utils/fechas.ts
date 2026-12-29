/** Zona horaria del navegador (p. ej. "America/Mexico_City"). */
export const zonaLocal = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Mexico_City";

/** "2026-11-26" en hora local. */
export function aFechaISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
}

/** Inicio del día local de una fecha "AAAA-MM-DD". */
export function inicioDia(fechaISO: string): Date {
  const [y, m, d] = fechaISO.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export interface Rango {
  desde: string; // AAAA-MM-DD, incluido
  hasta: string; // AAAA-MM-DD, incluido
}

/** Convierte un rango de días locales a [desde, hasta) en instantes ISO. */
export function rangoAInstantes(r: Rango): { desde: string; hasta: string } {
  const fin = inicioDia(r.hasta);
  fin.setDate(fin.getDate() + 1);
  return { desde: inicioDia(r.desde).toISOString(), hasta: fin.toISOString() };
}

export type Preset = "hoy" | "7d" | "mes" | "30d";

export function rangoPreset(p: Preset, hoy = new Date()): Rango {
  const h = aFechaISO(hoy);
  const atras = (dias: number) => {
    const d = new Date(hoy);
    d.setDate(d.getDate() - dias);
    return aFechaISO(d);
  };
  switch (p) {
    case "hoy":
      return { desde: h, hasta: h };
    case "7d":
      return { desde: atras(6), hasta: h };
    case "30d":
      return { desde: atras(29), hasta: h };
    case "mes":
      return { desde: aFechaISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1)), hasta: h };
  }
}

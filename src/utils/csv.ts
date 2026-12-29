/** Escapa un valor para CSV (comillas, comas y saltos de línea). */
export function celdaCSV(v: unknown): string {
  const s = v == null ? "" : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function aCSV(encabezados: string[], filas: unknown[][]): string {
  return [encabezados, ...filas].map((f) => f.map(celdaCSV).join(",")).join("\r\n");
}

/** Descarga un CSV. El BOM hace que Excel respete los acentos. */
export function descargarCSV(nombre: string, contenido: string): void {
  const blob = new Blob(["﻿" + contenido], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

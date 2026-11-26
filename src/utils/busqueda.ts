/** Quita acentos y pasa a minúsculas: "Páramo" → "paramo". */
export function normalizar(texto: string | null | undefined): string {
  return (texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** true si todas las palabras de la búsqueda aparecen en alguno de los campos. */
export function coincideBusqueda(
  busqueda: string,
  campos: (string | null | undefined)[]
): boolean {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return true;
  const texto = campos.map(normalizar).join(" ");
  return palabras.every((p) => texto.includes(p));
}

/** Traduce errores de Supabase/PostgreSQL a mensajes para el cajero. */
export function mensajeError(error: unknown, porDefecto: string): string {
  const e = (error ?? {}) as { code?: string; message?: string; details?: string };
  const texto = `${e.message ?? ""} ${e.details ?? ""}`;
  switch (e.code) {
    case "23505":
      if (texto.includes("isbn")) return "Ya existe un libro con ese ISBN.";
      if (texto.includes("codigo_barras")) return "Ya existe un libro con ese código de barras.";
      return "Ese registro ya existe.";
    case "23514":
      if (texto.includes("stock")) return "El stock no puede ser negativo.";
      if (texto.includes("precio")) return "Revise los precios: deben ser mayores que cero.";
      return "Algún dato no cumple las reglas de la base.";
    case "23503":
      return "El registro está ligado a ventas y no se puede borrar.";
    case "42501":
      return "Su usuario no tiene permiso para esta acción.";
    case "P0001":
    case "22023":
      return e.message ?? porDefecto;
    default:
      return porDefecto;
  }
}

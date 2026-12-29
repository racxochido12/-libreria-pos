/**
 * Dinero en centavos enteros para evitar errores de punto flotante
 * (0.1 + 0.2 = 0.30000000000000004).
 */
export const aCentavos = (pesos: number): number =>
  Math.round(Number(pesos || 0) * 100);

export const aPesos = (centavos: number): number => centavos / 100;

/** Suma precio × cantidad de cada renglón, en centavos, y regresa pesos. */
export function totalCarrito(
  items: { precio_venta: number; cantidad: number }[]
): number {
  return aPesos(
    items.reduce((acc, i) => acc + aCentavos(i.precio_venta) * i.cantidad, 0)
  );
}

/** Cambio a entregar; null si aún no se capturó el pago o no alcanza. */
export function calcularCambio(total: number, pagoCon: number | null): number | null {
  if (pagoCon == null || !Number.isFinite(pagoCon)) return null;
  const diff = aCentavos(pagoCon) - aCentavos(total);
  return diff >= 0 ? aPesos(diff) : null;
}

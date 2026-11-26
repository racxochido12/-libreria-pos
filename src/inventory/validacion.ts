import type { Producto } from "../types/producto";

export type ProductFormValues = Omit<Producto, "id" | "activo" | "created_at">;

export function validarProducto(values: ProductFormValues): string | null {
  if (!values.titulo?.trim()) return "El título es obligatorio.";
  if (!(Number(values.precio_venta) > 0))
    return "El precio de venta debe ser mayor que cero.";
  if (!Number.isInteger(Number(values.stock)) || Number(values.stock) < 0)
    return "El stock debe ser un número entero no negativo.";
  if (Number(values.stock_minimo) < 0) return "El stock mínimo no puede ser negativo.";
  if (Number(values.precio_compra) < 0)
    return "El precio de compra no puede ser negativo.";
  return null;
}

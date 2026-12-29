export interface Producto {
  id: number;

  titulo: string;
  autor: string | null;
  isbn: string | null;

  precio_compra: number;
  precio_venta: number;

  stock: number;
  stock_minimo: number;

  codigo_barras: string | null;

  /** false = dado de baja (tiene ventas, no se puede borrar). */
  activo?: boolean;

  categoria_id?: number;
  editorial_id?: number;

  created_at?: string;
}

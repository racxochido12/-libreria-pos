export interface Producto {
  id: number;

  titulo: string;
  autor: string;
  isbn: string;

  precio_compra: number;
  precio_venta: number;

  stock: number;
  stock_minimo: number;

  codigo_barras: string;

  categoria_id?: number;
  editorial_id?: number;

  created_at?: string;
}
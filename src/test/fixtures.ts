import type { Producto } from "../types/producto";

export const libro = (over: Partial<Producto> = {}): Producto => ({
  id: 1,
  titulo: "Pedro Páramo",
  autor: "Juan Rulfo",
  isbn: "9786071606911",
  codigo_barras: "9786071606911",
  precio_compra: 80,
  precio_venta: 150,
  stock: 3,
  stock_minimo: 1,
  activo: true,
  ...over,
});

export const CATALOGO: Producto[] = [
  libro(),
  libro({ id: 2, titulo: "Aura", autor: "Carlos Fuentes", isbn: "9789681900", codigo_barras: "111", precio_venta: 120.5, stock: 1 }),
  libro({ id: 3, titulo: "Agotado", autor: null, isbn: null, codigo_barras: "222", stock: 0 }),
];

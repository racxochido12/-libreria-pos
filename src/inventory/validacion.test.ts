import { describe, expect, it } from "vitest";
import { validarProducto, type ProductFormValues } from "./validacion";

const base: ProductFormValues = {
  titulo: "Aura",
  autor: "Carlos Fuentes",
  isbn: null,
  codigo_barras: null,
  precio_compra: 60,
  precio_venta: 120,
  stock: 3,
  stock_minimo: 1,
};

describe("validarProducto", () => {
  it("acepta un libro válido", () => expect(validarProducto(base)).toBeNull());
  it("exige título", () => expect(validarProducto({ ...base, titulo: " " })).toMatch(/título/));
  it("rechaza precio cero", () => expect(validarProducto({ ...base, precio_venta: 0 })).toMatch(/precio/));
  it("rechaza stock negativo o decimal", () => {
    expect(validarProducto({ ...base, stock: -1 })).toMatch(/stock/i);
    expect(validarProducto({ ...base, stock: 1.5 })).toMatch(/stock/i);
  });
});

import { describe, expect, it } from "vitest";
import { aCentavos, calcularCambio, totalCarrito } from "./money";

describe("dinero en centavos", () => {
  it("evita el error de punto flotante", () => {
    expect(0.1 + 0.2).not.toBe(0.3);
    expect(totalCarrito([
      { precio_venta: 0.1, cantidad: 1 },
      { precio_venta: 0.2, cantidad: 1 },
    ])).toBe(0.3);
  });

  it("multiplica por cantidad", () => {
    expect(totalCarrito([{ precio_venta: 199.99, cantidad: 3 }])).toBe(599.97);
  });

  it("redondea a centavos", () => {
    expect(aCentavos(10.005)).toBe(1001);
    expect(aCentavos(0)).toBe(0);
  });

  it("calcula el cambio o null si no alcanza", () => {
    expect(calcularCambio(150, 200)).toBe(50);
    expect(calcularCambio(150, 150)).toBe(0);
    expect(calcularCambio(150, 100)).toBeNull();
    expect(calcularCambio(150, null)).toBeNull();
    expect(calcularCambio(99.9, 100)).toBe(0.1);
  });
});

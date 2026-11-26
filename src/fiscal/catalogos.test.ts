import { describe, expect, it } from "vitest";
import { validarRFC } from "./catalogos";

describe("validarRFC", () => {
  it("acepta persona física y moral", () => {
    expect(validarRFC("LOAA800101AB1")).toBeNull();
    expect(validarRFC("abc010101ab1")).toBeNull();
    expect(validarRFC("XAXX010101000")).toBeNull();
  });
  it("rechaza formatos y fechas inválidas", () => {
    expect(validarRFC("ABC123")).toMatch(/formato/);
    expect(validarRFC("LOAA801301AB1")).toMatch(/fecha/);
  });
  it("vacío es válido (los datos fiscales son opcionales)", () => {
    expect(validarRFC("")).toBeNull();
  });
});

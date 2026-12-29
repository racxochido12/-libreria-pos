import { describe, expect, it } from "vitest";
import { mensajeError } from "./errores";

describe("mensajeError", () => {
  it("traduce ISBN duplicado", () => {
    expect(mensajeError({ code: "23505", message: 'duplicate key "productos_isbn_unico"' }, "x"))
      .toBe("Ya existe un libro con ese ISBN.");
  });
  it("muestra el mensaje de la función SQL", () => {
    expect(mensajeError({ code: "P0001", message: "Stock insuficiente para «Aura»" }, "x"))
      .toBe("Stock insuficiente para «Aura»");
  });
  it("usa el texto por defecto en errores desconocidos", () => {
    expect(mensajeError(new Error("boom"), "No se pudo")).toBe("No se pudo");
  });
});

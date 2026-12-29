import { describe, expect, it } from "vitest";
import { aCSV, celdaCSV } from "./csv";

describe("CSV", () => {
  it("escapa comas, comillas y saltos de línea", () => {
    expect(celdaCSV("Cien años, de soledad")).toBe('"Cien años, de soledad"');
    expect(celdaCSV('El "Quijote"')).toBe('"El ""Quijote"""');
    expect(celdaCSV(null)).toBe("");
  });

  it("arma filas con CRLF", () => {
    expect(aCSV(["a", "b"], [[1, 2]])).toBe("a,b\r\n1,2");
  });
});

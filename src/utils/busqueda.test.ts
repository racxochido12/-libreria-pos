import { describe, expect, it } from "vitest";
import { coincideBusqueda, normalizar } from "./busqueda";

describe("búsqueda", () => {
  it("ignora acentos y mayúsculas", () => {
    expect(normalizar("Pedro PÁRAMO")).toBe("pedro paramo");
    expect(coincideBusqueda("paramo", ["Pedro Páramo"])).toBe(true);
  });

  it("exige todas las palabras, en cualquier campo", () => {
    expect(coincideBusqueda("rulfo paramo", ["Pedro Páramo", "Juan Rulfo"])).toBe(true);
    expect(coincideBusqueda("rulfo aura", ["Pedro Páramo", "Juan Rulfo"])).toBe(false);
  });

  it("búsqueda vacía coincide con todo y tolera nulos", () => {
    expect(coincideBusqueda("  ", [null])).toBe(true);
    expect(coincideBusqueda("x", [null, undefined])).toBe(false);
  });
});

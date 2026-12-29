import { describe, expect, it } from "vitest";
import { aFechaISO, rangoAInstantes, rangoPreset } from "./fechas";

describe("fechas", () => {
  const hoy = new Date(2026, 10, 26, 15, 30); // 26 nov 2026, hora local

  it("presets de rango", () => {
    expect(rangoPreset("hoy", hoy)).toEqual({ desde: "2026-11-26", hasta: "2026-11-26" });
    expect(rangoPreset("7d", hoy)).toEqual({ desde: "2026-11-20", hasta: "2026-11-26" });
    expect(rangoPreset("mes", hoy)).toEqual({ desde: "2026-11-01", hasta: "2026-11-26" });
  });

  it("el rango incluye el último día completo", () => {
    const { desde, hasta } = rangoAInstantes({ desde: "2026-11-26", hasta: "2026-11-26" });
    expect(new Date(hasta).getTime() - new Date(desde).getTime()).toBe(24 * 3600 * 1000);
    expect(aFechaISO(new Date(desde))).toBe("2026-11-26");
  });
});

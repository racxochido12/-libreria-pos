import { beforeEach, describe, expect, it, vi } from "vitest";
import { encolar, leerCola, piezasPendientes, sincronizar, type VentaPendiente } from "./cola";

const venta = (id: string, over: Partial<VentaPendiente> = {}): Omit<VentaPendiente, "intentos"> => ({
  idLocal: id,
  fecha: "2026-11-26T18:00:00Z",
  metodoPago: "efectivo",
  clienteId: null,
  requiereFactura: false,
  items: [{ producto_id: 1, cantidad: 2, titulo: "Aura", precio: 100 }],
  total: 200,
  ...over,
});

describe("cola de ventas offline", () => {
  beforeEach(() => localStorage.clear());

  it("guarda y no duplica el mismo idLocal", () => {
    encolar(venta("a"));
    encolar(venta("a"));
    encolar(venta("b"));
    expect(leerCola().map((v) => v.idLocal)).toEqual(["a", "b"]);
    expect(piezasPendientes(leerCola()).get(1)).toBe(4);
  });

  it("envía en orden y vacía la cola", async () => {
    encolar(venta("a"));
    encolar(venta("b"));
    const enviar = vi.fn().mockResolvedValue({});
    const r = await sincronizar(enviar, () => "x");
    expect(r).toEqual({ enviadas: 2, conError: 0, sinRed: false });
    expect(enviar.mock.calls.map((c) => c[0].idLocal)).toEqual(["a", "b"]);
    expect(leerCola()).toHaveLength(0);
  });

  it("se detiene sin red y conserva lo pendiente", async () => {
    encolar(venta("a"));
    encolar(venta("b"));
    const enviar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    const r = await sincronizar(enviar, () => "x");
    expect(r.sinRed).toBe(true);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(leerCola()).toHaveLength(2);
  });

  it("un rechazo de la base marca error y continúa", async () => {
    encolar(venta("a"));
    encolar(venta("b"));
    const enviar = vi.fn()
      .mockRejectedValueOnce({ code: "P0001", message: "Stock insuficiente para «Aura»" })
      .mockResolvedValueOnce({});
    const r = await sincronizar(enviar, (e) => (e as Error).message);
    expect(r).toEqual({ enviadas: 1, conError: 1, sinRed: false });
    expect(leerCola()).toEqual([expect.objectContaining({ idLocal: "a", error: "Stock insuficiente para «Aura»" })]);
    // En la siguiente vuelta no se reintenta automáticamente.
    await sincronizar(enviar, () => "x");
    expect(enviar).toHaveBeenCalledTimes(2);
  });
});

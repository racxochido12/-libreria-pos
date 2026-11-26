import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { VentaDetalle } from "./VentaDetalle";
import { ToastProvider } from "../components/ui/Toast";
import type { DetalleVenta } from "../services/ventasService";

let esAdmin = true;
const devolverArticulos = vi.fn();
const cancelarVenta = vi.fn();

const DETALLE: DetalleVenta = {
  venta: { id: 5, folio: "V-000005", total: 420.5, fecha: "2026-11-26T18:00:00Z", metodoPago: "efectivo", estado: "completada", items: [] },
  cliente: "Ana López",
  lineas: [
    { productoId: 1, titulo: "Pedro Páramo", autor: "Juan Rulfo", cantidad: 2, precioUnitario: 150, subtotal: 300, devueltas: 1 },
    { productoId: 2, titulo: "Aura", autor: "Carlos Fuentes", cantidad: 1, precioUnitario: 120.5, subtotal: 120.5, devueltas: 0 },
  ],
  devoluciones: [{ id: 1, productoId: 1, cantidad: 1, monto: 150, motivo: null, fecha: "2026-11-26T19:00:00Z" }],
};

vi.mock("../auth/useAuth", () => ({ useAuth: () => ({ esAdmin }) }));
vi.mock("../services/ventasService", () => ({
  fetchDetalleVenta: () => Promise.resolve(DETALLE),
  devolverArticulos: (...a: unknown[]) => devolverArticulos(...a),
  cancelarVenta: (...a: unknown[]) => cancelarVenta(...a),
}));

const abrir = () =>
  render(
    <ToastProvider>
      <VentaDetalle ventaId={5} onCerrar={vi.fn()} onCambio={vi.fn()} />
    </ToastProvider>
  );

describe("VentaDetalle", () => {
  beforeEach(() => {
    esAdmin = true;
    devolverArticulos.mockReset();
    cancelarVenta.mockReset();
  });

  it("muestra líneas, cliente y lo ya devuelto", async () => {
    abrir();
    expect(await screen.findByText("Ana López")).toBeInTheDocument();
    expect(screen.getByText("1 devuelta(s)")).toBeInTheDocument();
    expect(screen.getByText("−$150.00")).toBeInTheDocument();
  });

  it("el cajero no ve cancelar ni devolver", async () => {
    esAdmin = false;
    abrir();
    await screen.findByText("Ana López");
    expect(screen.queryByRole("button", { name: "Cancelar venta" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reimprimir ticket" })).toBeInTheDocument();
  });

  it("devolución: limita a lo disponible y calcula el monto", async () => {
    devolverArticulos.mockResolvedValue(270.5);
    abrir();
    await userEvent.click(await screen.findByRole("button", { name: "Devolver artículos" }));
    const paramo = screen.getByLabelText("Piezas a devolver de Pedro Páramo");
    await userEvent.clear(paramo);
    await userEvent.type(paramo, "5"); // solo queda 1 por devolver
    expect(paramo).toHaveValue(1);
    await userEvent.clear(screen.getByLabelText("Piezas a devolver de Aura"));
    await userEvent.type(screen.getByLabelText("Piezas a devolver de Aura"), "1");
    await userEvent.click(screen.getByRole("button", { name: "Devolver $270.50" }));
    expect(devolverArticulos).toHaveBeenCalledWith(
      5,
      [{ productoId: 1, cantidad: 1 }, { productoId: 2, cantidad: 1 }],
      ""
    );
  });

  it("cancelar exige motivo", async () => {
    cancelarVenta.mockResolvedValue(2);
    abrir();
    await userEvent.click(await screen.findByRole("button", { name: "Cancelar venta" }));
    const confirmar = screen.getByRole("button", { name: "Confirmar cancelación" });
    expect(confirmar).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Motivo/), "cobro duplicado");
    await userEvent.click(confirmar);
    expect(cancelarVenta).toHaveBeenCalledWith(5, "cobro duplicado");
  });
});

import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { POS } from "./POS";
import { ToastProvider } from "../components/ui/Toast";
import { CATALOGO } from "../test/fixtures";

const registrarVenta = vi.fn();
const agregarACola = vi.fn();
let enLinea = true;
const generarTicket = vi.fn();
const refetch = vi.fn();

vi.mock("../hooks/useProductos", () => ({
  useProductos: () => ({ productos: CATALOGO, loading: false, error: null, refetch }),
}));
vi.mock("../services/ventasService", () => ({
  registrarVenta: (...a: unknown[]) => registrarVenta(...a),
}));
vi.mock("../utils/generarTicket", () => ({
  generarTicket: (...a: unknown[]) => generarTicket(...a),
}));
vi.mock("../offline/useCola", () => ({
  useCola: () => ({ enLinea, pendientes: [], agregar: agregarACola }),
}));
vi.mock("../services/clientesService", () => ({
  fetchClientes: () => Promise.resolve([{ id: 7, nombre: "Ana", apellido: "López" }]),
}));

const renderPOS = () =>
  render(
    <StrictMode>
      <ToastProvider>
        <POS />
      </ToastProvider>
    </StrictMode>
  );

const buscador = () => screen.getByPlaceholderText(/Buscar por título/);
const carrito = () => screen.getByRole("heading", { name: "Carrito" }).closest("section")!;
const cobrar = () => screen.getByRole("button", { name: "COBRAR" });

describe("POS", () => {
  beforeEach(() => {
    registrarVenta.mockReset();
    generarTicket.mockReset();
    refetch.mockReset();
    agregarACola.mockReset();
    enLinea = true;
  });

  it("escanear un código agrega el libro y limpia el buscador", async () => {
    renderPOS();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    expect(within(carrito()).getByText("Pedro Páramo")).toBeInTheDocument();
    expect(buscador()).toHaveValue("");
  });

  it("Enter con un texto que deja un solo resultado lo agrega", async () => {
    renderPOS();
    await userEvent.type(buscador(), "fuentes{Enter}");
    expect(within(carrito()).getByText("Aura")).toBeInTheDocument();
  });

  it("no deja agregar más que el stock y avisa una sola vez", async () => {
    renderPOS();
    await userEvent.type(buscador(), "111{Enter}");
    await userEvent.type(buscador(), "111{Enter}");
    expect(await screen.findAllByText("Stock insuficiente para este producto.")).toHaveLength(1);
    expect(within(carrito()).getByText("1")).toBeInTheDocument();
  });

  it("el libro agotado no se puede agregar", () => {
    renderPOS();
    const fila = screen.getByText("Agotado").closest("tr")!;
    expect(within(fila).getByRole("button", { name: "Agregar" })).toBeDisabled();
  });

  it("cobra enviando solo id y cantidad, genera ticket y limpia", async () => {
    registrarVenta.mockResolvedValue({ ventaId: 9, folio: "V-000009", total: 300, fecha: "2026-11-26T18:00:00Z" });
    renderPOS();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    await userEvent.click(within(carrito()).getByRole("button", { name: /Agregar uno/ }));
    expect(screen.getByText("Total a cobrar").nextSibling).toHaveTextContent("300.00");

    await userEvent.click(cobrar());

    await waitFor(() => expect(generarTicket).toHaveBeenCalled());
    const [items, opciones] = registrarVenta.mock.calls[0];
    expect(items.map((i: { id: number; cantidad: number }) => [i.id, i.cantidad])).toEqual([[1, 2]]);
    expect(opciones).toMatchObject({ clienteId: undefined, metodoPago: "efectivo", requiereFactura: false });
    expect(opciones.idLocal).toMatch(/^[0-9a-f-]{36}$/);
    expect(generarTicket.mock.calls[0][0]).toMatchObject({ folio: "V-000009", total: 300 });
    expect(await screen.findByText("Venta V-000009 registrada.")).toBeInTheDocument();
    expect(within(carrito()).getByText(/No hay productos/)).toBeInTheDocument();
  });

  it("si falla el ticket, la venta cuenta como hecha y el carrito se limpia", async () => {
    registrarVenta.mockResolvedValue({ ventaId: 10, folio: "V-000010", total: 150, fecha: "2026-11-26T18:00:00Z" });
    generarTicket.mockImplementation(() => {
      throw new Error("sin memoria");
    });
    renderPOS();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    await userEvent.click(cobrar());

    expect(await screen.findByText(/V-000010 guardada, pero no se pudo generar el ticket/)).toBeInTheDocument();
    expect(within(carrito()).getByText(/No hay productos/)).toBeInTheDocument();
  });

  it("si la base rechaza por stock, conserva el carrito y recarga existencias", async () => {
    registrarVenta.mockRejectedValue({ code: "P0001", message: "Stock insuficiente para «Pedro Páramo»" });
    renderPOS();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    await userEvent.click(cobrar());

    expect(await screen.findByText(/Stock insuficiente para «Pedro Páramo»\. Se actualizaron/)).toBeInTheDocument();
    expect(within(carrito()).getByText("Pedro Páramo")).toBeInTheDocument();
    expect(generarTicket).not.toHaveBeenCalled();
    expect(refetch).toHaveBeenCalled();
  });

  it("sin conexión guarda la venta en la cola y entrega ticket pendiente", async () => {
    enLinea = false;
    renderPOS();
    expect(screen.getByText(/Sin conexión: se muestra el último catálogo/)).toBeInTheDocument();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    await userEvent.click(screen.getByRole("button", { name: "COBRAR SIN CONEXIÓN" }));

    await waitFor(() => expect(generarTicket).toHaveBeenCalled());
    expect(registrarVenta).not.toHaveBeenCalled();
    expect(agregarACola).toHaveBeenCalledWith(
      expect.objectContaining({
        total: 150,
        metodoPago: "efectivo",
        items: [expect.objectContaining({ producto_id: 1, cantidad: 1 })],
      })
    );
    expect(generarTicket.mock.calls[0][0]).toMatchObject({
      leyenda: "SIN CONEXIÓN · PENDIENTE",
      folio: expect.stringMatching(/^PEND-/),
    });
    expect(within(carrito()).getByText(/No hay productos/)).toBeInTheDocument();
  });

  it("si se cae la red al cobrar, encola con el mismo idLocal del intento", async () => {
    registrarVenta.mockRejectedValue(new TypeError("Failed to fetch"));
    renderPOS();
    await userEvent.type(buscador(), "9786071606911{Enter}");
    await userEvent.click(cobrar());
    await waitFor(() => expect(agregarACola).toHaveBeenCalled());
    expect(agregarACola.mock.calls[0][0].idLocal).toBe(registrarVenta.mock.calls[0][1].idLocal);
  });
});

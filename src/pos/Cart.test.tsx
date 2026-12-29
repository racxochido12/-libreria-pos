import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Cart } from "./Cart";
import { libro } from "../test/fixtures";

describe("Cart", () => {
  it("muestra subtotal y respeta el stock en el botón +", async () => {
    const onCambiar = vi.fn();
    render(
      <Cart items={[{ ...libro({ stock: 2 }), cantidad: 2 }]} onRemove={vi.fn()} onCambiarCantidad={onCambiar} />
    );
    expect(screen.getByText(/300\.00/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Agregar uno/ })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: /Quitar uno/ }));
    expect(onCambiar).toHaveBeenCalledWith(1, 1);
  });

  it("con cantidad 1, el botón − quita la línea", async () => {
    const onRemove = vi.fn();
    render(<Cart items={[{ ...libro(), cantidad: 1 }]} onRemove={onRemove} onCambiarCantidad={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /Quitar uno/ }));
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});

import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CheckoutPanel } from "./CheckoutPanel";

const renderPanel = (total: number, onCheckout = vi.fn()) =>
  render(
    <CheckoutPanel total={total} onCheckout={onCheckout} metodoPago="efectivo" onMetodoPagoChange={() => {}} />
  );

describe("CheckoutPanel", () => {
  it("calcula el cambio", async () => {
    renderPanel(150);
    await userEvent.type(screen.getByLabelText("Pagó con"), "200");
    expect(screen.getByText("Cambio").nextSibling).toHaveTextContent(/^\$50\.00$/);
  });

  it("no deja cobrar si el pago no alcanza", async () => {
    const onCheckout = vi.fn();
    renderPanel(150, onCheckout);
    await userEvent.type(screen.getByLabelText("Pagó con"), "100");
    expect(screen.getByText("Falta")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "COBRAR" })).toBeDisabled();
  });

  it("botones de billete rápido", async () => {
    renderPanel(150);
    await userEvent.click(screen.getByRole("button", { name: "$200" }));
    expect(screen.getByLabelText("Pagó con")).toHaveValue(200);
  });

  it("no deja cobrar con total cero", () => {
    renderPanel(0);
    expect(screen.getByRole("button", { name: "COBRAR" })).toBeDisabled();
  });
});

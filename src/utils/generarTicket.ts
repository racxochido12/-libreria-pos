import { jsPDF } from "jspdf";
import type { Producto } from "../types/producto";

type CartItem = Producto & { cantidad: number };

export function generarTicket(items: CartItem[], total: number) {

  const doc = new jsPDF({
    unit: "mm",
    format: [80, 200] // tamaño tipo ticket
  });

  let y = 10;

  doc.setFontSize(12);
  doc.text("LIBRERIA POS", 40, y, { align: "center" });

  y += 6;

  doc.setFontSize(8);
  doc.text(new Date().toLocaleString(), 40, y, { align: "center" });

  y += 10;

  doc.text("--------------------------------", 5, y);
  y += 5;

  items.forEach((item) => {

    const pu = Number(item.precio_venta ?? 0);
    const subtotal = pu * item.cantidad;

    doc.text(item.titulo ?? "—", 5, y);
    y += 4;

    doc.text(
      `${item.cantidad} x $${pu.toFixed(2)}   $${subtotal.toFixed(2)}`,
      5,
      y
    );

    y += 6;

  });

  doc.text("--------------------------------", 5, y);

  y += 6;

  doc.setFontSize(10);
  doc.text(`TOTAL: $${total.toFixed(2)}`, 5, y);

  y += 10;

  doc.setFontSize(8);
  doc.text("Gracias por su compra", 40, y, { align: "center" });

  doc.save("ticket.pdf");

}
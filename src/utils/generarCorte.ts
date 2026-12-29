import { jsPDF } from "jspdf";
import type { CorteCaja } from "../services/reportesService";
import { METODO_PAGO_LABELS } from "../types/venta";
import { formatCurrency } from "./format";

/** PDF del corte de caja en formato de ticket de 80 mm. */
export function generarCorte(corte: CorteCaja, efectivoContado: number | null): void {
  const renglones = 24 + corte.por_metodo.length + corte.por_cajero.length;
  const doc = new jsPDF({ unit: "mm", format: [80, Math.max(110, renglones * 5)] });
  const izq = 5;
  const der = 75;
  let y = 10;
  const fila = (a: string, b: string) => {
    doc.text(a, izq, y);
    doc.text(b, der, y, { align: "right" });
    y += 5;
  };
  const linea = () => {
    doc.setLineDashPattern([1, 1], 0);
    doc.line(izq, y - 2, der, y - 2);
    y += 3;
  };

  doc.setFontSize(12);
  doc.text("CORTE DE CAJA", 40, y, { align: "center" });
  y += 6;
  doc.setFontSize(9);
  doc.text(corte.dia, 40, y, { align: "center" });
  y += 8;

  fila("Ventas", String(corte.num_ventas));
  if (corte.primer_folio) fila("Folios", `${corte.primer_folio} a ${corte.ultimo_folio}`);
  fila("Total vendido", formatCurrency(corte.total));
  if (corte.devoluciones > 0) fila("Devoluciones", `-${formatCurrency(corte.devoluciones)}`);
  if (corte.canceladas > 0) fila("Ventas canceladas", String(corte.canceladas));
  linea();
  doc.text("Por método de pago", izq, y);
  y += 5;
  corte.por_metodo.forEach((m) => fila(`  ${METODO_PAGO_LABELS[m.metodo] ?? m.metodo} (${m.ventas})`, formatCurrency(m.total)));
  linea();
  doc.text("Por cajero", izq, y);
  y += 5;
  corte.por_cajero.forEach((c) => fila(`  ${c.cajero} (${c.ventas})`, formatCurrency(c.total)));
  linea();
  fila("Efectivo esperado", formatCurrency(corte.efectivo_esperado));
  if (efectivoContado != null) {
    fila("Efectivo contado", formatCurrency(efectivoContado));
    fila("Diferencia", formatCurrency(efectivoContado - corte.efectivo_esperado));
  }
  y += 10;
  doc.text("Firma: ____________________", izq, y);

  doc.save(`corte-${corte.dia}.pdf`);
}

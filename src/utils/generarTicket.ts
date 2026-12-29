import { jsPDF } from "jspdf";
import { METODO_PAGO_LABELS, type MetodoPago } from "../types/venta";
import { formatCurrency, formatFecha } from "./format";

export interface TicketLinea {
  titulo: string;
  cantidad: number;
  precioUnitario: number;
}

export interface TicketDatos {
  folio: string;
  fecha: string;
  total: number;
  metodoPago?: MetodoPago;
  cliente?: string | null;
  lineas: TicketLinea[];
  /** Texto extra, p. ej. "REIMPRESIÓN" o "CANCELADA". */
  leyenda?: string;
}

const ANCHO = 80; // mm, rollo térmico estándar
const MARGEN = 5;
const LINEA = 4; // mm por renglón a 8 pt

const tienda = {
  nombre: import.meta.env.VITE_TIENDA_NOMBRE || "LIBRERÍA POS",
  direccion: import.meta.env.VITE_TIENDA_DIRECCION || "",
  rfc: import.meta.env.VITE_TIENDA_RFC || "",
};

/** Genera el ticket en PDF. La altura se ajusta al número de artículos. */
export function generarTicket(datos: TicketDatos): void {
  // Documento de medida provisional solo para calcular saltos de línea.
  const medir = new jsPDF({ unit: "mm", format: [ANCHO, 100] });
  medir.setFontSize(8);
  const anchoTexto = ANCHO - MARGEN * 2;
  const titulos = datos.lineas.map(
    (l) => medir.splitTextToSize(l.titulo || "—", anchoTexto) as string[]
  );

  const renglonesLineas = titulos.reduce((acc, t) => acc + t.length + 1.5, 0);
  const alto = Math.max(90, 60 + renglonesLineas * LINEA + (datos.cliente ? LINEA : 0));

  const doc = new jsPDF({ unit: "mm", format: [ANCHO, alto] });
  const centro = ANCHO / 2;
  let y = 10;

  doc.setFontSize(12);
  doc.text(tienda.nombre, centro, y, { align: "center" });
  y += 5;
  doc.setFontSize(8);
  if (tienda.direccion) {
    doc.text(tienda.direccion, centro, y, { align: "center", maxWidth: anchoTexto });
    y += LINEA;
  }
  if (tienda.rfc) {
    doc.text(`RFC: ${tienda.rfc}`, centro, y, { align: "center" });
    y += LINEA;
  }
  if (datos.leyenda) {
    doc.setFontSize(10);
    doc.text(datos.leyenda, centro, y + 1, { align: "center" });
    doc.setFontSize(8);
    y += LINEA + 1;
  }

  y += 2;
  doc.text(`Folio: ${datos.folio}`, MARGEN, y);
  doc.text(formatFecha(datos.fecha), ANCHO - MARGEN, y, { align: "right" });
  y += LINEA;
  if (datos.cliente) {
    doc.text(`Cliente: ${datos.cliente}`, MARGEN, y, { maxWidth: anchoTexto });
    y += LINEA;
  }

  const separador = () => {
    doc.setLineDashPattern([1, 1], 0);
    doc.line(MARGEN, y, ANCHO - MARGEN, y);
    y += LINEA;
  };
  separador();

  datos.lineas.forEach((l, i) => {
    doc.text(titulos[i], MARGEN, y);
    y += titulos[i].length * LINEA;
    doc.text(`${l.cantidad} x ${formatCurrency(l.precioUnitario)}`, MARGEN + 2, y);
    doc.text(formatCurrency(l.precioUnitario * l.cantidad), ANCHO - MARGEN, y, {
      align: "right",
    });
    y += LINEA * 1.5;
  });

  separador();
  doc.setFontSize(11);
  doc.text("TOTAL", MARGEN, y + 1);
  doc.text(formatCurrency(datos.total), ANCHO - MARGEN, y + 1, { align: "right" });
  y += LINEA + 2;
  doc.setFontSize(8);
  if (datos.metodoPago) {
    doc.text(`Pago: ${METODO_PAGO_LABELS[datos.metodoPago]}`, MARGEN, y);
    y += LINEA;
  }

  y += LINEA;
  doc.text("Gracias por su compra", centro, y, { align: "center" });

  doc.save(`ticket-${datos.folio}.pdf`);
}

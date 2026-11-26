export interface VentaItem {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export type MetodoPago =
  | "efectivo"
  | "tarjeta"
  | "transferencia"
  | "vales"
  | "otro";

export const METODO_PAGO_LABELS: Record<MetodoPago, string> = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
  vales: "Vales",
  otro: "Otro",
};

export type EstadoVenta = "completada" | "cancelada";

export interface Venta {
  id: number;
  folio: string;
  clienteId?: number;
  total: number;
  fecha: string;
  metodoPago: MetodoPago;
  estado: EstadoVenta;
  motivoCancelacion?: string | null;
  requiereFactura?: boolean;
  facturaEstado?: "pendiente" | "timbrada" | "error" | null;
  facturaUuid?: string | null;
  registradaOffline?: boolean;
  items: VentaItem[];
}


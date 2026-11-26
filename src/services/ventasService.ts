import { supabase } from "./supabaseClient";
import type { CartItem } from "../types/carrito";
import type { MetodoPago, Venta } from "../types/venta";
import { rangoAInstantes, type Rango } from "../utils/fechas";

const METODOS: MetodoPago[] = [
  "efectivo",
  "tarjeta",
  "transferencia",
  "vales",
  "otro",
];

function mapMetodoPago(raw: unknown): MetodoPago {
  const s = String(raw ?? "efectivo").toLowerCase();
  return METODOS.includes(s as MetodoPago) ? (s as MetodoPago) : "otro";
}

/** Maps a Supabase `ventas` row to the app `Venta` shape (snake_case → camelCase). */
export function mapVentaFromDb(row: Record<string, unknown>): Venta {
  const id = Number(row.id ?? 0);
  const total = Number(row.total ?? 0);
  const rawFolio = row.folio;
  const folio =
    rawFolio != null && String(rawFolio).trim() !== ""
      ? String(rawFolio)
      : `V-${id}`;

  const fechaRaw = row.fecha ?? row.created_at;
  let fecha = "";
  if (typeof fechaRaw === "string") fecha = fechaRaw;
  else if (fechaRaw instanceof Date) fecha = fechaRaw.toISOString();

  const clienteRaw = row.cliente_id;
  let clienteId: number | undefined;
  if (clienteRaw != null && clienteRaw !== "") {
    const n = Number(clienteRaw);
    if (Number.isFinite(n)) clienteId = n;
  }

  return {
    id,
    folio,
    total,
    fecha,
    metodoPago: mapMetodoPago(row.metodo_pago),
    estado: row.estado === "cancelada" ? "cancelada" : "completada",
    motivoCancelacion: row.motivo_cancelacion != null ? String(row.motivo_cancelacion) : null,
    requiereFactura: row.requiere_factura === true,
    facturaEstado:
      row.factura_estado === "pendiente" || row.factura_estado === "timbrada" || row.factura_estado === "error"
        ? row.factura_estado
        : null,
    facturaUuid: row.factura_uuid != null ? String(row.factura_uuid) : null,
    registradaOffline: row.registrada_offline === true,
    clienteId,
    items: [],
  };
}

export interface PaginaVentas {
  ventas: Venta[];
  /** Total de ventas que cumplen el filtro (no solo las de esta página). */
  total: number;
}

/** Historial paginado (Supabase entrega como máximo 1,000 filas por consulta). */
export async function fetchVentas(
  opciones: { pagina?: number; porPagina?: number; rango?: Rango } = {}
): Promise<PaginaVentas> {
  const pagina = opciones.pagina ?? 0;
  const porPagina = opciones.porPagina ?? 25;
  let query = supabase
    .from("ventas")
    .select("*", { count: "exact" })
    .order("fecha", { ascending: false })
    .range(pagina * porPagina, pagina * porPagina + porPagina - 1);

  if (opciones.rango) {
    const { desde, hasta } = rangoAInstantes(opciones.rango);
    query = query.gte("fecha", desde).lt("fecha", hasta);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error("Error obteniendo ventas:", error);
    throw error;
  }

  return {
    ventas: (data ?? []).map((row) => mapVentaFromDb(row as Record<string, unknown>)),
    total: count ?? 0,
  };
}

/** Descarga todas las ventas de un rango en bloques de 1,000 (para exportar). */
export async function fetchTodasLasVentas(rango: Rango): Promise<Venta[]> {
  const todas: Venta[] = [];
  for (let pagina = 0; ; pagina++) {
    const { ventas, total } = await fetchVentas({ pagina, porPagina: 1000, rango });
    todas.push(...ventas);
    if (todas.length >= total || ventas.length === 0) return todas;
  }
}

export type RegistrarVentaOptions = {
  clienteId?: number;
  metodoPago?: MetodoPago;
  /** UUID generado en la caja: reintentos con el mismo id no duplican la venta. */
  idLocal?: string;
  /** Hora real de la venta si se hizo sin conexión. */
  fecha?: string;
  requiereFactura?: boolean;
};

export interface VentaRegistrada {
  ventaId: number;
  folio: string;
  total: number;
  fecha: string;
}

/**
 * Registra la venta con la función SQL `registrar_venta`: una sola transacción
 * que valida stock, toma los precios de la base y descuenta existencias.
 * Solo se envían id y cantidad; el total lo calcula el servidor.
 */
export async function registrarVenta(
  items: Pick<CartItem, "id" | "cantidad">[],
  options?: RegistrarVentaOptions
): Promise<VentaRegistrada> {
  const { data, error } = await supabase.rpc("registrar_venta", {
    p_items: items.map((item) => ({
      producto_id: item.id,
      cantidad: item.cantidad,
    })),
    p_metodo_pago: options?.metodoPago ?? "efectivo",
    p_cliente_id: options?.clienteId ?? null,
    p_id_local: options?.idLocal ?? null,
    p_fecha: options?.fecha ?? null,
    p_requiere_factura: options?.requiereFactura ?? false,
  });

  if (error) throw error;

  const r = data as Record<string, unknown>;
  return {
    ventaId: Number(r.venta_id),
    folio: String(r.folio),
    total: Number(r.total),
    fecha: String(r.fecha),
  };
}

/* ===============================
   DETALLE, CANCELACIÓN Y DEVOLUCIÓN
=================================*/
export interface LineaDetalle {
  productoId: number;
  titulo: string;
  autor: string | null;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  devueltas: number;
}

export interface Devolucion {
  id: number;
  productoId: number;
  cantidad: number;
  monto: number;
  motivo: string | null;
  fecha: string;
}

export interface DetalleVenta {
  venta: Venta;
  cliente: string | null;
  lineas: LineaDetalle[];
  devoluciones: Devolucion[];
}

export async function fetchDetalleVenta(ventaId: number): Promise<DetalleVenta> {
  const [ventaRes, detalleRes, devRes] = await Promise.all([
    supabase.from("ventas").select("*, clientes(nombre, apellido)").eq("id", ventaId).single(),
    supabase
      .from("detalle_ventas")
      .select("producto_id, cantidad, precio_unitario, subtotal, productos(titulo, autor)")
      .eq("venta_id", ventaId)
      .order("id"),
    supabase.from("devoluciones").select("*").eq("venta_id", ventaId).order("fecha"),
  ]);
  if (ventaRes.error) throw ventaRes.error;
  if (detalleRes.error) throw detalleRes.error;
  if (devRes.error) throw devRes.error;

  const devoluciones: Devolucion[] = (devRes.data ?? []).map((d) => ({
    id: Number(d.id),
    productoId: Number(d.producto_id),
    cantidad: Number(d.cantidad),
    monto: Number(d.monto),
    motivo: d.motivo ?? null,
    fecha: String(d.fecha),
  }));
  const devueltasPor = (id: number) =>
    devoluciones.filter((d) => d.productoId === id).reduce((a, d) => a + d.cantidad, 0);

  const row = ventaRes.data as Record<string, unknown>;
  const c = row.clientes as { nombre?: string; apellido?: string | null } | null;

  return {
    venta: mapVentaFromDb(row),
    cliente: c ? [c.nombre, c.apellido].filter(Boolean).join(" ") : null,
    lineas: (detalleRes.data ?? []).map((d) => {
      const prod = (d as { productos?: { titulo?: string; autor?: string | null } | null }).productos;
      return {
        productoId: Number(d.producto_id),
        titulo: prod?.titulo ?? `Producto ${d.producto_id}`,
        autor: prod?.autor ?? null,
        cantidad: Number(d.cantidad),
        precioUnitario: Number(d.precio_unitario),
        subtotal: Number(d.subtotal),
        devueltas: devueltasPor(Number(d.producto_id)),
      };
    }),
    devoluciones,
  };
}

export async function cancelarVenta(ventaId: number, motivo: string): Promise<number> {
  const { data, error } = await supabase.rpc("cancelar_venta", {
    p_venta_id: ventaId,
    p_motivo: motivo,
  });
  if (error) throw error;
  return Number((data as { piezas_regresadas?: number })?.piezas_regresadas ?? 0);
}

export async function devolverArticulos(
  ventaId: number,
  items: { productoId: number; cantidad: number }[],
  motivo: string
): Promise<number> {
  const { data, error } = await supabase.rpc("devolver_articulos", {
    p_venta_id: ventaId,
    p_items: items.map((i) => ({ producto_id: i.productoId, cantidad: i.cantidad })),
    p_motivo: motivo,
  });
  if (error) throw error;
  return Number((data as { monto_devuelto?: number })?.monto_devuelto ?? 0);
}

export async function marcarFactura(
  ventaId: number,
  estado: "pendiente" | "timbrada" | "error",
  uuid?: string
): Promise<void> {
  const { error } = await supabase.rpc("marcar_factura", {
    p_venta_id: ventaId,
    p_estado: estado,
    p_uuid: uuid?.trim() || null,
  });
  if (error) throw error;
}

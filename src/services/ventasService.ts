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
  items: CartItem[],
  options?: RegistrarVentaOptions
): Promise<VentaRegistrada> {
  const { data, error } = await supabase.rpc("registrar_venta", {
    p_items: items.map((item) => ({
      producto_id: item.id,
      cantidad: item.cantidad,
    })),
    p_metodo_pago: options?.metodoPago ?? "efectivo",
    p_cliente_id: options?.clienteId ?? null,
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

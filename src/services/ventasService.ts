import { supabase } from "./supabaseClient";
import type { CartItem } from "../types/carrito";
import type { MetodoPago, Venta } from "../types/venta";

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

export async function fetchVentas(): Promise<Venta[]> {
  const { data, error } = await supabase
    .from("ventas")
    .select("*")
    .order("fecha", { ascending: false });

  if (error) {
    console.error("Error obteniendo ventas:", error);
    throw error;
  }

  return (data ?? []).map((row) =>
    mapVentaFromDb(row as Record<string, unknown>)
  );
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

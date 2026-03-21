import { supabase } from "./supabaseClient";
import type { Producto } from "../types/producto";
import type { MetodoPago, Venta } from "../types/venta";

type CartItem = Producto & { cantidad: number };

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

export async function registrarVenta(
  items: CartItem[],
  total: number,
  options?: RegistrarVentaOptions
): Promise<void> {
  const payload: Record<string, unknown> = {
    total,
    metodo_pago: options?.metodoPago ?? "efectivo",
  };
  // Solo envía cliente si la tabla `ventas` tiene columna `cliente_id` (nullable).
  if (options?.clienteId != null) {
    payload.cliente_id = options.clienteId;
  }

  const { data: venta, error: ventaError } = await supabase
    .from("ventas")
    .insert([payload])
    .select()
    .single();

  if (ventaError) throw ventaError;

  const ventaId = venta.id as number;

  const detalles = items.map((item) => ({
    venta_id: ventaId,
    producto_id: item.id,
    cantidad: item.cantidad,
    precio_unitario: item.precio_venta,
    subtotal: item.precio_venta * item.cantidad,
  }));

  const { error: detalleError } = await supabase
    .from("detalle_ventas")
    .insert(detalles);

  if (detalleError) throw detalleError;

  for (const item of items) {
    const nuevoStock = item.stock - item.cantidad;

    const { error: stockError } = await supabase
      .from("productos")
      .update({ stock: nuevoStock })
      .eq("id", item.id);

    if (stockError) throw stockError;
  }
}

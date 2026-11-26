import { supabase } from "./supabaseClient";
import type { MetodoPago } from "../types/venta";
import { rangoAInstantes, zonaLocal, type Rango } from "../utils/fechas";

export interface TotalPorMetodo {
  metodo: MetodoPago;
  ventas: number;
  total: number;
}

export interface ResumenVentas {
  num_ventas: number;
  total: number;
  devoluciones: number;
  total_neto: number;
  canceladas: number;
  ticket_promedio: number;
  piezas: number;
  por_metodo: TotalPorMetodo[];
  por_dia: { dia: string; ventas: number; total: number }[];
}

export interface LibroVendido {
  producto_id: number;
  titulo: string;
  autor: string | null;
  piezas: number;
  importe: number;
}

export interface StockBajo {
  id: number;
  titulo: string;
  autor: string | null;
  isbn: string | null;
  stock: number;
  stock_minimo: number;
  sugerido_pedir: number;
}

export interface ResumenInventario {
  libros: number;
  piezas: number;
  valor_venta: number;
  valor_costo: number;
  stock_bajo: number;
  agotados: number;
}

export interface CorteCaja {
  dia: string;
  num_ventas: number;
  canceladas: number;
  total: number;
  devoluciones: number;
  efectivo_esperado: number;
  primer_folio: string | null;
  ultimo_folio: string | null;
  por_metodo: TotalPorMetodo[];
  por_cajero: { cajero: string; ventas: number; total: number }[];
}

// PostgREST puede mandar numeric como texto: se normaliza a number.
const num = (v: unknown) => Number(v ?? 0);

export async function fetchResumen(rango: Rango): Promise<ResumenVentas> {
  const { desde, hasta } = rangoAInstantes(rango);
  const { data, error } = await supabase.rpc("reporte_resumen", {
    p_desde: desde,
    p_hasta: hasta,
    p_zona: zonaLocal(),
  });
  if (error) throw error;
  const r = data as Record<string, unknown> & ResumenVentas;
  return {
    num_ventas: num(r.num_ventas),
    total: num(r.total),
    devoluciones: num(r.devoluciones),
    total_neto: num(r.total_neto ?? r.total),
    canceladas: num(r.canceladas),
    ticket_promedio: num(r.ticket_promedio),
    piezas: num(r.piezas),
    por_metodo: (r.por_metodo ?? []).map((m) => ({ ...m, ventas: num(m.ventas), total: num(m.total) })),
    por_dia: (r.por_dia ?? []).map((d) => ({ ...d, ventas: num(d.ventas), total: num(d.total) })),
  };
}

export async function fetchMasVendidos(rango: Rango, limite = 10): Promise<LibroVendido[]> {
  const { desde, hasta } = rangoAInstantes(rango);
  const { data, error } = await supabase.rpc("libros_mas_vendidos", {
    p_desde: desde,
    p_hasta: hasta,
    p_limite: limite,
  });
  if (error) throw error;
  return ((data ?? []) as LibroVendido[]).map((l) => ({
    ...l,
    piezas: num(l.piezas),
    importe: num(l.importe),
  }));
}

export async function fetchStockBajo(): Promise<StockBajo[]> {
  const { data, error } = await supabase.from("productos_stock_bajo").select("*").limit(200);
  if (error) throw error;
  return (data ?? []) as StockBajo[];
}

export async function fetchResumenInventario(): Promise<ResumenInventario> {
  const { data, error } = await supabase.rpc("resumen_inventario");
  if (error) throw error;
  const r = data as Record<string, unknown>;
  return {
    libros: num(r.libros),
    piezas: num(r.piezas),
    valor_venta: num(r.valor_venta),
    valor_costo: num(r.valor_costo),
    stock_bajo: num(r.stock_bajo),
    agotados: num(r.agotados),
  };
}

export async function fetchCorteCaja(dia: string): Promise<CorteCaja> {
  const { data, error } = await supabase.rpc("corte_caja", { p_dia: dia, p_zona: zonaLocal() });
  if (error) throw error;
  const r = data as Record<string, unknown> & CorteCaja;
  return {
    ...r,
    num_ventas: num(r.num_ventas),
    canceladas: num(r.canceladas),
    total: num(r.total),
    devoluciones: num(r.devoluciones),
    efectivo_esperado: num(r.efectivo_esperado),
    por_metodo: (r.por_metodo ?? []).map((m) => ({ ...m, ventas: num(m.ventas), total: num(m.total) })),
    por_cajero: (r.por_cajero ?? []).map((c) => ({ ...c, ventas: num(c.ventas), total: num(c.total) })),
  };
}

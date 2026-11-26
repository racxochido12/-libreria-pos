import { supabase } from "./supabaseClient";
import type { Cliente } from "../types/cliente";

const TABLE_NAME = "clientes";

function mapClienteRow(row: Record<string, unknown>): Cliente {
  return {
    id: Number(row.id),
    nombre: String(row.nombre ?? "").trim(),
    apellido: row.apellido != null ? String(row.apellido) : undefined,
    email: row.email != null ? String(row.email) : undefined,
    telefono: row.telefono != null ? String(row.telefono) : undefined,
    direccion: row.direccion != null ? String(row.direccion) : undefined,
    created_at:
      row.created_at != null
        ? String(row.created_at)
        : row.creadoEn != null
          ? String(row.creadoEn)
          : undefined,
    rfc: row.rfc != null ? String(row.rfc) : null,
    razon_social: row.razon_social != null ? String(row.razon_social) : null,
    regimen_fiscal: row.regimen_fiscal != null ? String(row.regimen_fiscal) : null,
    codigo_postal_fiscal: row.codigo_postal_fiscal != null ? String(row.codigo_postal_fiscal) : null,
    uso_cfdi: row.uso_cfdi != null ? String(row.uso_cfdi) : null,
  };
}

export async function fetchClientes(): Promise<Cliente[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .order("nombre", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((r) => mapClienteRow(r as Record<string, unknown>));
}

export type ClienteInput = Omit<Cliente, "id" | "created_at">;

function payloadCliente(cliente: ClienteInput) {
  return {
    nombre: cliente.nombre.trim(),
    apellido: cliente.apellido?.trim() || null,
    email: cliente.email?.trim() || null,
    telefono: cliente.telefono?.trim() || null,
    direccion: cliente.direccion?.trim() || null,
    rfc: cliente.rfc?.trim().toUpperCase() || null,
    razon_social: cliente.razon_social?.trim().toUpperCase() || null,
    regimen_fiscal: cliente.regimen_fiscal || null,
    codigo_postal_fiscal: cliente.codigo_postal_fiscal?.trim() || null,
    uso_cfdi: cliente.uso_cfdi || null,
  };
}

export async function createCliente(cliente: ClienteInput): Promise<Cliente> {
  const payload = payloadCliente(cliente);

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return mapClienteRow(data as Record<string, unknown>);
}

export async function updateCliente(id: number, cliente: ClienteInput): Promise<Cliente> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(payloadCliente(cliente))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return mapClienteRow(data as Record<string, unknown>);
}

/** Las ventas del cliente se conservan con cliente_id = null. */
export async function deleteCliente(id: number): Promise<void> {
  const { error } = await supabase.from(TABLE_NAME).delete().eq("id", id);
  if (error) throw error;
}

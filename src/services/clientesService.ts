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
  };
}

export async function fetchClientes(): Promise<Cliente[]> {
  const { data, error } = await supabase.from(TABLE_NAME).select("*");
  if (error) throw error;
  return (data ?? []).map((r) => mapClienteRow(r as Record<string, unknown>));
}

export async function createCliente(
  cliente: Omit<Cliente, "id" | "created_at">
): Promise<Cliente> {
  const payload = {
    nombre: cliente.nombre.trim(),
    apellido: cliente.apellido?.trim() || null,
    email: cliente.email?.trim() || null,
    telefono: cliente.telefono?.trim() || null,
    direccion: cliente.direccion?.trim() || null,
  };

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return mapClienteRow(data as Record<string, unknown>);
}

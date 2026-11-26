import { supabase } from "./supabaseClient";
import type { Producto } from "../types/producto";

const TABLE_NAME = "productos";

/** ISBN y código vacíos se guardan como null: la base exige que sean únicos. */
function limpiarCodigos<T extends Partial<Producto>>(p: T): T {
  const out = { ...p };
  if (out.isbn !== undefined) out.isbn = (out.isbn?.trim() || null) as T["isbn"];
  if (out.codigo_barras !== undefined)
    out.codigo_barras = (out.codigo_barras?.trim() || null) as T["codigo_barras"];
  return out;
}

/* ===============================
   OBTENER TODOS LOS PRODUCTOS
=================================*/
export async function fetchProductos(): Promise<Producto[]> {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error("Error al obtener productos:", error);
    throw error;
  }

  return data ?? [];
}

/* ===============================
   CREAR PRODUCTO
=================================*/
export async function createProducto(
  producto: Omit<Producto, "id">
): Promise<Producto> {

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([limpiarCodigos(producto)])
    .select()
    .single();

  if (error) {
    console.error("Error al crear producto:", error);
    throw error;
  }

  return data as Producto;
}

/* ===============================
   ACTUALIZAR PRODUCTO
=================================*/
export async function updateProducto(
  id: number,
  producto: Partial<Omit<Producto, "id">>   
): Promise<Producto> {

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update(limpiarCodigos(producto))
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Error al actualizar producto:", error);
    throw error;
  }

  return data as Producto;
}

/* ===============================
   ELIMINAR PRODUCTO
=================================*/
export async function deleteProducto(id: number): Promise<void> {

  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error al eliminar producto:", error);
    throw error;
  }

}
import { supabase } from "./supabaseClient";
import type { Producto } from "../types/producto";

const TABLE_NAME = "productos";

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
    return [];
  }

  return (data ?? []);
}

/* ===============================
   CREAR PRODUCTO
=================================*/
export async function createProducto(
  producto: Omit<Producto, "id">
): Promise<Producto> {

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert([producto])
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
    .update(producto)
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
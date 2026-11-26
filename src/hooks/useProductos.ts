import type { Producto } from "../types/producto";
import { fetchProductos } from "../services/productosService";
import { useConsulta } from "./useConsulta";

export function useProductos(opciones: { incluirInactivos?: boolean } = {}) {
  const incluir = Boolean(opciones.incluirInactivos);
  const { data, ...resto } = useConsulta<Producto[]>(
    () => fetchProductos({ incluirInactivos: incluir }),
    [],
    [incluir]
  );
  return { productos: data, ...resto };
}

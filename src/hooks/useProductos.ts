import { useMemo } from "react";
import type { Producto } from "../types/producto";
import { fetchProductos } from "../services/productosService";
import { useConsulta } from "./useConsulta";
import { leer, guardar } from "../offline/almacen";
import { esErrorDeRed } from "../offline/red";
import { piezasPendientes } from "../offline/cola";
import { useCola } from "../offline/useCola";

const CACHE = "pos.cache-productos.v1";

interface Resultado {
  productos: Producto[];
  desdeCache: boolean;
}

/**
 * Catálogo de productos. Sin conexión usa la última copia guardada.
 * En ambos casos resta las piezas de ventas que aún no llegan a la base.
 */
export function useProductos(opciones: { incluirInactivos?: boolean } = {}) {
  const incluir = Boolean(opciones.incluirInactivos);
  const { pendientes, version } = useCola();

  const { data, ...resto } = useConsulta<Resultado>(
    async () => {
      try {
        const productos = await fetchProductos({ incluirInactivos: incluir });
        if (!incluir) guardar(CACHE, productos);
        return { productos, desdeCache: false };
      } catch (e) {
        const cache = leer<Producto[] | null>(CACHE, null);
        if (!incluir && cache && esErrorDeRed(e)) return { productos: cache, desdeCache: true };
        throw e;
      }
    },
    { productos: [], desdeCache: false },
    [incluir, version]
  );

  const productos = useMemo(() => {
    const comprometidas = piezasPendientes(pendientes);
    if (comprometidas.size === 0) return data.productos;
    return data.productos.map((p) =>
      comprometidas.has(p.id)
        ? { ...p, stock: Math.max(0, p.stock - (comprometidas.get(p.id) ?? 0)) }
        : p
    );
  }, [data.productos, pendientes]);

  return { productos, desdeCache: data.desdeCache, ...resto };
}

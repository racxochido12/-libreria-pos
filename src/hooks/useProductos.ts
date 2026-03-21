import { useCallback, useEffect, useState } from "react";
import type { Producto } from "../types/producto";
import { fetchProductos } from "../services/productosService";

export function useProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    return fetchProductos()
      .then((data) => {
        setProductos(data);
      })
      .catch((err) => {
        setError(err as Error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchProductos()
      .then((data) => {
        if (isMounted) setProductos(data);
      })
      .catch((err) => {
        if (isMounted) setError(err as Error);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { productos, loading, error, refetch };
}

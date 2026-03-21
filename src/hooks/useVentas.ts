import { useCallback, useEffect, useState } from "react";
import type { Venta } from "../types/venta";
import { fetchVentas } from "../services/ventasService";

export function useVentas() {
  const [ventas, setVentas] = useState<Venta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    setError(null);
    return fetchVentas()
      .then((data) => {
        setVentas(data);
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
    fetchVentas()
      .then((data) => {
        if (isMounted) setVentas(data);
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

  return { ventas, loading, error, refetch };
}

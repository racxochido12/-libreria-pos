import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Carga datos asíncronos con estados de carga y error, y un `refetch`.
 * Ignora respuestas que llegan después de desmontar o de una consulta más nueva.
 */
export function useConsulta<T>(cargar: () => Promise<T>, inicial: T, deps: unknown[] = []) {
  const [data, setData] = useState<T>(inicial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const ultima = useRef(0);
  const cargarRef = useRef(cargar);
  useEffect(() => {
    cargarRef.current = cargar;
  });

  const refetch = useCallback(async () => {
    const id = ++ultima.current;
    setLoading(true);
    setError(null);
    try {
      const r = await cargarRef.current();
      if (id === ultima.current) setData(r);
    } catch (e) {
      if (id === ultima.current) setError(e as Error);
    } finally {
      if (id === ultima.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refetch();
    const contador = ultima;
    return () => {
      // Invalida la consulta en curso: su respuesta ya no se aplicará.
      contador.current++;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refetch, ...deps]);

  return { data, loading, error, refetch };
}

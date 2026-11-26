import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ColaContext } from "./ColaContext";
import {
  encolar,
  leerCola,
  marcarParaReintento,
  quitar,
  sincronizar,
  type VentaPendiente,
} from "./cola";
import { registrarVenta } from "../services/ventasService";
import { mensajeError } from "../services/errores";
import { useToast } from "../components/ui/useToast";

const CADA_MS = 60_000;

export function ColaProvider({ children }: { children: ReactNode }) {
  const { show } = useToast();
  const [enLinea, setEnLinea] = useState(() => navigator.onLine);
  const [pendientes, setPendientes] = useState<VentaPendiente[]>(() => leerCola());
  const [sincronizando, setSincronizando] = useState(false);
  const [version, setVersion] = useState(0);
  const corriendo = useRef(false);

  const sincronizarAhora = useCallback(async () => {
    if (corriendo.current || leerCola().every((v) => v.error)) return;
    corriendo.current = true;
    setSincronizando(true);
    try {
      const r = await sincronizar(
        (v) =>
          registrarVenta(
            v.items.map((i) => ({ id: i.producto_id, cantidad: i.cantidad })),
            {
              metodoPago: v.metodoPago,
              clienteId: v.clienteId ?? undefined,
              idLocal: v.idLocal,
              fecha: v.fecha,
              requiereFactura: v.requiereFactura,
            }
          ),
        (e) => mensajeError(e, "La base rechazó la venta.")
      );
      if (r.enviadas > 0) setVersion((n) => n + 1);
      if (r.enviadas > 0) show(`${r.enviadas} venta(s) sin conexión se registraron.`, "success");
      if (r.conError > 0)
        show(`${r.conError} venta(s) pendientes necesitan revisión (vea Ventas).`, "error");
    } finally {
      setPendientes(leerCola());
      corriendo.current = false;
      setSincronizando(false);
    }
  }, [show]);

  useEffect(() => {
    const online = () => {
      setEnLinea(true);
      void sincronizarAhora();
    };
    const offline = () => setEnLinea(false);
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    // Otra pestaña modificó la cola.
    const storage = (e: StorageEvent) => {
      if (e.key?.startsWith("pos.cola-ventas")) setPendientes(leerCola());
    };
    window.addEventListener("storage", storage);
    const t = window.setInterval(() => {
      if (navigator.onLine) void sincronizarAhora();
    }, CADA_MS);
    if (navigator.onLine) void sincronizarAhora();
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("storage", storage);
      window.clearInterval(t);
    };
  }, [sincronizarAhora]);

  const value = useMemo(
    () => ({
      enLinea,
      pendientes,
      sincronizando,
      version,
      agregar: (v: Omit<VentaPendiente, "intentos">) => setPendientes(encolar(v)),
      sincronizarAhora,
      reintentar: (id: string) => {
        setPendientes(marcarParaReintento(id));
        void sincronizarAhora();
      },
      descartar: (id: string) => setPendientes(quitar(id)),
    }),
    [enLinea, pendientes, sincronizando, version, sincronizarAhora]
  );

  return <ColaContext.Provider value={value}>{children}</ColaContext.Provider>;
}

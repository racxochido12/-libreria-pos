import type { MetodoPago } from "../types/venta";
import { leer, guardar } from "./almacen";
import { esErrorDeRed } from "./red";

export interface VentaPendiente {
  idLocal: string;
  fecha: string;
  metodoPago: MetodoPago;
  clienteId: number | null;
  requiereFactura: boolean;
  items: { producto_id: number; cantidad: number; titulo: string; precio: number }[];
  total: number;
  intentos: number;
  /** Mensaje si la base la rechazó (p. ej. stock insuficiente). Requiere revisión. */
  error?: string;
}

const CLAVE = "pos.cola-ventas.v1";

export const leerCola = (): VentaPendiente[] => leer<VentaPendiente[]>(CLAVE, []);

export function guardarCola(cola: VentaPendiente[]): void {
  if (!guardar(CLAVE, cola)) {
    console.error("No se pudo guardar la cola de ventas en este navegador.");
  }
}

export function encolar(venta: Omit<VentaPendiente, "intentos">): VentaPendiente[] {
  const cola = leerCola().filter((v) => v.idLocal !== venta.idLocal);
  cola.push({ ...venta, intentos: 0 });
  guardarCola(cola);
  return cola;
}

export function quitar(idLocal: string): VentaPendiente[] {
  const cola = leerCola().filter((v) => v.idLocal !== idLocal);
  guardarCola(cola);
  return cola;
}

/** Piezas comprometidas en ventas que aún no llegan a la base, por producto. */
export function piezasPendientes(cola: VentaPendiente[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const v of cola) for (const i of v.items) m.set(i.producto_id, (m.get(i.producto_id) ?? 0) + i.cantidad);
  return m;
}

export type Enviar = (v: VentaPendiente) => Promise<unknown>;

export interface ResultadoSync {
  enviadas: number;
  conError: number;
  sinRed: boolean;
}

/**
 * Envía en orden las ventas pendientes sin error. Se detiene al primer fallo
 * de red; un rechazo de la base marca la venta con error y sigue con la próxima.
 */
export async function sincronizar(enviar: Enviar, mensaje: (e: unknown) => string): Promise<ResultadoSync> {
  const res: ResultadoSync = { enviadas: 0, conError: 0, sinRed: false };
  for (const venta of leerCola()) {
    if (venta.error) continue;
    try {
      await enviar(venta);
      quitar(venta.idLocal);
      res.enviadas++;
    } catch (e) {
      if (esErrorDeRed(e)) {
        res.sinRed = true;
        break;
      }
      const cola = leerCola().map((v) =>
        v.idLocal === venta.idLocal ? { ...v, intentos: v.intentos + 1, error: mensaje(e) } : v
      );
      guardarCola(cola);
      res.conError++;
    }
  }
  return res;
}

/** Quita el error para volver a intentarla en la próxima sincronización. */
export function marcarParaReintento(idLocal: string): VentaPendiente[] {
  const cola = leerCola().map((v) => (v.idLocal === idLocal ? { ...v, error: undefined } : v));
  guardarCola(cola);
  return cola;
}

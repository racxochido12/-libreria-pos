import { createContext } from "react";
import type { VentaPendiente } from "./cola";

export interface ColaState {
  enLinea: boolean;
  pendientes: VentaPendiente[];
  sincronizando: boolean;
  /** Aumenta cada vez que se envían ventas: sirve para recargar existencias. */
  version: number;
  agregar(v: Omit<VentaPendiente, "intentos">): void;
  sincronizarAhora(): Promise<void>;
  reintentar(idLocal: string): void;
  descartar(idLocal: string): void;
}

export const ColaContext = createContext<ColaState | null>(null);

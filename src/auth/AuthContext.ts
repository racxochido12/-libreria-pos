import { createContext } from "react";
import type { Session } from "@supabase/supabase-js";

export type Rol = "admin" | "cajero";

export interface Perfil {
  id: string;
  email: string | null;
  nombre: string | null;
  rol: Rol;
}

export interface AuthState {
  session: Session | null;
  perfil: Perfil | null;
  cargando: boolean;
  esAdmin: boolean;
  iniciarSesion(email: string, password: string): Promise<void>;
  cerrarSesion(): Promise<void>;
}

export const AuthContext = createContext<AuthState | null>(null);

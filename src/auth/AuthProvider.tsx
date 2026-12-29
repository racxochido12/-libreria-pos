import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabaseClient";
import { AuthContext, type Perfil } from "./AuthContext";
import { guardar, leer } from "../offline/almacen";
import { esErrorDeRed } from "../offline/red";

const CACHE_PERFIL = "pos.cache-perfil.v1";

async function cargarPerfil(session: Session): Promise<Perfil> {
  const { data, error } = await supabase
    .from("perfiles")
    .select("id, email, nombre, rol")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error) throw error;
  // Si la migración aún no creó el perfil, se trata como cajero (mínimo privilegio).
  return (
    (data as Perfil | null) ?? {
      id: session.user.id,
      email: session.user.email ?? null,
      nombre: null,
      rol: "cajero",
    }
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;

    const aplicar = async (s: Session | null) => {
      if (!activo) return;
      setSession(s);
      if (!s) {
        setPerfil(null);
        setCargando(false);
        return;
      }
      try {
        const p = await cargarPerfil(s);
        guardar(CACHE_PERFIL, p);
        if (activo) setPerfil(p);
      } catch (e) {
        // Sin conexión: se usa el último perfil conocido de este mismo usuario.
        const cache = leer<Perfil | null>(CACHE_PERFIL, null);
        if (esErrorDeRed(e) && cache?.id === s.user.id) {
          if (activo) setPerfil(cache);
        } else {
          console.error("No se pudo cargar el perfil", e);
          if (activo) setPerfil(null);
        }
      } finally {
        if (activo) setCargando(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => aplicar(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, s) => {
      // Diferido: no se deben hacer consultas dentro del callback de Supabase.
      setTimeout(() => void aplicar(s), 0);
    });

    return () => {
      activo = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const iniciarSesion = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const cerrarSesion = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({
      session,
      perfil,
      cargando,
      esAdmin: perfil?.rol === "admin",
      iniciarSesion,
      cerrarSesion,
    }),
    [session, perfil, cargando, iniciarSesion, cerrarSesion]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

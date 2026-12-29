import { createClient } from "@supabase/supabase-js";
import { normalizarUrlSupabase } from "./configSupabase";

const supabaseUrl = normalizarUrlSupabase(import.meta.env.VITE_SUPABASE_URL);
const supabaseKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey);

if (!supabaseConfigurado) {
  console.error(
    "Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Copie .env.example como .env y complete los valores."
  );
}

// Con valores de relleno el cliente se crea igual y la pantalla de acceso
// muestra el aviso de configuración en lugar de quedar en blanco.
export const supabase = createClient(
  supabaseUrl || "http://localhost:54321",
  supabaseKey || "sin-configurar"
);

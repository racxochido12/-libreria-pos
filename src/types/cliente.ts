/** Aligned with Supabase `clientes` table (snake_case from DB is normalized in service). */
export interface Cliente {
  id: number;
  nombre: string;
  apellido?: string | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  created_at?: string | null;
}


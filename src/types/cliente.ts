/** Aligned with Supabase `clientes` table (snake_case from DB is normalized in service). */
export interface Cliente {
  id: number;
  nombre: string;
  apellido?: string | null;
  email?: string | null;
  telefono?: string | null;
  direccion?: string | null;
  created_at?: string | null;
  /** Datos fiscales para CFDI 4.0 (opcionales). */
  rfc?: string | null;
  razon_social?: string | null;
  regimen_fiscal?: string | null;
  codigo_postal_fiscal?: string | null;
  uso_cfdi?: string | null;
}

export const tieneDatosFiscales = (c: Cliente | null | undefined): boolean =>
  Boolean(c?.rfc && c.razon_social && c.regimen_fiscal && c.codigo_postal_fiscal && c.uso_cfdi);


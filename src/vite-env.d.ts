/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_TIENDA_NOMBRE?: string;
  readonly VITE_TIENDA_DIRECCION?: string;
  readonly VITE_TIENDA_RFC?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

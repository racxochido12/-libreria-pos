export interface Ruta {
  path: string;
  label: string;
}

export const RUTAS: Ruta[] = [
  { path: "/", label: "Dashboard" },
  { path: "/pos", label: "POS" },
  { path: "/inventario", label: "Inventario" },
  { path: "/clientes", label: "Clientes" },
  { path: "/ventas", label: "Ventas" },
  { path: "/reportes", label: "Reportes" },
];

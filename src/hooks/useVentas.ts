import type { Venta } from "../types/venta";
import { fetchVentas } from "../services/ventasService";
import { useConsulta } from "./useConsulta";

export function useVentas() {
  const { data, ...resto } = useConsulta<Venta[]>(fetchVentas, []);
  return { ventas: data, ...resto };
}

import type { Producto } from "./producto";

export type CartItem = Producto & { cantidad: number };

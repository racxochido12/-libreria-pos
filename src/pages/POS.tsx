import { useMemo, useState } from "react";
import type { FC } from "react";

import { useProductos } from "../hooks/useProductos";
import type { Producto } from "../types/producto";
import type { MetodoPago } from "../types/venta";

import { ProductSearch } from "../pos/ProductSearch";
import { ProductList } from "../pos/ProductList";
import { Cart } from "../pos/Cart";
import { CheckoutPanel } from "../pos/CheckoutPanel";
import { CustomerSelect } from "../pos/CustomerSelect";

import {
  registrarVenta,
  type VentaRegistrada,
} from "../services/ventasService";
import { generarTicket } from "../utils/generarTicket";
import { useToast } from "../components/ui/useToast";
import { mensajeError } from "../services/errores";
import type { Cliente } from "../types/cliente";
import type { CartItem } from "../types/carrito";


export const POS: FC = () => {
  const { productos, loading: productosLoading, refetch } = useProductos();
  const { show } = useToast();

  const [search, setSearch] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("efectivo");
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<Cliente | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [customerSelectKey, setCustomerSelectKey] = useState(0);

  const productosFiltrados = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return productos;
    return productos.filter((p) => {
      const titulo = p.titulo?.toLowerCase() ?? "";
      const autor = p.autor?.toLowerCase() ?? "";
      const isbn = p.isbn?.toLowerCase() ?? "";
      const codigo = p.codigo_barras?.toLowerCase() ?? "";
      return (
        titulo.includes(q) ||
        autor.includes(q) ||
        isbn.includes(q) ||
        codigo.includes(q)
      );
    });
  }, [productos, search]);

  const total = cartItems.reduce(
    (acc, item) => acc + Number(item.precio_venta ?? 0) * item.cantidad,
    0
  );

  const handleScan = (codigo: string) => {
    const producto = productos.find(
      (p) => p.isbn === codigo || p.codigo_barras === codigo
    );

    if (!producto) {
      show("No se encontró un producto con ese ISBN o código.", "error");
      return;
    }

    handleAddToCart(producto);
  };

  const handleAddToCart = (producto: Producto) => {
    setCartItems((current) => {
      const existing = current.find((item) => item.id === producto.id);
      const nextQty = existing ? existing.cantidad + 1 : 1;
      const stock = Number(producto.stock ?? 0);
      if (nextQty > stock) {
        show("Stock insuficiente para este producto.", "error");
        return current;
      }

      if (existing) {
        return current.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }

      return [...current, { ...producto, cantidad: 1 }];
    });
  };

  const handleRemoveFromCart = (productoId: number) => {
    setCartItems((current) => current.filter((item) => item.id !== productoId));
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      show("El carrito está vacío.", "error");
      return;
    }

    setCheckoutLoading(true);
    let venta: VentaRegistrada;
    try {
      venta = await registrarVenta(cartItems, {
        clienteId: clienteSeleccionado?.id,
        metodoPago,
      });
    } catch (error) {
      console.error("Error registrando venta", error);
      const msg = mensajeError(
        error,
        "No se pudo completar la venta. Verifique conexión y datos."
      );
      show(
        msg.startsWith("Stock insuficiente")
          ? `${msg}. Se actualizaron las existencias; ajuste el carrito.`
          : msg,
        "error"
      );
      // El stock pudo cambiar en otra caja: se recarga para mostrar el real.
      void refetch();
      setCheckoutLoading(false);
      return;
    }

    // A partir de aquí la venta YA está guardada: pase lo que pase con el
    // ticket, el carrito se limpia para no cobrar dos veces.
    const vendidos = cartItems;
    setCartItems([]);
    setClienteSeleccionado(null);
    setCustomerSelectKey((k) => k + 1);
    setCheckoutLoading(false);

    try {
      generarTicket({
        folio: venta.folio,
        fecha: venta.fecha,
        total: venta.total,
        metodoPago,
        cliente: clienteSeleccionado
          ? [clienteSeleccionado.nombre, clienteSeleccionado.apellido].filter(Boolean).join(" ")
          : null,
        lineas: vendidos.map((i) => ({
          titulo: i.titulo,
          cantidad: i.cantidad,
          precioUnitario: Number(i.precio_venta),
        })),
      });
      show(`Venta ${venta.folio} registrada.`, "success");
    } catch (error) {
      console.error("Error generando ticket", error);
      show(
        `Venta ${venta.folio} guardada, pero no se pudo generar el ticket. Puede reimprimirlo desde Ventas.`,
        "info"
      );
    }

    void refetch();
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Punto de venta
        </h2>
        <p className="text-sm text-slate-500">
          Búsqueda rápida, carrito y cobro
        </p>
      </div>

      <ProductSearch
        onSearch={setSearch}
        onScan={handleScan}
        disabled={productosLoading}
      />

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <ProductList
            productos={productosFiltrados}
            onAddToCart={handleAddToCart}
            loading={productosLoading}
          />
        </div>

        <div className="space-y-4">
          <Cart items={cartItems} onRemove={handleRemoveFromCart} />

          <CheckoutPanel
            total={total}
            onCheckout={handleCheckout}
            loading={checkoutLoading}
            metodoPago={metodoPago}
            onMetodoPagoChange={setMetodoPago}
            customerSlot={
              <CustomerSelect
                key={customerSelectKey}
                onSelect={setClienteSeleccionado}
              />
            }
          />
        </div>
      </div>
    </div>
  );
};

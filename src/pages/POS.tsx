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
import { useToast } from "../components/ui/useToast";
import { mensajeError } from "../services/errores";
import type { Cliente } from "../types/cliente";
import type { CartItem } from "../types/carrito";
import { coincideBusqueda } from "../utils/busqueda";
import { totalCarrito } from "../utils/money";
import { useCola } from "../offline/useCola";
import { esErrorDeRed, nuevoIdLocal } from "../offline/red";
import { tieneDatosFiscales } from "../types/cliente";


export const POS: FC = () => {
  const { productos, loading: productosLoading, refetch, desdeCache } = useProductos();
  const cola = useCola();
  const [requiereFactura, setRequiereFactura] = useState(false);
  const { show } = useToast();

  const [search, setSearch] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [metodoPago, setMetodoPago] = useState<MetodoPago>("efectivo");
  const [clienteSeleccionado, setClienteSeleccionado] =
    useState<Cliente | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [customerSelectKey, setCustomerSelectKey] = useState(0);

  const productosFiltrados = useMemo(
    () =>
      productos.filter((p) =>
        coincideBusqueda(search, [p.titulo, p.autor, p.isbn, p.codigo_barras])
      ),
    [productos, search]
  );

  const total = totalCarrito(cartItems);

  const handleScan = (codigo: string) => {
    const producto = productos.find(
      (p) => p.isbn === codigo || p.codigo_barras === codigo
    );

    if (producto) {
      handleAddToCart(producto);
      return;
    }
    // Enter con texto que no es un código: si la búsqueda deja un solo libro, se agrega.
    if (productosFiltrados.length === 1) {
      handleAddToCart(productosFiltrados[0]);
      return;
    }
    show("No se encontró un producto con ese ISBN o código.", "error");
  };

  const handleCambiarCantidad = (productoId: number, cantidad: number) => {
    const item = cartItems.find((i) => i.id === productoId);
    if (!item) return;
    if (cantidad > Number(item.stock ?? 0)) {
      show(`Solo hay ${item.stock} en existencia.`, "error");
      return;
    }
    setCartItems((current) =>
      current.map((i) => (i.id === productoId ? { ...i, cantidad } : i))
    );
  };

  const handleAddToCart = (producto: Producto) => {
    // La validación va fuera del setState: los updaters deben ser puros
    // (en StrictMode React los ejecuta dos veces y el aviso salía doble).
    const existing = cartItems.find((item) => item.id === producto.id);
    const nextQty = (existing?.cantidad ?? 0) + 1;
    if (nextQty > Number(producto.stock ?? 0)) {
      show("Stock insuficiente para este producto.", "error");
      return;
    }
    setCartItems((current) =>
      current.some((i) => i.id === producto.id)
        ? current.map((i) => (i.id === producto.id ? { ...i, cantidad: nextQty } : i))
        : [...current, { ...producto, cantidad: 1 }]
    );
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
    // Mismo id en el intento en línea y en la cola: si la respuesta se perdió
    // pero la venta sí llegó, al sincronizar la base no la duplica.
    const idLocal = nuevoIdLocal();
    const fecha = new Date().toISOString();
    const facturar = requiereFactura && tieneDatosFiscales(clienteSeleccionado);
    let venta: VentaRegistrada;
    let pendiente = false;
    try {
      if (!cola.enLinea) throw new TypeError("Failed to fetch");
      venta = await registrarVenta(cartItems, {
        clienteId: clienteSeleccionado?.id,
        metodoPago,
        idLocal,
        requiereFactura: facturar,
      });
    } catch (error) {
      if (esErrorDeRed(error)) {
        cola.agregar({
          idLocal,
          fecha,
          metodoPago,
          clienteId: clienteSeleccionado?.id ?? null,
          requiereFactura: facturar,
          items: cartItems.map((i) => ({
            producto_id: i.id,
            cantidad: i.cantidad,
            titulo: i.titulo,
            precio: Number(i.precio_venta),
          })),
          total,
        });
        venta = { ventaId: 0, folio: `PEND-${idLocal.slice(0, 8).toUpperCase()}`, total, fecha };
        pendiente = true;
      } else {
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
    }

    // A partir de aquí la venta YA está guardada: pase lo que pase con el
    // ticket, el carrito se limpia para no cobrar dos veces.
    const vendidos = cartItems;
    setCartItems([]);
    setClienteSeleccionado(null);
    setRequiereFactura(false);
    setCustomerSelectKey((k) => k + 1);
    setCheckoutLoading(false);

    try {
      // jsPDF (~350 KB) se descarga solo al primer cobro.
      const { generarTicket } = await import("../utils/generarTicket");
      generarTicket({
        leyenda: pendiente ? "SIN CONEXIÓN · PENDIENTE" : undefined,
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
      show(
        pendiente
          ? `Sin conexión: la venta se guardó en esta caja y se enviará al volver internet.`
          : `Venta ${venta.folio} registrada.`,
        pendiente ? "info" : "success"
      );
    } catch (error) {
      console.error("Error generando ticket", error);
      show(
        `Venta ${venta.folio} guardada, pero no se pudo generar el ticket. Puede reimprimirlo desde Ventas.`,
        "info"
      );
    }

    if (!pendiente) void refetch();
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

      {desdeCache || !cola.enLinea ? (
        <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          Sin conexión: se muestra el último catálogo guardado. Las ventas se guardan en esta caja y se
          envían solas al volver internet.
        </div>
      ) : null}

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
          <Cart
            items={cartItems}
            onRemove={handleRemoveFromCart}
            onCambiarCantidad={handleCambiarCantidad}
          />

          <CheckoutPanel
            total={total}
            onCheckout={handleCheckout}
            loading={checkoutLoading}
            metodoPago={metodoPago}
            onMetodoPagoChange={setMetodoPago}
            sinConexion={!cola.enLinea}
            factura={{
              marcada: requiereFactura,
              habilitada: tieneDatosFiscales(clienteSeleccionado),
              onChange: setRequiereFactura,
            }}
            customerSlot={
              <CustomerSelect
                key={customerSelectKey}
                onSelect={(c) => {
                  setClienteSeleccionado(c);
                  if (!tieneDatosFiscales(c)) setRequiereFactura(false);
                }}
              />
            }
          />
        </div>
      </div>
    </div>
  );
};

import { useState } from "react";
import { ProductForm } from "../inventory/ProductForm";
import { ProductTable } from "../inventory/ProductTable";
import { useProductos } from "../hooks/useProductos";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../components/ui/useToast";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { borrarODarDeBaja, setProductoActivo } from "../services/productosService";
import { mensajeError } from "../services/errores";
import type { Producto } from "../types/producto";

export function Inventario() {
  const { esAdmin } = useAuth();
  const { show } = useToast();
  const { productos, loading, error, refetch } = useProductos({ incluirInactivos: true });
  const [editando, setEditando] = useState<Producto | null>(null);
  const [porBorrar, setPorBorrar] = useState<Producto | null>(null);
  const [procesando, setProcesando] = useState(false);

  const confirmarBorrado = async () => {
    if (!porBorrar) return;
    setProcesando(true);
    try {
      const r = await borrarODarDeBaja(porBorrar.id);
      show(
        r === "borrado"
          ? `«${porBorrar.titulo}» se borró.`
          : `«${porBorrar.titulo}» tiene ventas: se dio de baja y ya no aparece en el POS.`,
        "success"
      );
      if (editando?.id === porBorrar.id) setEditando(null);
      setPorBorrar(null);
      await refetch();
    } catch (e) {
      show(mensajeError(e, "No se pudo borrar el libro."), "error");
    } finally {
      setProcesando(false);
    }
  };

  const reactivar = async (p: Producto) => {
    try {
      await setProductoActivo(p.id, true);
      show(`«${p.titulo}» vuelve a estar a la venta.`, "success");
      await refetch();
    } catch (e) {
      show(mensajeError(e, "No se pudo reactivar el libro."), "error");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Inventario</h2>
        <p className="text-sm text-slate-500">
          {esAdmin ? "Altas, cambios y existencias" : "Consulta de existencias (solo el administrador edita)"}
        </p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {mensajeError(error, error.message)}
        </div>
      ) : null}

      {esAdmin ? (
        <ProductForm
          key={editando?.id ?? "nuevo"}
          producto={editando}
          onGuardado={async () => {
            setEditando(null);
            await refetch();
          }}
          onCancelar={() => setEditando(null)}
        />
      ) : null}

      <ProductTable
        productos={productos}
        loading={loading}
        puedeEditar={esAdmin}
        onEditar={(p) => {
          setEditando(p);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onBorrar={setPorBorrar}
        onReactivar={(p) => void reactivar(p)}
      />

      <ConfirmDialog
        abierto={porBorrar != null}
        titulo="Borrar libro"
        peligro
        procesando={procesando}
        textoConfirmar="Borrar"
        mensaje={
          <p>
            ¿Borrar <b>{porBorrar?.titulo}</b>? Si ya tiene ventas no se borra: se da de baja para
            conservar el historial y deja de aparecer en el POS.
          </p>
        }
        onConfirmar={() => void confirmarBorrado()}
        onCancelar={() => setPorBorrar(null)}
      />
    </div>
  );
}

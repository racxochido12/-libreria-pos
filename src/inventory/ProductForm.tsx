import type { FC, FormEvent } from "react";
import { useState } from "react";
import type { Producto } from "../types/producto";
import { createProducto, updateProducto } from "../services/productosService";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useToast } from "../components/ui/useToast";
import { mensajeError } from "../services/errores";
import { validarProducto, type ProductFormValues } from "./validacion";

interface ProductFormProps {
  /** Si se pasa, el formulario edita ese libro en lugar de crear uno nuevo. */
  producto?: Producto | null;
  onGuardado?(): void | Promise<void>;
  onCancelar?(): void;
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30";

interface CampoProps {
  name: keyof ProductFormValues;
  label: string;
  requerido?: boolean;
  tipo?: "text" | "money" | "int";
  valor?: string | number | null;
}

const Campo: FC<CampoProps> = ({ name, label, requerido, tipo = "text", valor }) => (
  <label className="block space-y-1">
    <span className="text-xs font-medium text-slate-600">
      {label} {requerido ? <span className="text-red-600">*</span> : null}
    </span>
    <input
      id={`producto-${name}`}
      name={name}
      type={tipo === "text" ? "text" : "number"}
      step={tipo === "money" ? "0.01" : tipo === "int" ? "1" : undefined}
      min={tipo === "text" ? undefined : 0}
      inputMode={tipo === "money" ? "decimal" : tipo === "int" ? "numeric" : undefined}
      defaultValue={valor ?? ""}
      required={requerido}
      autoComplete="off"
      className={inputClass}
    />
  </label>
);

export const ProductForm: FC<ProductFormProps> = ({ producto, onGuardado, onCancelar }) => {
  const { show } = useToast();
  const [saving, setSaving] = useState(false);
  const editando = Boolean(producto);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const texto = (k: string) => String(formData.get(k) ?? "").trim();

    const values: ProductFormValues = {
      titulo: texto("titulo"),
      autor: texto("autor") || null,
      isbn: texto("isbn") || null,
      precio_compra: Number(formData.get("precio_compra") || 0),
      precio_venta: Number(formData.get("precio_venta") || 0),
      stock: Number(formData.get("stock") || 0),
      stock_minimo: Number(formData.get("stock_minimo") || 0),
      codigo_barras: texto("codigo_barras") || null,
    };

    const err = validarProducto(values);
    if (err) {
      show(err, "error");
      return;
    }

    setSaving(true);
    try {
      if (producto) {
        await updateProducto(producto.id, values);
        show("Cambios guardados.", "success");
      } else {
        await createProducto(values);
        show("Producto guardado correctamente.", "success");
        form.reset();
      }
      await onGuardado?.();
    } catch (e) {
      console.error("Error al guardar producto:", e);
      show(mensajeError(e, "No se pudo guardar el producto. Revise los datos."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={editando ? `Editar: ${producto?.titulo}` : "Nuevo libro"}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Campo name="titulo" label="Título" requerido valor={producto?.titulo} />
          <Campo name="autor" label="Autor" valor={producto?.autor} />
          <Campo name="isbn" label="ISBN" valor={producto?.isbn} />
          <Campo name="codigo_barras" label="Código de barras" valor={producto?.codigo_barras} />
          <Campo name="precio_compra" label="Precio compra" tipo="money" valor={producto?.precio_compra} />
          <Campo name="precio_venta" label="Precio venta" tipo="money" requerido valor={producto?.precio_venta} />
          <Campo name="stock" label="Stock" tipo="int" requerido valor={producto?.stock} />
          <Campo name="stock_minimo" label="Stock mínimo" tipo="int" valor={producto?.stock_minimo} />
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Guardando…" : editando ? "Guardar cambios" : "Guardar producto"}
          </Button>
          {editando ? (
            <Button variant="secondary" onClick={onCancelar} disabled={saving}>
              Cancelar
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
};

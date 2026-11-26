import type { FC, FormEvent } from "react";
import { useState } from "react";
import type { Producto } from "../types/producto";
import { createProducto } from "../services/productosService";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useToast } from "../components/ui/useToast";
import { mensajeError } from "../services/errores";

export type ProductFormValues = Omit<Producto, "id">;

interface ProductFormProps {
  initialValues?: Partial<ProductFormValues>;
  onSubmit?(values: ProductFormValues): void | Promise<void>;
}

function validate(values: ProductFormValues): string | null {
  if (!values.titulo?.trim()) return "El título es obligatorio.";
  if (Number(values.precio_venta) <= 0)
    return "El precio de venta debe ser mayor que cero.";
  if (Number(values.stock) < 0) return "El stock no puede ser negativo.";
  if (Number(values.precio_compra) < 0)
    return "El precio de compra no puede ser negativo.";
  return null;
}

export const ProductForm: FC<ProductFormProps> = ({
  initialValues,
  onSubmit,
}) => {
  const { show } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const values: ProductFormValues = {
      titulo: String(formData.get("titulo") ?? "").trim(),
      autor: String(formData.get("autor") ?? "").trim(),
      isbn: String(formData.get("isbn") ?? "").trim(),
      precio_compra: Number(formData.get("precio_compra") ?? 0),
      precio_venta: Number(formData.get("precio_venta") ?? 0),
      stock: Number(formData.get("stock") ?? 0),
      stock_minimo: Number(formData.get("stock_minimo") ?? 0),
      codigo_barras: String(formData.get("codigo_barras") ?? "").trim(),
    };

    const err = validate(values);
    if (err) {
      show(err, "error");
      return;
    }

    setSaving(true);
    try {
      await createProducto(values);
      show("Producto guardado correctamente.", "success");
      await onSubmit?.(values);
      form.reset();
    } catch (e) {
      console.error("Error al crear producto:", e);
      show(mensajeError(e, "No se pudo guardar el producto. Revise los datos."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Nuevo libro">
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Título <span className="text-red-600">*</span>
            </span>
            <input
              name="titulo"
              defaultValue={initialValues?.titulo}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              required
              autoComplete="off"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Autor</span>
            <input
              name="autor"
              defaultValue={initialValues?.autor}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="off"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">ISBN</span>
            <input
              name="isbn"
              defaultValue={initialValues?.isbn}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="off"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Código de barras
            </span>
            <input
              name="codigo_barras"
              defaultValue={initialValues?.codigo_barras}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="off"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Precio compra
            </span>
            <input
              name="precio_compra"
              type="number"
              step="0.01"
              min={0}
              defaultValue={initialValues?.precio_compra}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Precio venta <span className="text-red-600">*</span>
            </span>
            <input
              name="precio_venta"
              type="number"
              step="0.01"
              min={0}
              defaultValue={initialValues?.precio_venta}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              required
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Stock <span className="text-red-600">*</span>
            </span>
            <input
              name="stock"
              type="number"
              min={0}
              defaultValue={initialValues?.stock}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              required
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">
              Stock mínimo
            </span>
            <input
              name="stock_minimo"
              type="number"
              min={0}
              defaultValue={initialValues?.stock_minimo}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar producto"}
          </Button>
        </div>
      </form>
    </Card>
  );
};

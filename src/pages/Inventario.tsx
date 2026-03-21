import { ProductForm } from "../inventory/ProductForm";
import { ProductTable } from "../inventory/ProductTable";
import { useProductos } from "../hooks/useProductos";

export function Inventario() {
  const { productos, loading, error, refetch } = useProductos();

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Inventario
        </h2>
        <p className="text-sm text-slate-500">
          Altas de libros y existencias
        </p>
      </div>

      {error ? (
        <div
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
          role="alert"
        >
          {error.message}
        </div>
      ) : null}

      <ProductForm onSubmit={refetch} />

      <ProductTable productos={productos} loading={loading} />
    </div>
  );
}

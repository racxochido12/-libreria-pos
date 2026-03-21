import type { FC } from "react";
import { CustomerForm } from "../customers/CustomerForm";
import { CustomerTable } from "../customers/CustomerTable";
import { useEffect, useState } from "react";
import { fetchClientes } from "../services/clientesService";
import type { Cliente } from "../types/cliente";

export const Clientes: FC = () => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const cargarClientes = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchClientes();
      setClientes(data);
    } catch (e) {
      setError(e as Error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargarClientes();
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
          Clientes
        </h2>
        <p className="text-sm text-slate-500">
          Registro y consulta de compradores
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

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <CustomerForm onSubmit={cargarClientes} />
        </div>

        <div className="lg:col-span-2">
          {loading ? (
            <div className="h-40 animate-pulse rounded-xl bg-slate-200/80" />
          ) : (
            <CustomerTable clientes={clientes} />
          )}
        </div>
      </div>
    </div>
  );
};

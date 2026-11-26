import { useEffect, useState } from "react";
import { fetchClientes } from "../services/clientesService";
import type { Cliente } from "../types/cliente";
import { guardar, leer } from "../offline/almacen";

const CACHE = "pos.cache-clientes.v1";

interface Props {
  onSelect(cliente: Cliente | null): void;
}

function labelCliente(c: Cliente): string {
  const parts = [c.nombre, c.apellido].filter(Boolean);
  return parts.length ? parts.join(" ") : `Cliente #${c.id}`;
}

export const CustomerSelect = ({ onSelect }: Props) => {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchClientes()
      .then((data) => {
        guardar(CACHE, data);
        if (!cancelled) setClientes(data);
      })
      .catch(() => {
        // Sin conexión: última lista conocida.
        if (!cancelled) setClientes(leer<Cliente[]>(CACHE, []));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <label
        htmlFor="pos-cliente"
        className="mb-1.5 block text-xs font-medium text-slate-600"
      >
        Cliente
      </label>
      <select
        id="pos-cliente"
        disabled={loading}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30 disabled:bg-slate-100"
        onChange={(e) => {
          const id = Number(e.target.value);
          const cliente = clientes.find((c) => c.id === id) ?? null;
          onSelect(cliente);
        }}
        defaultValue=""
      >
        <option value="">
          {loading ? "Cargando…" : "Cliente general (sin registrar)"}
        </option>
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {labelCliente(c)}
          </option>
        ))}
      </select>
    </div>
  );
};

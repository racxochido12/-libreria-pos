import { useState, type FC } from "react";
import { CustomerForm } from "../customers/CustomerForm";
import { CustomerTable } from "../customers/CustomerTable";
import { deleteCliente, fetchClientes } from "../services/clientesService";
import type { Cliente } from "../types/cliente";
import { useConsulta } from "../hooks/useConsulta";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../components/ui/useToast";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { mensajeError } from "../services/errores";

export const Clientes: FC = () => {
  const { esAdmin } = useAuth();
  const { show } = useToast();
  const { data: clientes, loading, error, refetch } = useConsulta<Cliente[]>(fetchClientes, []);
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [porBorrar, setPorBorrar] = useState<Cliente | null>(null);
  const [procesando, setProcesando] = useState(false);

  const confirmarBorrado = async () => {
    if (!porBorrar) return;
    setProcesando(true);
    try {
      await deleteCliente(porBorrar.id);
      show(`Cliente «${porBorrar.nombre}» borrado.`, "success");
      if (editando?.id === porBorrar.id) setEditando(null);
      setPorBorrar(null);
      await refetch();
    } catch (e) {
      show(mensajeError(e, "No se pudo borrar el cliente."), "error");
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">Clientes</h2>
        <p className="text-sm text-slate-500">Registro y consulta de compradores</p>
      </div>

      {error ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900" role="alert">
          {mensajeError(error, error.message)}
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <CustomerForm
            key={editando?.id ?? "nuevo"}
            cliente={editando}
            onSubmit={async () => {
              setEditando(null);
              await refetch();
            }}
            onCancelar={() => setEditando(null)}
          />
        </div>

        <div className="lg:col-span-2">
          {loading && clientes.length === 0 ? (
            <div className="h-40 animate-pulse rounded-xl bg-slate-200/80" />
          ) : (
            <CustomerTable
              clientes={clientes}
              puedeBorrar={esAdmin}
              onEditar={setEditando}
              onBorrar={setPorBorrar}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        abierto={porBorrar != null}
        titulo="Borrar cliente"
        peligro
        procesando={procesando}
        textoConfirmar="Borrar"
        mensaje={
          <p>
            ¿Borrar a <b>{porBorrar?.nombre}</b>? Sus ventas se conservan como «cliente general».
          </p>
        }
        onConfirmar={() => void confirmarBorrado()}
        onCancelar={() => setPorBorrar(null)}
      />
    </div>
  );
};

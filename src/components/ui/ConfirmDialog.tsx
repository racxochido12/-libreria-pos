import type { ReactNode } from "react";
import { Modal } from "./Modal";
import { Button } from "./Button";

interface ConfirmDialogProps {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  textoConfirmar?: string;
  peligro?: boolean;
  procesando?: boolean;
  onConfirmar(): void;
  onCancelar(): void;
}

export function ConfirmDialog({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = "Confirmar",
  peligro = false,
  procesando = false,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  return (
    <Modal
      abierto={abierto}
      titulo={titulo}
      onCerrar={onCancelar}
      pie={
        <>
          <Button variant="secondary" onClick={onCancelar} disabled={procesando}>
            Cancelar
          </Button>
          <Button
            variant={peligro ? "danger" : "primary"}
            onClick={onConfirmar}
            disabled={procesando}
          >
            {procesando ? "Procesando…" : textoConfirmar}
          </Button>
        </>
      }
    >
      {mensaje}
    </Modal>
  );
}

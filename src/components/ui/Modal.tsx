import { useEffect, useRef, type ReactNode } from "react";

interface ModalProps {
  abierto: boolean;
  titulo: string;
  onCerrar(): void;
  children: ReactNode;
  pie?: ReactNode;
  ancho?: "sm" | "lg";
}

/** Ventana modal accesible basada en <dialog> (Esc cierra, foco atrapado). */
export function Modal({ abierto, titulo, onCerrar, children, pie, ancho = "sm" }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(e) => {
        if (e.target === ref.current) onCerrar();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-xl border border-slate-200 p-0 shadow-xl backdrop:bg-slate-900/40 ${
        ancho === "lg" ? "max-w-2xl" : "max-w-md"
      }`}
    >
      {abierto ? (
        <div className="flex max-h-[85vh] flex-col">
          <header className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar"
              className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100"
            >
              ✕
            </button>
          </header>
          <div className="overflow-y-auto px-4 py-4 text-sm text-slate-700">{children}</div>
          {pie ? (
            <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-4 py-3">
              {pie}
            </footer>
          ) : null}
        </div>
      ) : null}
    </dialog>
  );
}

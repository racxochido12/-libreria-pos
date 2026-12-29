import type { FC, FormEvent } from "react";
import { useState } from "react";
import type { Cliente } from "../types/cliente";
import { createCliente, updateCliente } from "../services/clientesService";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { useToast } from "../components/ui/useToast";
import { mensajeError } from "../services/errores";
import { REGIMENES_FISCALES, USOS_CFDI, validarRFC } from "../fiscal/catalogos";

export type CustomerFormValues = Omit<Cliente, "id" | "created_at">;

interface CustomerFormProps {
  /** Si se pasa, el formulario edita ese cliente. */
  cliente?: Cliente | null;
  onSubmit?(): void | Promise<void>;
  onCancelar?(): void;
}

function validateEmail(email: string): string | null {
  if (!email.trim()) return null;
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return ok ? null : "El correo no tiene un formato válido.";
}

export const CustomerForm: FC<CustomerFormProps> = ({
  cliente,
  onSubmit,
  onCancelar,
}) => {
  const initialValues = cliente ?? undefined;
  const { show } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const nombre = String(formData.get("nombre") ?? "").trim();
    const apellido = String(formData.get("apellido") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const telefono = String(formData.get("telefono") ?? "").trim();
    const direccion = String(formData.get("direccion") ?? "").trim();
    const rfc = String(formData.get("rfc") ?? "").trim().toUpperCase();
    const razon_social = String(formData.get("razon_social") ?? "").trim();
    const regimen_fiscal = String(formData.get("regimen_fiscal") ?? "");
    const codigo_postal_fiscal = String(formData.get("codigo_postal_fiscal") ?? "").trim();
    const uso_cfdi = String(formData.get("uso_cfdi") ?? "");

    if (!nombre) {
      show("El nombre es obligatorio.", "error");
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      show(emailErr, "error");
      return;
    }

    const rfcErr = validarRFC(rfc);
    if (rfcErr) {
      show(rfcErr, "error");
      return;
    }
    if (codigo_postal_fiscal && !/^\d{5}$/.test(codigo_postal_fiscal)) {
      show("El código postal fiscal debe tener 5 dígitos.", "error");
      return;
    }

    const values: CustomerFormValues = {
      nombre,
      apellido: apellido || null,
      email: email || null,
      telefono: telefono || null,
      direccion: direccion || null,
      rfc: rfc || null,
      razon_social: razon_social || null,
      regimen_fiscal: regimen_fiscal || null,
      codigo_postal_fiscal: codigo_postal_fiscal || null,
      uso_cfdi: uso_cfdi || null,
    };

    setSaving(true);
    try {
      if (cliente) {
        await updateCliente(cliente.id, values);
        show("Cambios guardados.", "success");
      } else {
        await createCliente(values);
        show("Cliente guardado correctamente.", "success");
        form.reset();
      }
      await onSubmit?.();
    } catch (error) {
      console.error("Error al crear cliente:", error);
      show(mensajeError(error, "No se pudo guardar el cliente."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={cliente ? `Editar: ${cliente.nombre}` : "Nuevo cliente"}>
      <form onSubmit={handleSubmit} className="space-y-3 text-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">
              Nombre <span className="text-red-600">*</span>
            </span>
            <input
              id="cliente-nombre"
              name="nombre"
              defaultValue={initialValues?.nombre}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              required
              autoComplete="name"
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">Apellido</span>
            <input
              id="cliente-apellido"
              name="apellido"
              defaultValue={initialValues?.apellido ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="family-name"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Email</span>
            <input
              id="cliente-email"
              name="email"
              type="email"
              defaultValue={initialValues?.email ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="email"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-600">Teléfono</span>
            <input
              id="cliente-telefono"
              name="telefono"
              type="tel"
              defaultValue={initialValues?.telefono ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="tel"
            />
          </label>

          <label className="block space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600">Dirección</span>
            <textarea
              id="cliente-direccion"
              name="direccion"
              rows={2}
              defaultValue={initialValues?.direccion ?? ""}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30"
              autoComplete="street-address"
            />
          </label>
        </div>


        <details className="rounded-lg border border-slate-200 px-3 py-2" open={Boolean(initialValues?.rfc)}>
          <summary className="cursor-pointer text-xs font-medium text-slate-700">
            Datos fiscales (para facturar)
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">RFC</span>
              <input id="cliente-rfc" name="rfc" defaultValue={initialValues?.rfc ?? ""} maxLength={13}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase shadow-sm" autoComplete="off" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-600">C.P. fiscal</span>
              <input id="cliente-cp" name="codigo_postal_fiscal" defaultValue={initialValues?.codigo_postal_fiscal ?? ""}
                inputMode="numeric" maxLength={5} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm shadow-sm" />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600">Razón social (como en la constancia del SAT)</span>
              <input id="cliente-razon" name="razon_social" defaultValue={initialValues?.razon_social ?? ""}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase shadow-sm" />
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600">Régimen fiscal</span>
              <select id="cliente-regimen" name="regimen_fiscal" defaultValue={initialValues?.regimen_fiscal ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm">
                <option value="">—</option>
                {REGIMENES_FISCALES.map((r) => (
                  <option key={r.clave} value={r.clave}>{r.clave} · {r.nombre}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600">Uso del CFDI</span>
              <select id="cliente-uso" name="uso_cfdi" defaultValue={initialValues?.uso_cfdi ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm">
                <option value="">—</option>
                {USOS_CFDI.map((u) => (
                  <option key={u.clave} value={u.clave}>{u.clave} · {u.nombre}</option>
                ))}
              </select>
            </label>
          </div>
        </details>

        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Guardando…" : cliente ? "Guardar cambios" : "Guardar cliente"}
          </Button>
          {cliente ? (
            <Button variant="secondary" onClick={onCancelar} disabled={saving}>
              Cancelar
            </Button>
          ) : null}
        </div>
      </form>
    </Card>
  );
};

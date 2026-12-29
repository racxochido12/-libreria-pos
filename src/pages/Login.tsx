import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/useAuth";
import { supabaseConfigurado } from "../services/supabaseClient";
import { mensajeErrorLogin } from "../services/configSupabase";
import { Button } from "../components/ui/Button";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2.5 text-base shadow-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-400/30";

export function Login() {
  const { iniciarSesion } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setError(null);
    setEnviando(true);
    try {
      await iniciarSesion(
        String(data.get("email") ?? "").trim(),
        String(data.get("password") ?? "")
      );
    } catch (err) {
      console.error("Error al iniciar sesión", err);
      setError(mensajeErrorLogin(err));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Librería POS</h1>
          <p className="text-sm text-slate-500">Inicie sesión para abrir la caja</p>
        </div>

        {!supabaseConfigurado ? (
          <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Falta configurar Supabase: copie <code>.env.example</code> como <code>.env</code> y complete la URL y la llave.
          </div>
        ) : null}

        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600">Correo</span>
          <input id="login-email" name="email" type="email" required autoComplete="username" className={inputClass} />
        </label>
        <label className="block space-y-1">
          <span className="text-xs font-medium text-slate-600">Contraseña</span>
          <input id="login-password" name="password" type="password" required autoComplete="current-password" className={inputClass} />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-red-700">{error}</p>
        ) : null}

        <Button type="submit" className="w-full" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Button>
        <p className="text-xs text-slate-500">
          Los usuarios se crean en Supabase → Authentication → Users. El primero queda como administrador.
        </p>
      </form>
    </div>
  );
}

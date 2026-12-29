/**
 * Deja solo la dirección base del proyecto: quita espacios, "/" finales y
 * rutas de la API pegadas por error (p. ej. ".../rest/v1/" copiado del panel).
 * Con "/rest/v1" de más, el inicio de sesión va a ".../rest/v1/auth/v1/token"
 * y Supabase responde 404.
 */
export function normalizarUrlSupabase(url: string | undefined | null): string {
  let u = (url ?? "").trim();
  for (let i = 0; i < 3; i++) {
    u = u.replace(/\/+$/, "").replace(/\/(rest|auth|storage|functions|realtime)\/v1$/i, "");
  }
  return u.replace(/\/+$/, "");
}

/** Mensaje para la pantalla de acceso según el error de Supabase Auth. */
export function mensajeErrorLogin(error: unknown): string {
  const e = (error ?? {}) as { status?: number; code?: string; name?: string; message?: string };
  if (e.code === "invalid_credentials" || (e.status === 400 && /invalid login/i.test(e.message ?? ""))) {
    return "Correo o contraseña incorrectos.";
  }
  if (e.code === "email_not_confirmed") {
    return "El usuario no está confirmado. En Supabase → Authentication → Users márquelo como confirmado.";
  }
  if (e.status === 429 || e.code === "over_request_rate_limit") {
    return "Demasiados intentos. Espere un minuto y vuelva a intentar.";
  }
  if (
    e.name === "AuthRetryableFetchError" ||
    e.status === 0 ||
    e.status === 404 ||
    /fetch|network/i.test(e.message ?? "")
  ) {
    return "No se pudo conectar con Supabase. Revise la variable VITE_SUPABASE_URL (debe ser https://<proyecto>.supabase.co, sin /rest/v1) y su conexión a internet.";
  }
  if (e.status === 401 || /api key/i.test(e.message ?? "")) {
    return "La llave de Supabase no es válida. Revise la variable VITE_SUPABASE_ANON_KEY.";
  }
  return "No se pudo iniciar sesión. Intente de nuevo.";
}

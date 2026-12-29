import { describe, expect, it } from "vitest";
import { mensajeErrorLogin, normalizarUrlSupabase } from "./configSupabase";

describe("normalizarUrlSupabase", () => {
  const base = "https://abc123.supabase.co";
  it("quita /rest/v1, /auth/v1, barras y espacios", () => {
    expect(normalizarUrlSupabase(base)).toBe(base);
    expect(normalizarUrlSupabase(`${base}/`)).toBe(base);
    expect(normalizarUrlSupabase(`${base}/rest/v1/`)).toBe(base);
    expect(normalizarUrlSupabase(`  ${base}/rest/v1  `)).toBe(base);
    expect(normalizarUrlSupabase(`${base}/auth/v1`)).toBe(base);
  });
  it("tolera valores vacíos", () => {
    expect(normalizarUrlSupabase(undefined)).toBe("");
  });
});

describe("mensajeErrorLogin", () => {
  it("credenciales incorrectas", () => {
    expect(mensajeErrorLogin({ status: 400, code: "invalid_credentials" })).toMatch(/incorrectos/);
  });
  it("404 o falla de red apuntan a la configuración, no a la contraseña", () => {
    expect(mensajeErrorLogin({ status: 404, message: "Not Found" })).toMatch(/VITE_SUPABASE_URL/);
    expect(mensajeErrorLogin({ name: "AuthRetryableFetchError", status: 0 })).toMatch(/conectar/);
  });
  it("usuario sin confirmar y llave inválida", () => {
    expect(mensajeErrorLogin({ status: 400, code: "email_not_confirmed" })).toMatch(/confirmado/);
    expect(mensajeErrorLogin({ status: 401, message: "Invalid API key" })).toMatch(/VITE_SUPABASE_ANON_KEY/);
  });
});

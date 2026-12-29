/** true si el error es por falta de red (no por una regla de la base). */
export function esErrorDeRed(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const e = (error ?? {}) as { message?: string; code?: string; name?: string };
  if (e.code) return false; // errores de PostgreSQL/PostgREST traen código
  return /failed to fetch|networkerror|load failed|fetch failed|network request failed/i.test(
    `${e.name ?? ""} ${e.message ?? ""}`
  );
}

export function nuevoIdLocal(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Respaldo para navegadores viejos o sitios sin HTTPS.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

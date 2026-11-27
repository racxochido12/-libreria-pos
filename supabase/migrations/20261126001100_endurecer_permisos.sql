-- Ajustes sugeridos por el asesor de seguridad de Supabase.

-- Funciones internas: nadie sin sesión debe poder llamarlas por la API.
-- es_admin() la usan las políticas RLS de usuarios con sesión.
revoke all on function es_admin() from public, anon;
grant execute on function es_admin() to authenticated;
-- La función del trigger solo la usa el trigger de auth.users (PostgreSQL no
-- revisa este permiso al dispararlo).
revoke all on function crear_perfil_nuevo_usuario() from public, anon, authenticated;

-- search_path fijo para que nadie lo pueda sustituir.
alter function _validar_producto_activo() set search_path = public;

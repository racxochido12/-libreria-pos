-- Compatibilidad con bases creadas antes de estas migraciones.
-- La base original de la librería trae, además del esquema del documento de
-- diseño, una tabla propia "usuarios", "ventas.usuario_id" entero, llaves
-- foráneas sin regla de borrado y tablas extra sin RLS. En una base nueva este
-- archivo no hace nada.

-- 1. ventas.usuario_id entero (apuntaba a public.usuarios). Las ventas ahora se
--    ligan al usuario de Supabase Auth (uuid). Si nadie lo usaba, se quita; si
--    tiene datos, se conserva como usuario_legacy_id.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'ventas'
      and column_name = 'usuario_id' and data_type <> 'uuid'
  ) then
    if exists (select 1 from ventas where usuario_id is not null) then
      alter table ventas rename column usuario_id to usuario_legacy_id;
      raise notice 'ventas.usuario_id tenía datos: se conservó como usuario_legacy_id.';
    else
      alter table ventas drop column usuario_id;
    end if;
  end if;
end $$;

-- 2. Llaves foráneas originales sin regla de borrado. Las reemplazan las de la
--    migración de restricciones: cliente borrado -> venta queda sin cliente;
--    venta borrada -> se borra su detalle; producto con ventas -> no se borra.
alter table ventas drop constraint if exists ventas_cliente_id_fkey;
alter table detalle_ventas drop constraint if exists detalle_ventas_venta_id_fkey;
alter table detalle_ventas drop constraint if exists detalle_ventas_producto_id_fkey;

-- 3. Tablas extra de la base original: también con RLS.
do $$
declare t text;
begin
  -- Catálogos que la app puede leer; solo el administrador los modifica.
  foreach t in array array['categorias', 'editoriales'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table %I enable row level security', t);
      execute format('revoke all on %I from anon', t);
      execute format('drop policy if exists %I on %I', t || '_leer', t);
      execute format('create policy %I on %I for select to authenticated using (true)', t || '_leer', t);
      execute format('drop policy if exists %I on %I', t || '_admin', t);
      execute format('create policy %I on %I for all to authenticated using (es_admin()) with check (es_admin())', t || '_admin', t);
    end if;
  end loop;

  -- La app no las usa ("usuarios" guarda contraseñas): cerradas para anon y
  -- usuarios; solo accesibles desde el panel de Supabase.
  foreach t in array array['usuarios', 'movimientos_inventario'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table %I enable row level security', t);
      execute format('revoke all on %I from anon, authenticated', t);
    end if;
  end loop;
end $$;

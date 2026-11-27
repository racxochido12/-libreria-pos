-- Librería POS: todas las migraciones en orden, en un solo archivo.
-- Generado por scripts/combinar-migraciones.sh; no lo edite a mano.
-- Pegue todo en Supabase → SQL Editor → New query y pulse Run.
-- Se puede volver a correr: no borra datos ni duplica nada.


-- =====================================================================
-- 20261126000000_esquema_inicial.sql
-- =====================================================================

-- Esquema base del documento de diseño (sección 6), con las columnas que el
-- código ya usa (clientes.apellido, clientes.created_at).
-- Es idempotente: en una base que ya tiene las tablas no cambia nada.

create table if not exists productos (
  id serial primary key,
  titulo text,
  autor text,
  isbn text,
  codigo_barras text,
  precio_compra numeric,
  precio_venta numeric,
  stock int,
  stock_minimo int
);

create table if not exists clientes (
  id serial primary key,
  nombre text,
  apellido text,
  email text,
  telefono text,
  direccion text,
  created_at timestamp default now()
);
alter table clientes add column if not exists apellido text;
alter table clientes add column if not exists created_at timestamp default now();

create table if not exists ventas (
  id serial primary key,
  total numeric,
  metodo_pago text,
  cliente_id int,
  fecha timestamp default now()
);

create table if not exists detalle_ventas (
  id serial primary key,
  venta_id int,
  producto_id int,
  cantidad int,
  precio_unitario numeric,
  subtotal numeric
);


-- =====================================================================
-- 20261126000100_seguridad_rls.sql
-- =====================================================================

-- Mejora 1: usuarios, roles y Row Level Security.
-- Sin RLS, la llave "anon" (que viaja en el navegador) permite leer y borrar todo.

-- Perfil por usuario de Supabase Auth, con su rol en la tienda.
create table if not exists perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  nombre text,
  rol text not null default 'cajero' check (rol in ('admin', 'cajero')),
  created_at timestamptz not null default now()
);

-- El primer usuario que se registra queda como administrador; los demás, cajeros.
create or replace function crear_perfil_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, rol)
  values (
    new.id,
    new.email,
    case when exists (select 1 from perfiles where rol = 'admin') then 'cajero' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function crear_perfil_nuevo_usuario();

-- Usuarios que ya existían antes de esta migración: todos cajeros...
insert into perfiles (id, email)
select u.id, u.email from auth.users u
on conflict (id) do nothing;
-- ...salvo el más antiguo, que queda como admin si todavía no hay ninguno.
update perfiles set rol = 'admin'
 where id = (select id from perfiles order by created_at, id limit 1)
   and not exists (select 1 from perfiles where rol = 'admin');

create or replace function es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin')
$$;

alter table perfiles enable row level security;
alter table productos enable row level security;
alter table clientes enable row level security;
alter table ventas enable row level security;
alter table detalle_ventas enable row level security;

-- Nadie anónimo entra a ninguna tabla.
revoke all on perfiles, productos, clientes, ventas, detalle_ventas from anon;

drop policy if exists perfiles_leer on perfiles;
create policy perfiles_leer on perfiles for select to authenticated
  using (id = auth.uid() or es_admin());
drop policy if exists perfiles_admin on perfiles;
create policy perfiles_admin on perfiles for update to authenticated
  using (es_admin()) with check (es_admin());

-- Productos: todos los usuarios leen; solo admin da de alta y borra.
drop policy if exists productos_leer on productos;
create policy productos_leer on productos for select to authenticated using (true);
drop policy if exists productos_crear on productos;
create policy productos_crear on productos for insert to authenticated with check (es_admin());
drop policy if exists productos_borrar on productos;
create policy productos_borrar on productos for delete to authenticated using (es_admin());
-- TEMPORAL: el cobro actual descuenta stock desde el navegador.
-- La migración de registrar_venta (mejora 2) la reemplaza por "solo admin".
drop policy if exists productos_actualizar on productos;
create policy productos_actualizar on productos for update to authenticated
  using (true) with check (true);

-- Clientes: cualquier usuario los registra y edita; solo admin los borra.
drop policy if exists clientes_leer on clientes;
create policy clientes_leer on clientes for select to authenticated using (true);
drop policy if exists clientes_crear on clientes;
create policy clientes_crear on clientes for insert to authenticated with check (true);
drop policy if exists clientes_actualizar on clientes;
create policy clientes_actualizar on clientes for update to authenticated using (true) with check (true);
drop policy if exists clientes_borrar on clientes;
create policy clientes_borrar on clientes for delete to authenticated using (es_admin());

-- Ventas: lectura para usuarios. TEMPORAL: inserción directa hasta la mejora 2.
drop policy if exists ventas_leer on ventas;
create policy ventas_leer on ventas for select to authenticated using (true);
drop policy if exists ventas_crear on ventas;
create policy ventas_crear on ventas for insert to authenticated with check (true);

drop policy if exists detalle_leer on detalle_ventas;
create policy detalle_leer on detalle_ventas for select to authenticated using (true);
drop policy if exists detalle_crear on detalle_ventas;
create policy detalle_crear on detalle_ventas for insert to authenticated with check (true);


-- =====================================================================
-- 20261126000150_compatibilidad_esquema_existente.sql
-- =====================================================================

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


-- =====================================================================
-- 20261126000200_registrar_venta.sql
-- =====================================================================

-- Mejora 2: el cobro completo en una sola transacción dentro de PostgreSQL.
-- Antes eran 2 + N peticiones desde el navegador: una falla a la mitad dejaba
-- ventas sin detalle, y el stock se calculaba con datos viejos.

alter table ventas add column if not exists folio text;
alter table ventas add column if not exists usuario_id uuid references auth.users (id);

create or replace function registrar_venta(
  p_items jsonb,
  p_metodo_pago text default 'efectivo',
  p_cliente_id int default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_venta_id int;
  v_total numeric(12, 2) := 0;
  v_fecha timestamptz;
  v_folio text;
  r record;
  v_precio numeric;
  v_titulo text;
begin
  if auth.uid() is null then
    raise exception 'Debe iniciar sesión para vender' using errcode = '42501';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene artículos' using errcode = '22023';
  end if;
  if p_metodo_pago not in ('efectivo', 'tarjeta', 'transferencia', 'vales', 'otro') then
    raise exception 'Método de pago no válido: %', p_metodo_pago using errcode = '22023';
  end if;
  if p_cliente_id is not null and not exists (select 1 from clientes where id = p_cliente_id) then
    raise exception 'El cliente % no existe', p_cliente_id using errcode = '22023';
  end if;

  insert into ventas (total, metodo_pago, cliente_id, usuario_id)
  values (0, p_metodo_pago, p_cliente_id, auth.uid())
  returning id, fecha into v_venta_id, v_fecha;

  -- Se agrupan artículos repetidos y se recorren por id para que dos cajas
  -- bloqueen las filas siempre en el mismo orden (evita interbloqueos).
  for r in
    select (e->>'producto_id')::int as producto_id, sum((e->>'cantidad')::int) as cantidad
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if r.cantidad is null or r.cantidad <= 0 then
      raise exception 'Cantidad no válida para el producto %', r.producto_id using errcode = '22023';
    end if;

    -- Descuento atómico: solo si hay existencias suficientes en este momento.
    update productos
       set stock = stock - r.cantidad
     where id = r.producto_id
       and stock >= r.cantidad
    returning precio_venta, titulo into v_precio, v_titulo;

    if not found then
      select titulo into v_titulo from productos where id = r.producto_id;
      if v_titulo is null then
        raise exception 'El producto % no existe', r.producto_id using errcode = '22023';
      end if;
      raise exception 'Stock insuficiente para «%»', v_titulo using errcode = 'P0001';
    end if;

    -- El precio sale de la base, no de lo que mande el navegador.
    insert into detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
    values (v_venta_id, r.producto_id, r.cantidad, v_precio, round(v_precio * r.cantidad, 2));

    v_total := v_total + round(v_precio * r.cantidad, 2);
  end loop;

  v_folio := 'V-' || lpad(v_venta_id::text, 6, '0');
  update ventas set total = v_total, folio = v_folio where id = v_venta_id;

  return jsonb_build_object(
    'venta_id', v_venta_id,
    'folio', v_folio,
    'total', v_total,
    'fecha', v_fecha
  );
end $$;

revoke all on function registrar_venta(jsonb, text, int) from public, anon;
grant execute on function registrar_venta(jsonb, text, int) to authenticated;

-- Ahora que el cobro pasa por la función, se cierran los permisos temporales.
drop policy if exists ventas_crear on ventas;
drop policy if exists detalle_crear on detalle_ventas;
drop policy if exists productos_actualizar on productos;
create policy productos_actualizar on productos for update to authenticated
  using (es_admin()) with check (es_admin());


-- =====================================================================
-- 20261126000300_restricciones.sql
-- =====================================================================

-- Mejora 3: reglas de integridad en la propia base.
-- La validación del navegador se puede saltar; estas no.
-- Pensada para correr sobre una base con datos: primero corrige valores
-- imposibles y avisa (NOTICE) de lo que no puede arreglar sola.

-- Agrega una restricción solo si no existe (para poder repetir la migración).
create or replace function _agregar_restriccion(p_tabla text, p_nombre text, p_def text)
returns void language plpgsql as $$
begin
  if not exists (select 1 from pg_constraint where conname = p_nombre) then
    execute format('alter table %I add constraint %I %s', p_tabla, p_nombre, p_def);
  end if;
end $$;

-- Convierte timestamp (sin zona) a timestamptz. Supabase guarda now() en UTC.
create or replace function _a_timestamptz(p_tabla text, p_columna text)
returns void language plpgsql as $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = p_tabla and column_name = p_columna
      and data_type = 'timestamp without time zone'
  ) then
    execute format('alter table %I alter column %I type timestamptz using %I at time zone ''UTC''',
                   p_tabla, p_columna, p_columna);
  end if;
end $$;

-- ---------- productos ----------
alter table productos add column if not exists created_at timestamptz default now();
update productos set titulo = '(sin título)' where titulo is null or btrim(titulo) = '';
update productos set isbn = null where btrim(isbn) = '';
update productos set codigo_barras = null where btrim(codigo_barras) = '';
update productos set stock = 0 where stock is null or stock < 0;
update productos set stock_minimo = 0 where stock_minimo is null or stock_minimo < 0;
update productos set precio_compra = 0 where precio_compra is null or precio_compra < 0;
update productos set precio_venta = 0.01 where precio_venta is null or precio_venta <= 0;

alter table productos
  alter column titulo set not null,
  alter column precio_venta type numeric(10, 2),
  alter column precio_venta set not null,
  alter column precio_compra type numeric(10, 2),
  alter column precio_compra set default 0,
  alter column precio_compra set not null,
  alter column stock set default 0,
  alter column stock set not null,
  alter column stock_minimo set default 0,
  alter column stock_minimo set not null;

select _agregar_restriccion('productos', 'productos_precio_venta_positivo', 'check (precio_venta > 0)');
select _agregar_restriccion('productos', 'productos_precio_compra_no_negativo', 'check (precio_compra >= 0)');
select _agregar_restriccion('productos', 'productos_stock_no_negativo', 'check (stock >= 0)');
select _agregar_restriccion('productos', 'productos_stock_minimo_no_negativo', 'check (stock_minimo >= 0)');

-- ISBN y código de barras únicos. Si ya hay repetidos, se avisa y se omite.
do $$ begin
  create unique index if not exists productos_isbn_unico on productos (isbn) where isbn is not null;
exception when unique_violation then
  raise notice 'Hay ISBN repetidos; corríjalos y vuelva a correr la migración: %',
    (select string_agg(isbn, ', ') from (select isbn from productos where isbn is not null group by isbn having count(*) > 1) d);
end $$;
do $$ begin
  create unique index if not exists productos_codigo_barras_unico on productos (codigo_barras) where codigo_barras is not null;
exception when unique_violation then
  raise notice 'Hay códigos de barras repetidos; corríjalos y vuelva a correr la migración.';
end $$;

-- ---------- clientes ----------
update clientes set nombre = '(sin nombre)' where nombre is null or btrim(nombre) = '';
alter table clientes alter column nombre set not null;
select _a_timestamptz('clientes', 'created_at');
alter table clientes alter column created_at set default now();

-- ---------- ventas ----------
select _a_timestamptz('ventas', 'fecha');
update ventas set fecha = now() where fecha is null;
update ventas set total = 0 where total is null;
update ventas set metodo_pago = 'otro'
 where metodo_pago is null or metodo_pago not in ('efectivo', 'tarjeta', 'transferencia', 'vales', 'otro');
update ventas set folio = 'V-' || lpad(id::text, 6, '0') where folio is null;

alter table ventas
  alter column fecha set default now(),
  alter column fecha set not null,
  alter column total type numeric(12, 2),
  alter column total set default 0,
  alter column total set not null,
  alter column metodo_pago set default 'efectivo',
  alter column metodo_pago set not null;

select _agregar_restriccion('ventas', 'ventas_total_no_negativo', 'check (total >= 0)');
select _agregar_restriccion('ventas', 'ventas_metodo_pago_valido',
  'check (metodo_pago in (''efectivo'', ''tarjeta'', ''transferencia'', ''vales'', ''otro''))');
create unique index if not exists ventas_folio_unico on ventas (folio);
create index if not exists ventas_fecha_idx on ventas (fecha desc);

-- ---------- detalle_ventas ----------
alter table detalle_ventas
  alter column precio_unitario type numeric(10, 2),
  alter column subtotal type numeric(12, 2);
select _agregar_restriccion('detalle_ventas', 'detalle_cantidad_positiva', 'check (cantidad > 0) not valid');
create index if not exists detalle_ventas_venta_idx on detalle_ventas (venta_id);
create index if not exists detalle_ventas_producto_idx on detalle_ventas (producto_id);

-- ---------- llaves foráneas ----------
-- Se crean NOT VALID (aplican a filas nuevas de inmediato) y luego se intenta
-- validar las existentes. Si hay filas huérfanas, se avisa en lugar de fallar.
select _agregar_restriccion('ventas', 'ventas_cliente_fk',
  'foreign key (cliente_id) references clientes (id) on delete set null not valid');
select _agregar_restriccion('detalle_ventas', 'detalle_venta_fk',
  'foreign key (venta_id) references ventas (id) on delete cascade not valid');
select _agregar_restriccion('detalle_ventas', 'detalle_producto_fk',
  'foreign key (producto_id) references productos (id) on delete restrict not valid');

do $$
declare c text;
begin
  foreach c in array array['ventas.ventas_cliente_fk', 'detalle_ventas.detalle_venta_fk',
                           'detalle_ventas.detalle_producto_fk', 'detalle_ventas.detalle_cantidad_positiva'] loop
    begin
      execute format('alter table %I validate constraint %I', split_part(c, '.', 1), split_part(c, '.', 2));
    exception when foreign_key_violation or check_violation then
      raise notice 'Hay filas antiguas que no cumplen %; las nuevas sí se validan.', c;
    end;
  end loop;
end $$;

do $$ begin
  if not exists (select 1 from detalle_ventas where venta_id is null or producto_id is null or cantidad is null) then
    alter table detalle_ventas
      alter column venta_id set not null,
      alter column producto_id set not null,
      alter column cantidad set not null,
      alter column precio_unitario set not null,
      alter column subtotal set not null;
  else
    raise notice 'detalle_ventas tiene filas incompletas; no se marcó NOT NULL.';
  end if;
end $$;

drop function _agregar_restriccion(text, text, text);
drop function _a_timestamptz(text, text);


-- =====================================================================
-- 20261126000500_productos_activos.sql
-- =====================================================================

-- Mejora 5: un libro con ventas no se puede borrar (rompería el historial),
-- así que se "da de baja" con activo = false y deja de aparecer en el POS.
alter table productos add column if not exists activo boolean not null default true;
create index if not exists productos_activos_idx on productos (activo) where activo;

-- registrar_venta no debe vender libros dados de baja.
create or replace function _validar_producto_activo()
returns trigger language plpgsql as $$
begin
  if not (select activo from productos where id = new.producto_id) then
    raise exception 'El libro % está dado de baja', new.producto_id using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists detalle_producto_activo on detalle_ventas;
create trigger detalle_producto_activo
  before insert on detalle_ventas
  for each row execute function _validar_producto_activo();


-- =====================================================================
-- 20261126000700_reportes.sql
-- =====================================================================

-- Mejora 7: reportes calculados en la base.
-- Antes el navegador descargaba todas las ventas y sumaba; Supabase entrega
-- máximo 1,000 filas por consulta, así que el total dejaba de crecer.
-- Las funciones son SECURITY INVOKER: respetan RLS del usuario que consulta.

-- Resumen de ventas en un rango [desde, hasta), agrupado por día local.
create or replace function reporte_resumen(
  p_desde timestamptz,
  p_hasta timestamptz,
  p_zona text default 'America/Mexico_City'
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with v as (
    select * from ventas where fecha >= p_desde and fecha < p_hasta
  ), piezas as (
    select coalesce(sum(d.cantidad), 0) as n
    from detalle_ventas d join v on v.id = d.venta_id
  )
  select jsonb_build_object(
    'num_ventas', (select count(*) from v),
    'total', (select coalesce(sum(total), 0) from v),
    'ticket_promedio', (select coalesce(round(avg(total), 2), 0) from v),
    'piezas', (select n from piezas),
    'por_metodo', coalesce((
      select jsonb_agg(jsonb_build_object('metodo', metodo_pago, 'ventas', n, 'total', t) order by t desc)
      from (select metodo_pago, count(*) n, sum(total) t from v group by metodo_pago) m
    ), '[]'::jsonb),
    'por_dia', coalesce((
      select jsonb_agg(jsonb_build_object('dia', dia, 'ventas', n, 'total', t) order by dia)
      from (select (fecha at time zone p_zona)::date dia, count(*) n, sum(total) t from v group by 1) d
    ), '[]'::jsonb)
  )
$$;

create or replace function libros_mas_vendidos(
  p_desde timestamptz,
  p_hasta timestamptz,
  p_limite int default 10
) returns table (producto_id int, titulo text, autor text, piezas bigint, importe numeric)
language sql stable security invoker set search_path = public as $$
  select p.id, p.titulo, p.autor, sum(d.cantidad), sum(d.subtotal)
  from detalle_ventas d
  join ventas v on v.id = d.venta_id
  join productos p on p.id = d.producto_id
  where v.fecha >= p_desde and v.fecha < p_hasta
  group by p.id, p.titulo, p.autor
  order by 4 desc, 5 desc
  limit greatest(p_limite, 1)
$$;

-- Libros activos con existencias en o por debajo del mínimo.
create or replace view productos_stock_bajo with (security_invoker = true) as
  select id, titulo, autor, isbn, stock, stock_minimo, (stock_minimo - stock + 1) as sugerido_pedir
  from productos
  where activo and stock <= stock_minimo
  order by stock, titulo;

create or replace function resumen_inventario()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'libros', count(*),
    'piezas', coalesce(sum(stock), 0),
    'valor_venta', coalesce(sum(stock * precio_venta), 0),
    'valor_costo', coalesce(sum(stock * precio_compra), 0),
    'stock_bajo', count(*) filter (where stock <= stock_minimo),
    'agotados', count(*) filter (where stock = 0)
  )
  from productos where activo
$$;

-- Corte de caja de un día local: totales por método y por cajero.
create or replace function corte_caja(
  p_dia date,
  p_zona text default 'America/Mexico_City'
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with v as (
    select v.*, coalesce(pf.email, 'sin usuario') as cajero
    from ventas v left join perfiles pf on pf.id = v.usuario_id
    where v.fecha >= (p_dia::timestamp at time zone p_zona)
      and v.fecha < ((p_dia + 1)::timestamp at time zone p_zona)
  )
  select jsonb_build_object(
    'dia', p_dia,
    'num_ventas', (select count(*) from v),
    'total', (select coalesce(sum(total), 0) from v),
    'efectivo_esperado', (select coalesce(sum(total), 0) from v where metodo_pago = 'efectivo'),
    'primer_folio', (select folio from v order by fecha limit 1),
    'ultimo_folio', (select folio from v order by fecha desc limit 1),
    'por_metodo', coalesce((
      select jsonb_agg(jsonb_build_object('metodo', metodo_pago, 'ventas', n, 'total', t) order by t desc)
      from (select metodo_pago, count(*) n, sum(total) t from v group by 1) m
    ), '[]'::jsonb),
    'por_cajero', coalesce((
      select jsonb_agg(jsonb_build_object('cajero', cajero, 'ventas', n, 'total', t) order by t desc)
      from (select cajero, count(*) n, sum(total) t from v group by 1) c
    ), '[]'::jsonb)
  )
$$;

revoke all on function reporte_resumen(timestamptz, timestamptz, text) from public, anon;
revoke all on function libros_mas_vendidos(timestamptz, timestamptz, int) from public, anon;
revoke all on function resumen_inventario() from public, anon;
revoke all on function corte_caja(date, text) from public, anon;
grant execute on function reporte_resumen(timestamptz, timestamptz, text) to authenticated;
grant execute on function libros_mas_vendidos(timestamptz, timestamptz, int) to authenticated;
grant execute on function resumen_inventario() to authenticated;
grant execute on function corte_caja(date, text) to authenticated;
revoke all on productos_stock_bajo from anon;
grant select on productos_stock_bajo to authenticated;


-- =====================================================================
-- 20261126000900_cancelaciones_devoluciones.sql
-- =====================================================================

-- Mejora 9: cancelar ventas y devolver artículos, regresando el stock.
-- Nada se borra: la venta queda marcada y cada devolución queda registrada.

alter table ventas add column if not exists estado text not null default 'completada';
alter table ventas add column if not exists cancelada_en timestamptz;
alter table ventas add column if not exists cancelada_por uuid references auth.users (id);
alter table ventas add column if not exists motivo_cancelacion text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ventas_estado_valido') then
    alter table ventas add constraint ventas_estado_valido check (estado in ('completada', 'cancelada'));
  end if;
end $$;

create table if not exists devoluciones (
  id serial primary key,
  venta_id int not null references ventas (id) on delete cascade,
  producto_id int not null references productos (id) on delete restrict,
  cantidad int not null check (cantidad > 0),
  monto numeric(12, 2) not null check (monto >= 0),
  motivo text,
  usuario_id uuid references auth.users (id),
  fecha timestamptz not null default now()
);
create index if not exists devoluciones_venta_idx on devoluciones (venta_id);
create index if not exists devoluciones_fecha_idx on devoluciones (fecha desc);

alter table devoluciones enable row level security;
revoke all on devoluciones from anon;
drop policy if exists devoluciones_leer on devoluciones;
create policy devoluciones_leer on devoluciones for select to authenticated using (true);
-- Sin políticas de insert/update/delete: solo las funciones de abajo escriben.

-- Piezas vendidas y ya devueltas por renglón de una venta.
create or replace function _pendientes_de_devolver(p_venta_id int)
returns table (producto_id int, vendidas bigint, devueltas bigint, precio numeric)
language sql stable set search_path = public as $$
  select d.producto_id, sum(d.cantidad),
         coalesce((select sum(x.cantidad) from devoluciones x
                   where x.venta_id = p_venta_id and x.producto_id = d.producto_id), 0),
         max(d.precio_unitario)
  from detalle_ventas d where d.venta_id = p_venta_id
  group by d.producto_id
$$;

create or replace function cancelar_venta(p_venta_id int, p_motivo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v ventas%rowtype; r record; v_piezas int := 0;
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede cancelar ventas' using errcode = '42501';
  end if;
  if coalesce(btrim(p_motivo), '') = '' then
    raise exception 'Indique el motivo de la cancelación' using errcode = '22023';
  end if;

  select * into v from ventas where id = p_venta_id for update;
  if not found then raise exception 'La venta % no existe', p_venta_id using errcode = '22023'; end if;
  if v.estado = 'cancelada' then raise exception 'La venta % ya estaba cancelada', v.folio using errcode = 'P0001'; end if;

  -- Regresa al inventario lo que no se había devuelto ya.
  for r in select * from _pendientes_de_devolver(p_venta_id) order by producto_id loop
    if r.vendidas - r.devueltas > 0 then
      update productos set stock = stock + (r.vendidas - r.devueltas) where id = r.producto_id;
      v_piezas := v_piezas + (r.vendidas - r.devueltas);
    end if;
  end loop;

  update ventas
     set estado = 'cancelada', cancelada_en = now(), cancelada_por = auth.uid(),
         motivo_cancelacion = btrim(p_motivo)
   where id = p_venta_id;

  return jsonb_build_object('folio', v.folio, 'piezas_regresadas', v_piezas);
end $$;

create or replace function devolver_articulos(p_venta_id int, p_items jsonb, p_motivo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v ventas%rowtype; it record; p record; v_monto numeric(12, 2) := 0;
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede registrar devoluciones' using errcode = '42501';
  end if;
  select * into v from ventas where id = p_venta_id for update;
  if not found then raise exception 'La venta % no existe', p_venta_id using errcode = '22023'; end if;
  if v.estado = 'cancelada' then raise exception 'La venta % está cancelada', v.folio using errcode = 'P0001'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'No hay artículos para devolver' using errcode = '22023';
  end if;

  for it in
    select (e->>'producto_id')::int as producto_id, sum((e->>'cantidad')::int) as cantidad
    from jsonb_array_elements(p_items) e group by 1 order by 1
  loop
    select * into p from _pendientes_de_devolver(p_venta_id) x where x.producto_id = it.producto_id;
    if not found then
      raise exception 'El producto % no está en la venta %', it.producto_id, v.folio using errcode = '22023';
    end if;
    if it.cantidad is null or it.cantidad <= 0 or it.cantidad > p.vendidas - p.devueltas then
      raise exception 'Solo se pueden devolver % piezas del producto %', p.vendidas - p.devueltas, it.producto_id
        using errcode = 'P0001';
    end if;

    insert into devoluciones (venta_id, producto_id, cantidad, monto, motivo, usuario_id)
    values (p_venta_id, it.producto_id, it.cantidad, round(p.precio * it.cantidad, 2), nullif(btrim(p_motivo), ''), auth.uid());
    update productos set stock = stock + it.cantidad where id = it.producto_id;
    v_monto := v_monto + round(p.precio * it.cantidad, 2);
  end loop;

  return jsonb_build_object('folio', v.folio, 'monto_devuelto', v_monto);
end $$;

revoke all on function cancelar_venta(int, text) from public, anon;
revoke all on function devolver_articulos(int, jsonb, text) from public, anon;
revoke all on function _pendientes_de_devolver(int) from public, anon;
grant execute on function cancelar_venta(int, text) to authenticated;
grant execute on function devolver_articulos(int, jsonb, text) to authenticated;
grant execute on function _pendientes_de_devolver(int) to authenticated;

-- ---------- Reportes: sin canceladas y descontando devoluciones ----------
create or replace function reporte_resumen(
  p_desde timestamptz,
  p_hasta timestamptz,
  p_zona text default 'America/Mexico_City'
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with v as (
    select * from ventas where fecha >= p_desde and fecha < p_hasta and estado = 'completada'
  ), dev as (
    select coalesce(sum(monto), 0) as monto, coalesce(sum(cantidad), 0) as piezas
    from devoluciones where fecha >= p_desde and fecha < p_hasta
  ), piezas as (
    select coalesce(sum(d.cantidad), 0) as n
    from detalle_ventas d join v on v.id = d.venta_id
  )
  select jsonb_build_object(
    'num_ventas', (select count(*) from v),
    'total', (select coalesce(sum(total), 0) from v),
    'devoluciones', (select monto from dev),
    'total_neto', (select coalesce(sum(total), 0) from v) - (select monto from dev),
    'canceladas', (select count(*) from ventas where fecha >= p_desde and fecha < p_hasta and estado = 'cancelada'),
    'ticket_promedio', (select coalesce(round(avg(total), 2), 0) from v),
    'piezas', (select n from piezas) - (select piezas from dev),
    'por_metodo', coalesce((
      select jsonb_agg(jsonb_build_object('metodo', metodo_pago, 'ventas', n, 'total', t) order by t desc)
      from (select metodo_pago, count(*) n, sum(total) t from v group by metodo_pago) m
    ), '[]'::jsonb),
    'por_dia', coalesce((
      select jsonb_agg(jsonb_build_object('dia', dia, 'ventas', n, 'total', t) order by dia)
      from (select (fecha at time zone p_zona)::date dia, count(*) n, sum(total) t from v group by 1) d
    ), '[]'::jsonb)
  )
$$;

create or replace function libros_mas_vendidos(
  p_desde timestamptz,
  p_hasta timestamptz,
  p_limite int default 10
) returns table (producto_id int, titulo text, autor text, piezas bigint, importe numeric)
language sql stable security invoker set search_path = public as $$
  with vendidos as (
    select d.producto_id, sum(d.cantidad) as piezas, sum(d.subtotal) as importe
    from detalle_ventas d join ventas v on v.id = d.venta_id
    where v.fecha >= p_desde and v.fecha < p_hasta and v.estado = 'completada'
    group by d.producto_id
  ), devueltos as (
    select x.producto_id, sum(x.cantidad) as piezas, sum(x.monto) as importe
    from devoluciones x join ventas v on v.id = x.venta_id
    where v.fecha >= p_desde and v.fecha < p_hasta and v.estado = 'completada'
    group by x.producto_id
  )
  select p.id, p.titulo, p.autor,
         (s.piezas - coalesce(r.piezas, 0))::bigint,
         s.importe - coalesce(r.importe, 0)
  from vendidos s
  join productos p on p.id = s.producto_id
  left join devueltos r on r.producto_id = s.producto_id
  where s.piezas - coalesce(r.piezas, 0) > 0
  order by 4 desc, 5 desc
  limit greatest(p_limite, 1)
$$;

create or replace function corte_caja(
  p_dia date,
  p_zona text default 'America/Mexico_City'
) returns jsonb
language sql stable security invoker set search_path = public as $$
  with lim as (
    select (p_dia::timestamp at time zone p_zona) as ini, ((p_dia + 1)::timestamp at time zone p_zona) as fin
  ), todas as (
    select v.*, coalesce(pf.email, 'sin usuario') as cajero
    from ventas v left join perfiles pf on pf.id = v.usuario_id, lim
    where v.fecha >= lim.ini and v.fecha < lim.fin
  ), v as (
    select * from todas where estado = 'completada'
  ), dev as (
    -- Devoluciones hechas este día; se reembolsan por el método de la venta original.
    select x.monto, vo.metodo_pago
    from devoluciones x join ventas vo on vo.id = x.venta_id, lim
    where x.fecha >= lim.ini and x.fecha < lim.fin
  )
  select jsonb_build_object(
    'dia', p_dia,
    'num_ventas', (select count(*) from v),
    'canceladas', (select count(*) from todas where estado = 'cancelada'),
    'total', (select coalesce(sum(total), 0) from v),
    'devoluciones', (select coalesce(sum(monto), 0) from dev),
    'efectivo_esperado',
      (select coalesce(sum(total), 0) from v where metodo_pago = 'efectivo')
      - (select coalesce(sum(monto), 0) from dev where metodo_pago = 'efectivo'),
    'primer_folio', (select folio from todas order by fecha limit 1),
    'ultimo_folio', (select folio from todas order by fecha desc limit 1),
    'por_metodo', coalesce((
      select jsonb_agg(jsonb_build_object('metodo', metodo_pago, 'ventas', n, 'total', t) order by t desc)
      from (select metodo_pago, count(*) n, sum(total) t from v group by 1) m
    ), '[]'::jsonb),
    'por_cajero', coalesce((
      select jsonb_agg(jsonb_build_object('cajero', cajero, 'ventas', n, 'total', t) order by t desc)
      from (select cajero, count(*) n, sum(total) t from v group by 1) c
    ), '[]'::jsonb)
  )
$$;


-- =====================================================================
-- 20261126001000_offline_y_facturacion.sql
-- =====================================================================

-- Mejora 10: ventas hechas sin internet y datos para facturación CFDI 4.0.

-- ---------- Ventas sin conexión ----------
-- Cada venta offline lleva un UUID generado en la caja. Si la sincronización
-- se repite (se cortó la red a medio envío), la base devuelve la venta ya
-- registrada en lugar de duplicarla.
alter table ventas add column if not exists id_local uuid;
create unique index if not exists ventas_id_local_unico on ventas (id_local) where id_local is not null;
alter table ventas add column if not exists registrada_offline boolean not null default false;

-- ---------- Datos fiscales (CFDI 4.0) ----------
alter table clientes add column if not exists rfc text;
alter table clientes add column if not exists razon_social text;
alter table clientes add column if not exists regimen_fiscal text;
alter table clientes add column if not exists codigo_postal_fiscal text;
alter table clientes add column if not exists uso_cfdi text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clientes_rfc_formato') then
    alter table clientes add constraint clientes_rfc_formato
      check (rfc is null or rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'clientes_cp_fiscal_formato') then
    alter table clientes add constraint clientes_cp_fiscal_formato
      check (codigo_postal_fiscal is null or codigo_postal_fiscal ~ '^[0-9]{5}$');
  end if;
end $$;

alter table ventas add column if not exists requiere_factura boolean not null default false;
alter table ventas add column if not exists factura_estado text;
alter table ventas add column if not exists factura_uuid text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ventas_factura_estado_valido') then
    alter table ventas add constraint ventas_factura_estado_valido
      check (factura_estado is null or factura_estado in ('pendiente', 'timbrada', 'error'));
  end if;
end $$;

-- ---------- registrar_venta v2 ----------
drop function if exists registrar_venta(jsonb, text, int);

create or replace function registrar_venta(
  p_items jsonb,
  p_metodo_pago text default 'efectivo',
  p_cliente_id int default null,
  p_id_local uuid default null,
  p_fecha timestamptz default null,
  p_requiere_factura boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_venta_id int;
  v_total numeric(12, 2) := 0;
  v_fecha timestamptz;
  v_folio text;
  r record;
  v_precio numeric;
  v_titulo text;
  v_existente ventas%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Debe iniciar sesión para vender' using errcode = '42501';
  end if;

  -- Idempotencia: la misma venta offline enviada dos veces.
  if p_id_local is not null then
    select * into v_existente from ventas where id_local = p_id_local;
    if found then
      return jsonb_build_object('venta_id', v_existente.id, 'folio', v_existente.folio,
        'total', v_existente.total, 'fecha', v_existente.fecha, 'duplicada', true);
    end if;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'La venta no tiene artículos' using errcode = '22023';
  end if;
  if p_metodo_pago not in ('efectivo', 'tarjeta', 'transferencia', 'vales', 'otro') then
    raise exception 'Método de pago no válido: %', p_metodo_pago using errcode = '22023';
  end if;
  if p_cliente_id is not null and not exists (select 1 from clientes where id = p_cliente_id) then
    raise exception 'El cliente % no existe', p_cliente_id using errcode = '22023';
  end if;
  if p_requiere_factura and p_cliente_id is null then
    raise exception 'Para facturar seleccione un cliente con datos fiscales' using errcode = '22023';
  end if;

  -- La hora de una venta offline es la de la caja, pero no se aceptan fechas
  -- futuras ni de hace más de 7 días.
  v_fecha := case
    when p_fecha is null or p_fecha > now() + interval '5 minutes' or p_fecha < now() - interval '7 days' then now()
    else p_fecha
  end;

  insert into ventas (total, metodo_pago, cliente_id, usuario_id, fecha, id_local, registrada_offline,
                      requiere_factura, factura_estado)
  values (0, p_metodo_pago, p_cliente_id, auth.uid(), v_fecha, p_id_local, p_id_local is not null,
          p_requiere_factura, case when p_requiere_factura then 'pendiente' end)
  returning id into v_venta_id;

  for r in
    select (e->>'producto_id')::int as producto_id, sum((e->>'cantidad')::int) as cantidad
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if r.cantidad is null or r.cantidad <= 0 then
      raise exception 'Cantidad no válida para el producto %', r.producto_id using errcode = '22023';
    end if;

    update productos
       set stock = stock - r.cantidad
     where id = r.producto_id
       and stock >= r.cantidad
    returning precio_venta, titulo into v_precio, v_titulo;

    if not found then
      select titulo into v_titulo from productos where id = r.producto_id;
      if v_titulo is null then
        raise exception 'El producto % no existe', r.producto_id using errcode = '22023';
      end if;
      raise exception 'Stock insuficiente para «%»', v_titulo using errcode = 'P0001';
    end if;

    insert into detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
    values (v_venta_id, r.producto_id, r.cantidad, v_precio, round(v_precio * r.cantidad, 2));

    v_total := v_total + round(v_precio * r.cantidad, 2);
  end loop;

  v_folio := 'V-' || lpad(v_venta_id::text, 6, '0');
  update ventas set total = v_total, folio = v_folio where id = v_venta_id;

  return jsonb_build_object('venta_id', v_venta_id, 'folio', v_folio, 'total', v_total,
                            'fecha', v_fecha, 'duplicada', false);
end $$;

revoke all on function registrar_venta(jsonb, text, int, uuid, timestamptz, boolean) from public, anon;
grant execute on function registrar_venta(jsonb, text, int, uuid, timestamptz, boolean) to authenticated;

-- El admin marca la factura como timbrada (con el UUID del SAT) o con error.
create or replace function marcar_factura(p_venta_id int, p_estado text, p_uuid text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then
    raise exception 'Solo un administrador puede actualizar facturas' using errcode = '42501';
  end if;
  if p_estado not in ('pendiente', 'timbrada', 'error') then
    raise exception 'Estado de factura no válido' using errcode = '22023';
  end if;
  if p_estado = 'timbrada' and (p_uuid is null or p_uuid !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
    raise exception 'El folio fiscal (UUID) no tiene el formato correcto' using errcode = '22023';
  end if;
  update ventas set factura_estado = p_estado, factura_uuid = upper(p_uuid), requiere_factura = true
   where id = p_venta_id;
  if not found then raise exception 'La venta % no existe', p_venta_id using errcode = '22023'; end if;
end $$;
revoke all on function marcar_factura(int, text, text) from public, anon;
grant execute on function marcar_factura(int, text, text) to authenticated;


-- =====================================================================
-- 20261126001100_endurecer_permisos.sql
-- =====================================================================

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

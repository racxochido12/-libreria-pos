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

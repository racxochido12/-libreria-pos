-- Prueba de la mejora 1: anónimo no ve nada; el primer usuario es admin.
\set ON_ERROR_STOP 1
insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'admin@test.mx');
insert into auth.users values ('00000000-0000-0000-0000-00000000000c', 'caja@test.mx');
insert into productos (titulo, autor, isbn, codigo_barras, precio_compra, precio_venta, stock, stock_minimo)
values ('Pedro Páramo', 'Juan Rulfo', '9786071606911', '9786071606911', 80, 150, 5, 2);

do $$ begin
  if (select rol from perfiles where email = 'admin@test.mx') <> 'admin' then raise exception 'el primer usuario debe ser admin'; end if;
  if (select rol from perfiles where email = 'caja@test.mx') <> 'cajero' then raise exception 'el segundo usuario debe ser cajero'; end if;
end $$;

-- Anónimo: sin permiso.
set role anon;
do $$ begin
  perform count(*) from productos;
  raise exception 'anon no debería poder leer productos';
exception when insufficient_privilege then null;
end $$;
reset role;

-- Cajero: lee productos, no puede crear ni borrar.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
do $$ begin
  if (select count(*) from productos) <> 1 then raise exception 'el cajero debe ver productos'; end if;
  begin
    insert into productos (titulo, precio_venta, stock) values ('X', 1, 1);
    raise exception 'el cajero no debería crear productos';
  exception when insufficient_privilege then null;
  end;
  delete from productos;
  if (select count(*) from productos) <> 1 then raise exception 'el cajero no debería borrar productos'; end if;
end $$;

-- Admin: sí puede crear.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into productos (titulo, precio_venta, stock) values ('Aura', 120, 3);
delete from productos where titulo = 'Aura';
reset role;

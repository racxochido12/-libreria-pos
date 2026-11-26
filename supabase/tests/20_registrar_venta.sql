-- Prueba de la mejora 2.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);

do $$
declare
  v_id int := (select id from productos where titulo = 'Pedro Páramo');
  res jsonb;
begin
  -- Venta normal: el total sale del precio en la base (150), no del navegador.
  res := registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 2)), 'tarjeta');
  if (res->>'total')::numeric <> 300 then raise exception 'total esperado 300, fue %', res->>'total'; end if;
  if (select stock from productos where id = v_id) <> 3 then raise exception 'el stock debía quedar en 3'; end if;
  if (res->>'folio') not like 'V-%' then raise exception 'falta folio'; end if;
  if (select usuario_id from ventas where id = (res->>'venta_id')::int) is null then raise exception 'falta usuario_id'; end if;

  -- Pedir más de lo que hay: error y no cambia nada.
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 4)), 'efectivo');
    raise exception 'debía fallar por stock';
  exception when raise_exception then
    if sqlerrm not like 'Stock insuficiente%' then raise; end if;
  end;
  if (select stock from productos where id = v_id) <> 3 then raise exception 'el stock no debía cambiar'; end if;
  if (select count(*) from ventas) <> 1 then raise exception 'no debía quedar una venta a medias'; end if;

  -- El cajero ya no puede tocar el stock ni insertar ventas directamente.
  update productos set stock = 999 where id = v_id;
  if (select stock from productos where id = v_id) <> 3 then raise exception 'el cajero no debe editar stock'; end if;
  begin
    insert into ventas (total) values (1);
    raise exception 'el cajero no debe insertar ventas directo';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- Sin sesión no se puede vender.
select set_config('request.jwt.claim.sub', '', false);
do $$ begin
  perform registrar_venta('[{"producto_id":1,"cantidad":1}]', 'efectivo');
  raise exception 'sin sesión debía fallar';
exception when insufficient_privilege then null;
end $$;

-- Prueba de la mejora 10.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
do $$
declare
  v_id int := (select id from productos where titulo = 'Pedro Páramo');
  s0 int := (select stock from productos where titulo = 'Pedro Páramo');
  uid uuid := '11111111-2222-3333-4444-555555555555';
  a jsonb; b jsonb; items jsonb;
begin
  items := jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 1));
  -- Enviar dos veces la misma venta offline no la duplica.
  a := registrar_venta(items, 'efectivo', null, uid, now() - interval '2 hours');
  b := registrar_venta(items, 'efectivo', null, uid, now() - interval '2 hours');
  if a->>'venta_id' <> b->>'venta_id' or (b->>'duplicada')::boolean is not true then raise exception 'duplicó: % %', a, b; end if;
  if (select stock from productos where id = v_id) <> s0 - 1 then raise exception 'descontó stock dos veces'; end if;
  if (select count(*) from ventas where id_local = uid) <> 1 then raise exception 'más de una fila'; end if;

  -- Conserva la hora de la caja (hace 2 horas), pero no acepta el futuro.
  if (select fecha from ventas where id_local = uid) > now() - interval '1 hour' then raise exception 'perdió la hora offline'; end if;
  a := registrar_venta(items, 'efectivo', null, gen_random_uuid(), now() + interval '3 days');
  if (a->>'fecha')::timestamptz > now() + interval '1 minute' then raise exception 'aceptó fecha futura'; end if;

  -- Facturar exige cliente.
  begin
    perform registrar_venta(items, 'tarjeta', null, null, null, true);
    raise exception 'debía exigir cliente';
  exception when sqlstate '22023' then null;
  end;

  -- RFC con formato inválido se rechaza.
  begin
    insert into clientes (nombre, rfc) values ('Mal', 'ABC123');
    raise exception 'debía rechazar RFC';
  exception when check_violation then null;
  end;
  insert into clientes (nombre, rfc, codigo_postal_fiscal) values ('Ana', 'LOAA800101AB1', '06600');
end $$;
reset role;

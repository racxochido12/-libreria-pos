-- Prueba de la mejora 5.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$
declare v_id int := (select id from productos where titulo = 'Pedro Páramo');
begin
  -- Tiene ventas: borrar debe fallar por la llave foránea.
  begin
    delete from productos where id = v_id;
    raise exception 'no debía poder borrarse un libro con ventas';
  exception when foreign_key_violation then null;
  end;
  update productos set activo = false where id = v_id;
  begin
    perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 1)), 'efectivo');
    raise exception 'no debía venderse un libro dado de baja';
  exception when raise_exception then
    if sqlerrm not like '%dado de baja%' then raise; end if;
  end;
  update productos set activo = true where id = v_id;
end $$;
reset role;

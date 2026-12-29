-- Prueba de la mejora 9.
set role authenticated;
do $$
declare
  v_id int := (select id from productos where titulo = 'Pedro Páramo');
  s0 int; venta jsonb; r jsonb; vid int;
begin
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
  s0 := (select stock from productos where id = v_id);
  venta := registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 2)), 'efectivo');
  vid := (venta->>'venta_id')::int;

  -- El cajero no puede cancelar.
  begin
    perform cancelar_venta(vid, 'error');
    raise exception 'el cajero no debía cancelar';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);

  -- Devolución parcial de 1 pieza: regresa stock y queda registrada.
  r := devolver_articulos(vid, jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 1)), 'dañado');
  if (r->>'monto_devuelto')::numeric <> 150 then raise exception 'monto devuelto: %', r; end if;
  if (select stock from productos where id = v_id) <> s0 - 1 then raise exception 'stock tras devolución'; end if;

  -- No se puede devolver más de lo vendido.
  begin
    perform devolver_articulos(vid, jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 2)));
    raise exception 'debía limitar la devolución';
  exception when raise_exception then
    if sqlerrm not like 'Solo se pueden devolver 1%' then raise; end if;
  end;

  -- Cancelar regresa solo lo que faltaba (1 pieza) y no se cuenta en reportes.
  r := cancelar_venta(vid, 'cliente se arrepintió');
  if (r->>'piezas_regresadas')::int <> 1 then raise exception 'piezas regresadas: %', r; end if;
  if (select stock from productos where id = v_id) <> s0 then raise exception 'stock tras cancelar'; end if;
  if (select estado from ventas where id = vid) <> 'cancelada' then raise exception 'estado'; end if;

  begin
    perform cancelar_venta(vid, 'otra vez');
    raise exception 'no debía cancelarse dos veces';
  exception when raise_exception then
    if sqlerrm not like '%ya estaba cancelada%' then raise; end if;
  end;

  r := reporte_resumen(now() - interval '1 day', now() + interval '1 day');
  if (r->>'canceladas')::int <> 1 then raise exception 'canceladas en resumen: %', r; end if;
  if (r->>'total')::numeric <> 450 then raise exception 'la cancelada no debe sumar: %', r; end if;
end $$;
reset role;

-- Prueba de la mejora 7.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000c', false);
do $$
declare r jsonb; v_id int := (select id from productos where titulo = 'Pedro Páramo');
begin
  perform registrar_venta(jsonb_build_array(jsonb_build_object('producto_id', v_id, 'cantidad', 1)), 'efectivo');
  r := reporte_resumen(now() - interval '1 day', now() + interval '1 day');
  -- 2 ventas: 300 (tarjeta, mejora 2) + 150 (efectivo)
  if (r->>'num_ventas')::int <> 2 or (r->>'total')::numeric <> 450 then raise exception 'resumen incorrecto: %', r; end if;
  if (r->>'piezas')::int <> 3 then raise exception 'piezas incorrectas: %', r; end if;
  if jsonb_array_length(r->'por_metodo') <> 2 then raise exception 'por_metodo: %', r; end if;

  if (select piezas from libros_mas_vendidos(now() - interval '1 day', now() + interval '1 day') limit 1) <> 3 then
    raise exception 'más vendidos incorrecto';
  end if;

  -- Stock 2 con mínimo 2: debe aparecer en stock bajo.
  if not exists (select 1 from productos_stock_bajo where id = v_id) then raise exception 'falta en stock bajo'; end if;

  r := corte_caja((now() at time zone 'America/Mexico_City')::date);
  if (r->>'efectivo_esperado')::numeric <> 150 then raise exception 'corte: %', r; end if;
  if (r->'por_cajero'->0->>'cajero') <> 'caja@test.mx' then raise exception 'corte por cajero: %', r; end if;
end $$;
reset role;

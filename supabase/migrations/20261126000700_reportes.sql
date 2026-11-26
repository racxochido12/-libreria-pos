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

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

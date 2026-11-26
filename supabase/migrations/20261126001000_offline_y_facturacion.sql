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

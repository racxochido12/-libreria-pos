-- Mejora 2: el cobro completo en una sola transacción dentro de PostgreSQL.
-- Antes eran 2 + N peticiones desde el navegador: una falla a la mitad dejaba
-- ventas sin detalle, y el stock se calculaba con datos viejos.

alter table ventas add column if not exists folio text;
alter table ventas add column if not exists usuario_id uuid references auth.users (id);

create or replace function registrar_venta(
  p_items jsonb,
  p_metodo_pago text default 'efectivo',
  p_cliente_id int default null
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
begin
  if auth.uid() is null then
    raise exception 'Debe iniciar sesión para vender' using errcode = '42501';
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

  insert into ventas (total, metodo_pago, cliente_id, usuario_id)
  values (0, p_metodo_pago, p_cliente_id, auth.uid())
  returning id, fecha into v_venta_id, v_fecha;

  -- Se agrupan artículos repetidos y se recorren por id para que dos cajas
  -- bloqueen las filas siempre en el mismo orden (evita interbloqueos).
  for r in
    select (e->>'producto_id')::int as producto_id, sum((e->>'cantidad')::int) as cantidad
    from jsonb_array_elements(p_items) e
    group by 1
    order by 1
  loop
    if r.cantidad is null or r.cantidad <= 0 then
      raise exception 'Cantidad no válida para el producto %', r.producto_id using errcode = '22023';
    end if;

    -- Descuento atómico: solo si hay existencias suficientes en este momento.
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

    -- El precio sale de la base, no de lo que mande el navegador.
    insert into detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal)
    values (v_venta_id, r.producto_id, r.cantidad, v_precio, round(v_precio * r.cantidad, 2));

    v_total := v_total + round(v_precio * r.cantidad, 2);
  end loop;

  v_folio := 'V-' || lpad(v_venta_id::text, 6, '0');
  update ventas set total = v_total, folio = v_folio where id = v_venta_id;

  return jsonb_build_object(
    'venta_id', v_venta_id,
    'folio', v_folio,
    'total', v_total,
    'fecha', v_fecha
  );
end $$;

revoke all on function registrar_venta(jsonb, text, int) from public, anon;
grant execute on function registrar_venta(jsonb, text, int) to authenticated;

-- Ahora que el cobro pasa por la función, se cierran los permisos temporales.
drop policy if exists ventas_crear on ventas;
drop policy if exists detalle_crear on detalle_ventas;
drop policy if exists productos_actualizar on productos;
create policy productos_actualizar on productos for update to authenticated
  using (es_admin()) with check (es_admin());

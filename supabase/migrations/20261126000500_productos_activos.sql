-- Mejora 5: un libro con ventas no se puede borrar (rompería el historial),
-- así que se "da de baja" con activo = false y deja de aparecer en el POS.
alter table productos add column if not exists activo boolean not null default true;
create index if not exists productos_activos_idx on productos (activo) where activo;

-- registrar_venta no debe vender libros dados de baja.
create or replace function _validar_producto_activo()
returns trigger language plpgsql as $$
begin
  if not (select activo from productos where id = new.producto_id) then
    raise exception 'El libro % está dado de baja', new.producto_id using errcode = 'P0001';
  end if;
  return new;
end $$;

drop trigger if exists detalle_producto_activo on detalle_ventas;
create trigger detalle_producto_activo
  before insert on detalle_ventas
  for each row execute function _validar_producto_activo();

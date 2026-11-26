-- Mejora 1: usuarios, roles y Row Level Security.
-- Sin RLS, la llave "anon" (que viaja en el navegador) permite leer y borrar todo.

-- Perfil por usuario de Supabase Auth, con su rol en la tienda.
create table if not exists perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  nombre text,
  rol text not null default 'cajero' check (rol in ('admin', 'cajero')),
  created_at timestamptz not null default now()
);

-- El primer usuario que se registra queda como administrador; los demás, cajeros.
create or replace function crear_perfil_nuevo_usuario()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id, email, rol)
  values (
    new.id,
    new.email,
    case when exists (select 1 from perfiles where rol = 'admin') then 'cajero' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function crear_perfil_nuevo_usuario();

-- Usuarios que ya existían antes de esta migración: todos cajeros...
insert into perfiles (id, email)
select u.id, u.email from auth.users u
on conflict (id) do nothing;
-- ...salvo el más antiguo, que queda como admin si todavía no hay ninguno.
update perfiles set rol = 'admin'
 where id = (select id from perfiles order by created_at, id limit 1)
   and not exists (select 1 from perfiles where rol = 'admin');

create or replace function es_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin')
$$;

alter table perfiles enable row level security;
alter table productos enable row level security;
alter table clientes enable row level security;
alter table ventas enable row level security;
alter table detalle_ventas enable row level security;

-- Nadie anónimo entra a ninguna tabla.
revoke all on perfiles, productos, clientes, ventas, detalle_ventas from anon;

drop policy if exists perfiles_leer on perfiles;
create policy perfiles_leer on perfiles for select to authenticated
  using (id = auth.uid() or es_admin());
drop policy if exists perfiles_admin on perfiles;
create policy perfiles_admin on perfiles for update to authenticated
  using (es_admin()) with check (es_admin());

-- Productos: todos los usuarios leen; solo admin da de alta y borra.
drop policy if exists productos_leer on productos;
create policy productos_leer on productos for select to authenticated using (true);
drop policy if exists productos_crear on productos;
create policy productos_crear on productos for insert to authenticated with check (es_admin());
drop policy if exists productos_borrar on productos;
create policy productos_borrar on productos for delete to authenticated using (es_admin());
-- TEMPORAL: el cobro actual descuenta stock desde el navegador.
-- La migración de registrar_venta (mejora 2) la reemplaza por "solo admin".
drop policy if exists productos_actualizar on productos;
create policy productos_actualizar on productos for update to authenticated
  using (true) with check (true);

-- Clientes: cualquier usuario los registra y edita; solo admin los borra.
drop policy if exists clientes_leer on clientes;
create policy clientes_leer on clientes for select to authenticated using (true);
drop policy if exists clientes_crear on clientes;
create policy clientes_crear on clientes for insert to authenticated with check (true);
drop policy if exists clientes_actualizar on clientes;
create policy clientes_actualizar on clientes for update to authenticated using (true) with check (true);
drop policy if exists clientes_borrar on clientes;
create policy clientes_borrar on clientes for delete to authenticated using (es_admin());

-- Ventas: lectura para usuarios. TEMPORAL: inserción directa hasta la mejora 2.
drop policy if exists ventas_leer on ventas;
create policy ventas_leer on ventas for select to authenticated using (true);
drop policy if exists ventas_crear on ventas;
create policy ventas_crear on ventas for insert to authenticated with check (true);

drop policy if exists detalle_leer on detalle_ventas;
create policy detalle_leer on detalle_ventas for select to authenticated using (true);
drop policy if exists detalle_crear on detalle_ventas;
create policy detalle_crear on detalle_ventas for insert to authenticated with check (true);

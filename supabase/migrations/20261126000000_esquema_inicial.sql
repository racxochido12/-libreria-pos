-- Esquema base del documento de diseño (sección 6), con las columnas que el
-- código ya usa (clientes.apellido, clientes.created_at).
-- Es idempotente: en una base que ya tiene las tablas no cambia nada.

create table if not exists productos (
  id serial primary key,
  titulo text,
  autor text,
  isbn text,
  codigo_barras text,
  precio_compra numeric,
  precio_venta numeric,
  stock int,
  stock_minimo int
);

create table if not exists clientes (
  id serial primary key,
  nombre text,
  apellido text,
  email text,
  telefono text,
  direccion text,
  created_at timestamp default now()
);
alter table clientes add column if not exists apellido text;
alter table clientes add column if not exists created_at timestamp default now();

create table if not exists ventas (
  id serial primary key,
  total numeric,
  metodo_pago text,
  cliente_id int,
  fecha timestamp default now()
);

create table if not exists detalle_ventas (
  id serial primary key,
  venta_id int,
  producto_id int,
  cantidad int,
  precio_unitario numeric,
  subtotal numeric
);

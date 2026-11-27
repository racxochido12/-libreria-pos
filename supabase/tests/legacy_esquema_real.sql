-- Réplica del esquema real del proyecto en Supabase (antes de las migraciones),
-- con datos de ejemplo parecidos. Sirve para probar la migración de compatibilidad.
create table categorias (id serial primary key, nombre varchar not null, descripcion text, created_at timestamp default current_timestamp);
create table editoriales (id serial primary key, nombre varchar not null, pais varchar, telefono varchar, email varchar, created_at timestamp default current_timestamp);
create table usuarios (id serial primary key, nombre varchar, email varchar unique, password text, rol varchar, created_at timestamp default current_timestamp);
create table productos (id serial primary key, titulo varchar not null, autor varchar, isbn varchar,
  categoria_id int references categorias(id), editorial_id int references editoriales(id),
  precio_compra numeric, precio_venta numeric, stock int default 0, stock_minimo int default 5,
  codigo_barras varchar, created_at timestamp default current_timestamp);
create table clientes (id serial primary key, nombre varchar not null, telefono varchar, email varchar, direccion text,
  created_at timestamp default current_timestamp, apellido text);
create table ventas (id serial primary key, fecha timestamp default current_timestamp, cliente_id int references clientes(id),
  usuario_id int references usuarios(id), total numeric, metodo_pago varchar, created_at timestamp default current_timestamp);
create table detalle_ventas (id serial primary key, venta_id int references ventas(id), producto_id int references productos(id),
  cantidad int not null, precio_unitario numeric, subtotal numeric);
create table movimientos_inventario (id serial primary key, producto_id int references productos(id), tipo_movimiento varchar,
  cantidad int, motivo text, fecha timestamp default current_timestamp, usuario_id int references usuarios(id));

insert into categorias (nombre) values ('Novela'), ('Infantil'), ('Texto'), ('Poesía'), ('Historia');
insert into productos (titulo, autor, isbn, codigo_barras, categoria_id, precio_compra, precio_venta, stock)
values ('Libro A', 'Autor A', '111', '111', 1, 50, 100, 10), ('Libro B', 'Autor B', '222', '222', 2, 80, 150, 3),
       ('Libro C', null, null, null, null, 20, 45.5, 0), ('Libro D', 'Autor D', '444', '', 1, 100, 199.99, 7);
insert into clientes (nombre, apellido) values ('Cliente', 'Uno'), ('Cliente', 'Dos');
insert into ventas (fecha, cliente_id, total, metodo_pago) values
  ('2026-03-13 23:31:19', 1, 250, 'efectivo'), ('2026-03-15 10:00:00', null, 100, 'transferencia'),
  ('2026-03-18 12:00:00', 2, 150, 'efectivo'), ('2026-03-20 09:00:00', null, 45.5, 'efectivo'),
  ('2026-03-21 17:05:37', 1, 199.99, 'transferencia');
insert into detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal) values
  (1, 1, 1, 100, 100), (1, 2, 1, 150, 150), (2, 1, 1, 100, 100), (3, 2, 1, 150, 150), (4, 3, 1, 45.5, 45.5), (5, 4, 1, 199.99, 199.99);

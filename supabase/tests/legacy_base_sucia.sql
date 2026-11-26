-- Simula la base creada con el SQL del documento de diseño, con datos sucios.
create table productos (id serial primary key, titulo text, autor text, isbn text, codigo_barras text,
  precio_compra numeric, precio_venta numeric, stock int, stock_minimo int);
create table clientes (id serial primary key, nombre text, email text, telefono text, direccion text);
create table ventas (id serial primary key, total numeric, metodo_pago text, cliente_id int, fecha timestamp default now());
create table detalle_ventas (id serial primary key, venta_id int, producto_id int, cantidad int,
  precio_unitario numeric, subtotal numeric);
insert into productos (titulo, isbn, codigo_barras, precio_venta, stock) values
  ('A', '111', '', 100, -2), (null, '111', null, null, null), ('C', '', 'X1', 50.555, 4);
insert into clientes (nombre) values (null), ('Ana');
insert into ventas (total, metodo_pago, cliente_id, fecha) values (100, 'Efectivo', 99, '2026-03-20 18:00:00'), (50, null, 2, null);
insert into detalle_ventas (venta_id, producto_id, cantidad, precio_unitario, subtotal) values (1, 1, 1, 100, 100), (77, 1, 1, 1, 1);
insert into auth.users values ('00000000-0000-0000-0000-0000000000aa', 'duena@test.mx');

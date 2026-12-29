-- Prueba de la mejora 3 (como admin para saltar RLS y probar solo las reglas).
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$
declare ok boolean;
begin
  begin insert into productos (titulo, precio_venta, stock) values ('Negativo', 10, -1); ok := false;
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'debía rechazar stock negativo'; end if;

  begin insert into productos (titulo, precio_venta, stock) values ('Gratis', 0, 1); ok := false;
  exception when check_violation then ok := true; end;
  if not ok then raise exception 'debía rechazar precio 0'; end if;

  begin insert into productos (titulo, isbn, precio_venta) values ('Copia', '9786071606911', 10); ok := false;
  exception when unique_violation then ok := true; end;
  if not ok then raise exception 'debía rechazar ISBN repetido'; end if;

  begin insert into productos (precio_venta) values (10); ok := false;
  exception when not_null_violation then ok := true; end;
  if not ok then raise exception 'debía exigir título'; end if;

  if (select data_type from information_schema.columns where table_name = 'ventas' and column_name = 'fecha')
     <> 'timestamp with time zone' then raise exception 'ventas.fecha debe ser timestamptz'; end if;
end $$;
reset role;

-- Una base "vieja" con datos sucios también debe migrar.

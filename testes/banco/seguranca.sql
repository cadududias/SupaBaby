-- Execute após seguranca.sql e dados.sql no ambiente de desenvolvimento.
-- A autorização e as alterações de cadastro são exercitadas sem gravar os exemplos.
begin;
do $$
declare
  bruno uuid := (select id from auth.users where email = 'bruno@supababy.test');
  helena uuid := (select id from auth.users where email = 'coordenacao@supababy.test');
  pedido bigint;
begin
  if exists (select from pg_proc where pronamespace = 'public'::regnamespace and prosecdef
             and (has_function_privilege('authenticated', oid, 'execute') or has_function_privilege('anon', oid, 'execute'))) then
    raise exception 'Há uma função SECURITY DEFINER exposta ao app';
  end if;
  if has_schema_privilege('anon', 'supababy_privado', 'usage')
     or has_function_privilege('anon', 'public.pedir_cadastro(text,text)', 'execute')
     or has_function_privilege('anon', 'public.decidir_pedido_cadastro(bigint,boolean)', 'execute') then
    raise exception 'Permissões indevidas para anon';
  end if;
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', bruno, 'role', 'authenticated')::text, true);
  pedido := public.pedir_cadastro('Bruno Alves', null);
  begin
    perform public.decidir_pedido_cadastro(pedido, true);
    raise exception 'O próprio pai conseguiu aprovar o cadastro';
  exception when insufficient_privilege then null;
  end;
  perform set_config('request.jwt.claims', json_build_object('sub', helena, 'role', 'authenticated')::text, true);
  perform public.decidir_pedido_cadastro(pedido, true);
  if not exists (select from public.usuarios where id = bruno and status_cadastro = 'aprovado') then
    raise exception 'A coordenação não conseguiu aprovar o cadastro';
  end if;
  raise notice 'ok: RPCs, isolamento do schema privado e aprovação exclusiva pela coordenação';
end $$;
rollback;

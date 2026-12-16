-- Execute após schema.sql, tanto na instalação inicial quanto na atualização.
-- Mantenha supababy_privado fora dos schemas expostos pela Data API.
begin;
set local lock_timeout = '5s';

-- Estes gatilhos só usam funções nativas e auth.uid() com schema explícito.
alter function public.tg_colunas_fixas() set search_path = '';
alter function public.tg_hora_do_servidor() set search_path = '';
alter function public.tg_atualizada_em() set search_path = '';
alter function public.tg_somente_insercao() set search_path = '';
alter function public.tg_crianca_antes_inserir() set search_path = '';
alter function public.tg_recorrencia_antes_alterar() set search_path = '';

create schema if not exists supababy_privado;
revoke all on schema supababy_privado from public, anon, authenticated;
grant usage on schema supababy_privado to authenticated;

-- Mover a função mantém as referências das políticas e visões pelo OID.
-- Os corpos SQL que chamam outras funções precisam resolver o schema novo.
do $$
declare
  assinatura text;
begin
  if has_schema_privilege('authenticated', 'public', 'create')
     or has_schema_privilege('anon', 'public', 'create') then
    raise exception 'O schema public deve ser gravável somente por papéis de confiança.';
  end if;
  foreach assinatura in array array[
    'meu_papel()', 'sou_coordenador()', 'sou_responsavel(bigint)',
    'cuido_da_crianca(bigint)', 'posso_ver_crianca(bigint)',
    'crianca_da_necessidade(bigint)', 'necessidade_suspensa(bigint,timestamptz)',
    'pedir_cadastro(text,text)', 'decidir_pedido_cadastro(bigint,boolean)'
  ] loop
    if to_regprocedure('supababy_privado.' || assinatura) is null then
      execute format('alter function public.%s set schema supababy_privado', assinatura);
    end if;
    execute format('alter function supababy_privado.%s set search_path = pg_catalog, supababy_privado, public, pg_temp', assinatura);
    execute format('revoke execute on function supababy_privado.%s from public, anon', assinatura);
    execute format('grant execute on function supababy_privado.%s to authenticated', assinatura);
  end loop;
end $$;

alter function public.tg_crianca_enturmacao() set search_path = pg_catalog, supababy_privado, public, pg_temp;
alter function public.tg_exige_crianca_enturmada() set search_path = pg_catalog, supababy_privado, public, pg_temp;
alter function public.tg_filtra_alerta() set search_path = pg_catalog, supababy_privado, public, pg_temp;

-- Somente as duas RPCs do contrato de cadastro permanecem públicas.
-- A sessão e as regras de autorização continuam verificadas nas implementações privadas.
create or replace function public.pedir_cadastro(p_nome text, p_telefone text) returns bigint
language sql security invoker set search_path = '' as $$
  select supababy_privado.pedir_cadastro(p_nome, p_telefone)
$$;
create or replace function public.decidir_pedido_cadastro(p_pedido bigint, p_aprovar boolean) returns void
language sql security invoker set search_path = '' as $$
  select supababy_privado.decidir_pedido_cadastro(p_pedido, p_aprovar)
$$;
revoke execute on function public.pedir_cadastro(text,text), public.decidir_pedido_cadastro(bigint,boolean)
  from public, anon, authenticated, service_role;
grant execute on function public.pedir_cadastro(text,text), public.decidir_pedido_cadastro(bigint,boolean)
  to authenticated;
notify pgrst, 'reload schema';
commit;

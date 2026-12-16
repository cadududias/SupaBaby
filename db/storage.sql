-- T03 (RF16 e RF22). Execute após schema.sql.
-- Bucket privado anexos, caminho criancas/<id>/receita/<arquivo> ou criancas/<id>/atestado/<arquivo>.
-- Responsáveis enviam. Quem vê a criança pode baixar. Sem alteração ou exclusão pelo app.

begin;
-- As funções de RLS ficam em supababy_privado após seguranca.sql.
set local search_path = pg_catalog, supababy_privado, public, pg_temp;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('anexos', 'anexos', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.crianca_do_anexo(p_nome text) returns bigint
language sql immutable strict set search_path = '' as $$
  -- Limita os dígitos significativos antes de converter, inclusive em caso de overflow.
  with caminho as (
    select substring(p_nome from '^criancas/0*([0-9]{1,19})/(receita|atestado)/[^/[:cntrl:]]+$') as id
  )
  select case
    when id::numeric <= 9223372036854775807 and split_part(p_nome, '/', 4) not in ('.', '..')
    then id::bigint
  end
  from caminho
$$;

revoke execute on function public.crianca_do_anexo(text) from public, anon, authenticated;
grant execute on function public.crianca_do_anexo(text) to authenticated;

-- As permissões provisórias do Doc 2 se somariam às políticas abaixo.
drop policy if exists "dev: autenticado envia anexos" on storage.objects;
drop policy if exists "dev: autenticado lê anexos" on storage.objects;

drop policy if exists "responsáveis enviam anexos" on storage.objects;
create policy "responsáveis enviam anexos" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'anexos'
    and sou_responsavel(public.crianca_do_anexo(name))
  );

drop policy if exists "quem vê a criança lê anexos" on storage.objects;
create policy "quem vê a criança lê anexos" on storage.objects
  for select to authenticated using (
    bucket_id = 'anexos'
    -- O coordenador passa em posso_ver_crianca mesmo com ID nulo.
    and public.crianca_do_anexo(name) is not null
    and posso_ver_crianca(public.crianca_do_anexo(name))
  );

commit;

-- Teste com os usuários e vínculos de dados.sql, usando a chave anon e sessões separadas.
-- 1. No Storage, confira anexos privado, limite de 5 MB e somente PDF, JPEG e PNG.
-- 2. Como Marcos, envie um PDF para criancas/<id do Theo>/receita/teste.pdf e baixe-o.
-- 3. Como Joana, envie e baixe outro PDF na pasta da Alice para validar a sessão.
-- 4. Ainda como Joana, tente baixar o PDF do Theo e enviar outro na pasta dele.
-- Ambos devem ser bloqueados. Uma falha de autenticação invalida o teste.
-- Para repetir, use nomes inéditos. O script abaixo gera nomes com UUID.
-- node --env-file=.env.local scripts/testar-storage.mjs caminho/para/teste.pdf

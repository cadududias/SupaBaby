-- T05. O RLS filtra INSERT por destinatário. DELETE pode revelar o ID a terceiros.
do $$
declare
  publicacao pg_publication%rowtype;
begin
  select * into strict publicacao from pg_publication where pubname = 'supabase_realtime';
  -- A opção publish vale para a publicação inteira, inclusive tabelas adicionadas depois.
  if not publicacao.pubinsert or publicacao.pubupdate or publicacao.pubdelete or publicacao.pubtruncate then
    if publicacao.puballtables
       or exists (select from pg_publication_namespace where pnpubid = publicacao.oid)
       or exists (select from pg_publication_rel
                  where prpubid = publicacao.oid and prrelid <> 'public.notificacoes'::regclass) then
      raise exception 'A publicação supabase_realtime é compartilhada. Revise as outras tabelas antes de limitar os eventos a INSERT.';
    end if;
    alter publication supabase_realtime set (publish = 'insert');
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notificacoes'
  ) then
    alter publication supabase_realtime add table public.notificacoes;
  end if;
end $$;

-- Em dois terminais, execute scripts/ouvir-notificacoes.mjs com Joana e Marcos.
-- Quando os dois estiverem inscritos, execute o bloco abaixo em desenvolvimento.
-- Compare ocorrencia_id com a saída de cada terminal. Joana recebe só Alice,
-- Marcos recebe só Theo. O id da notificação é independente.
/*
with exemplos(crianca, cuidador) as (
  values ('Alice Lima', 'ana@supababy.test'), ('Theo Oliveira', 'bia@supababy.test')
), inseridas as (
  insert into public.ocorrencias (crianca_id, registrada_por, tipo, descricao)
  select c.id, u.id, 'teste', 'Teste de entrega Realtime'
  from exemplos e
  join public.criancas c on c.nome = e.crianca
  join auth.users u on u.email = e.cuidador
  join public.cuidadores_turmas ct on ct.turma_id = c.turma_id and ct.cuidador_id = u.id
  returning id, crianca_id
)
select c.nome, i.id as ocorrencia_id
from inseridas i join public.criancas c on c.id = i.crianca_id;
*/

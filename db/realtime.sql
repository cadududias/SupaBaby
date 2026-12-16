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
-- Quando os dois estiverem inscritos, execute só o INSERT abaixo no projeto de
-- desenvolvimento. O aviso da Alice deve chegar à Joana e não ao Marcos.
/*
insert into public.ocorrencias (crianca_id, registrada_por, tipo, descricao)
select c.id, u.id, 'teste', 'Teste do Realtime da Alice'
from public.criancas c
join public.cuidadores_turmas ct on ct.turma_id = c.turma_id
join auth.users u on u.id = ct.cuidador_id
where c.nome = 'Alice Lima' and u.email = 'ana@supababy.test'
returning id;
*/

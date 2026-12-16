-- T05. O RLS de notificacoes limita os eventos ao próprio destinatário.
do $$
begin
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

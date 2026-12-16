-- T04. Ative pg_cron em Database > Extensions antes de executar, após schema.sql.
-- RF20 em aberto (docs/06-tasks.md, seção 6). Por enquanto, avisar com
-- 15 minutos de antecedência e uma vez por tipo, cuidador e necessidade.
begin;

-- A unicidade vale também para duas execuções simultâneas do agendador.
create unique index if not exists notificacoes_alerta_unico
  on public.notificacoes (destinatario_id, tipo, necessidade_id)
  where tipo in ('necessidade_proxima', 'necessidade_atrasada');

create or replace function public.gerar_alertas_horario(p_minutos int default 15)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_inseridas int;
begin
  -- tg_filtra_alerta revalida o status, as ausências e a turma na inserção.
  insert into public.notificacoes (destinatario_id, tipo, necessidade_id)
  select ct.cuidador_id,
         case when now() <= n.previsto_para then 'necessidade_proxima'
              else 'necessidade_atrasada' end,
         n.id
  from public.necessidades n
  join public.criancas c on c.id = n.crianca_id
  join public.cuidadores_turmas ct on ct.turma_id = c.turma_id
  where n.status = 'pendente'
    and n.previsto_para between now() - interval '12 hours'
                            and now() + make_interval(mins => p_minutos)
  on conflict (destinatario_id, tipo, necessidade_id)
    where tipo in ('necessidade_proxima', 'necessidade_atrasada')
    do nothing;

  get diagnostics v_inseridas = row_count;
  return v_inseridas;
end $$;

-- Somente o agendador, executando como dono da função, sem sessão do app.
revoke execute on function public.gerar_alertas_horario(int)
  from public, anon, authenticated, service_role;

-- Nomes estáveis atualizam as tarefas do mesmo dono. 03:05 UTC = 00:05 em São Paulo.
select cron.schedule('gerar-recorrencias', '5 3 * * *',
                     'select public.gerar_necessidades_recorrentes();');
select cron.schedule('alertas-de-horario', '* * * * *',
                     'select public.gerar_alertas_horario(15);');
commit;

-- Confira as duas tarefas com select jobname, schedule, active from cron.job;
-- No SQL Editor, execute o bloco abaixo sem os delimitadores de comentário.
-- A segunda chamada de cada função deve devolver 0. A Ana deve receber só
-- necessidade_proxima para a Alice. O Theo não deve ter aviso na ausência
-- de dados.sql, inclusive para as doses de hoje e amanhã dentro da janela.
/*
begin;
select public.gerar_necessidades_recorrentes();
select public.gerar_necessidades_recorrentes();
insert into public.necessidades (crianca_id, criada_por, categoria, descricao, previsto_para)
select id, cadastrada_por, 'outros', 'Teste T04', now() + interval '5 minutes'
from public.criancas where nome = 'Alice Lima';
select public.gerar_alertas_horario(15);
select public.gerar_alertas_horario(15);
select c.nome, n.previsto_para, n.situacao, u.nome as destinatario, a.tipo
from public.necessidades_situacao n
join public.criancas c on c.id = n.crianca_id
left join public.notificacoes a on a.necessidade_id = n.id
left join public.usuarios u on u.id = a.destinatario_id
where n.descricao = 'Teste T04' or (c.nome = 'Theo Oliveira' and n.situacao = 'suspensa');
rollback;
*/

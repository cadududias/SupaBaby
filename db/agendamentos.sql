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
  -- Pule avisos já enviados antes de chamar tg_filtra_alerta para cada linha.
  -- ON CONFLICT ainda protege contra duas execuções simultâneas.
  with candidatos as (
    select ct.cuidador_id,
           case when now() <= n.previsto_para then 'necessidade_proxima'
                else 'necessidade_atrasada' end as tipo,
           n.id as necessidade_id
    from public.necessidades n
    join public.criancas c on c.id = n.crianca_id
    join public.cuidadores_turmas ct on ct.turma_id = c.turma_id
    where n.status = 'pendente'
      and n.previsto_para between now() - interval '12 hours'
                              and now() + make_interval(mins => p_minutos)
  )
  insert into public.notificacoes (destinatario_id, tipo, necessidade_id)
  select c.cuidador_id, c.tipo, c.necessidade_id
  from candidatos c
  where not exists (
    select 1 from public.notificacoes a
    where a.destinatario_id = c.cuidador_id
      and a.tipo = c.tipo
      and a.necessidade_id = c.necessidade_id
      and a.tipo in ('necessidade_proxima', 'necessidade_atrasada')
  )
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
-- Use o projeto de desenvolvimento com dados.sql. O teste cria os próprios
-- horários porque as doses suspensas do Theo nem sempre estão na janela.
/*
begin;
do $$
declare
  ana uuid;
  joana uuid;
  alice bigint;
  proxima bigint;
  atrasada bigint;
  suspensas bigint[];
begin
  perform public.gerar_necessidades_recorrentes();
  if public.gerar_necessidades_recorrentes() <> 0 then
    raise exception 'FALHOU: a segunda geração de recorrências inseriu linhas';
  end if;

  select id into strict ana from auth.users where email = 'ana@supababy.test';
  select id, cadastrada_por into strict alice, joana from public.criancas where nome = 'Alice Lima';

  insert into public.necessidades (crianca_id, criada_por, categoria, descricao, previsto_para)
  values (alice, joana, 'outros', 'T04 próxima', now() + interval '10 minutes') returning id into proxima;
  insert into public.necessidades (crianca_id, criada_por, categoria, descricao, previsto_para)
  values (alice, joana, 'outros', 'T04 atrasada', now() - interval '10 minutes') returning id into atrasada;

  -- As duas ausências cobrem somente os horários de teste, nunca o instante atual.
  with criadas as (
    insert into public.necessidades (crianca_id, criada_por, categoria, descricao, previsto_para)
    values (alice, joana, 'outros', 'T04 suspensa futura', now() + interval '5 minutes'),
           (alice, joana, 'outros', 'T04 suspensa passada', now() - interval '5 minutes')
    returning id
  )
  select array_agg(id) into suspensas from criadas;
  insert into public.ausencias (crianca_id, registrada_por, motivo, inicio, fim)
  select alice, joana, 'T04', previsto_para - interval '1 minute', previsto_para + interval '1 minute'
  from public.necessidades where id = any(suspensas);
  if (select count(*) from public.necessidades_situacao
      where id = any(suspensas) and situacao = 'suspensa') <> 2 then
    raise exception 'FALHOU: esperava dois horários suspensos na janela';
  end if;

  perform public.gerar_alertas_horario(15);
  if public.gerar_alertas_horario(15) <> 0 then
    raise exception 'FALHOU: a segunda geração de alertas inseriu linhas';
  end if;
  if exists (select from public.notificacoes where necessidade_id = any(suspensas)) then
    raise exception 'FALHOU: aviso para horário suspenso';
  end if;
  if (select count(*) from public.notificacoes
      where destinatario_id = ana and necessidade_id in (proxima, atrasada)) <> 2
     or not exists (select from public.notificacoes
                    where destinatario_id = ana and necessidade_id = proxima and tipo = 'necessidade_proxima')
     or not exists (select from public.notificacoes
                    where destinatario_id = ana and necessidade_id = atrasada and tipo = 'necessidade_atrasada') then
    raise exception 'FALHOU: Ana deveria receber um aviso de proximidade e um de atraso';
  end if;
  raise notice 'ok: recorrências, proximidade, atraso, suspensão e repetição';
end $$;
rollback;
*/

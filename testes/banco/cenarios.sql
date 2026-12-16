-- T06. Execute inteiro no SQL Editor após schema.sql e dados.sql.
-- Busque os IDs no Auth antes de assumir o papel do app. O ROLLBACK
-- desfaz as gravações e encerra a sessão simulada de cada cenário.

-- 1. RF02 e RF05
begin;
set local search_path = pg_catalog, supababy_privado, public, pg_temp;
do $$
declare
  carla uuid := (select id from auth.users where email = 'carla@supababy.test');
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', carla, 'role', 'authenticated')::text, true);
  if carla is null or auth.uid() is distinct from carla
     or meu_papel() is distinct from 'cuidador'
     or exists (select from public.cuidadores_turmas where cuidador_id = carla) then
    raise exception 'esperava uma cuidadora aprovada sem turma';
  end if;
  if (select count(*) from public.criancas) <> 0 then
    raise exception 'há crianças visíveis';
  end if;
  raise notice 'ok: Carla sem turma não vê crianças';
exception when others then
  raise exception 'FALHOU: Carla sem turma: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 2. RF01 e RF02
begin;
do $$
declare
  rafael uuid := (select id from auth.users where email = 'rafael@supababy.test');
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', rafael, 'role', 'authenticated')::text, true);
  if not exists (select from public.usuarios where id = auth.uid() and id = rafael and status_cadastro = 'pendente') then
    raise exception 'não encontrou o próprio cadastro pendente';
  end if;
  if (select count(*) from public.turmas) <> 0 or (select count(*) from public.criancas) <> 0 then
    raise exception 'há turmas ou crianças visíveis';
  end if;
  raise notice 'ok: Rafael pendente não vê turmas nem crianças';
exception when others then
  raise exception 'FALHOU: Rafael pendente: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 3. RF13 e RF19. Use uma necessidade nova, mesmo que já existam pendências.
begin;
do $$
declare
  joana uuid := (select id from auth.users where email = 'joana@supababy.test');
  ana uuid := (select id from auth.users where email = 'ana@supababy.test');
  alvo bigint;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', joana, 'role', 'authenticated')::text, true);
  insert into public.necessidades (crianca_id, categoria, descricao, previsto_para)
  select id, 'outros', 'T06 - desfecho', now() from public.criancas where nome = 'Alice Lima'
  returning id into strict alvo;

  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  insert into public.atendimentos (necessidade_id) values (alvo);
  begin
    insert into public.nao_execucoes (necessidade_id, justificativa) values (alvo, 'Saiu antes');
    raise exception 'aceitou a não execução após o atendimento';
  exception when unique_violation then null; -- 23505 de tg_encerra_necessidade
  end;
  if not exists (select from public.necessidades_situacao
                 where id = alvo and situacao = 'atendida' and atendida_por = ana
                   and atendida_em is not null and nao_executada_por is null) then
    raise exception 'o histórico não preservou só o atendimento da Ana';
  end if;
  raise notice 'ok: desfecho duplo bloqueado (23505)';
exception when others then
  raise exception 'FALHOU: desfecho duplo: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 4. RF19. Pelo app o RLS pode ocultar a linha de UPDATE e DELETE.
-- Como dono, cada operação deve alcançar a linha e disparar o erro 42501.
begin;
do $$
declare
  ana uuid := (select id from auth.users where email = 'ana@supababy.test');
  alvo bigint;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', ana, 'role', 'authenticated')::text, true);
  select necessidade_id into strict alvo from public.atendimentos
  where atendida_por = ana order by necessidade_id limit 1;
  begin
    update public.atendimentos set atendida_em = atendida_em + interval '1 hour' where necessidade_id = alvo;
    if found then raise exception 'o app alterou o atendimento'; end if;
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.atendimentos where necessidade_id = alvo;
    if found then raise exception 'o app apagou o atendimento'; end if;
  exception when insufficient_privilege then null;
  end;
  reset role;
  begin
    update public.atendimentos set atendida_em = atendida_em + interval '1 hour' where necessidade_id = alvo;
    raise exception 'o gatilho não bloqueou UPDATE';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.atendimentos where necessidade_id = alvo;
    raise exception 'o gatilho não bloqueou DELETE';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok: histórico protegido contra UPDATE e DELETE';
exception when others then
  raise exception 'FALHOU: histórico protegido: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 5. RF16. O mesmo instante em dois fusos e o mesmo nome com caixa e espaços diferentes.
begin;
do $$
declare
  marcos uuid := (select id from auth.users where email = 'marcos@supababy.test');
  amanha date := (now() at time zone 'America/Sao_Paulo')::date + 1;
  theo bigint;
  receita text;
  indice text;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', marcos, 'role', 'authenticated')::text, true);
  select id into strict theo from public.criancas where nome = 'Theo Oliveira';
  receita := format('criancas/%s/receita/%s-teste.pdf', theo, gen_random_uuid());
  insert into public.necessidades (crianca_id, categoria, descricao, medicamento, dose, receita_path, previsto_para)
  values (theo, 'medicacao', 'T06 - avulsa', 'Teste T06', '1 ml', receita, (amanha || ' 10:00-03:00')::timestamptz);
  begin
    insert into public.necessidades (crianca_id, categoria, descricao, medicamento, dose, receita_path, previsto_para)
    values (theo, 'medicacao', 'T06 - repetida', ' TESTE T06 ', '1 ml', receita, (amanha || ' 13:00Z')::timestamptz);
    raise exception 'aceitou a dose repetida';
  exception when unique_violation then
    get stacked diagnostics indice = constraint_name;
    if indice <> 'necessidades_medicacao_uma_por_horario' then raise; end if;
  end;
  raise notice 'ok: medicação repetida às 10:00-03:00 e 13:00Z bloqueada (23505)';
exception when others then
  raise exception 'FALHOU: medicação repetida: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 6. RF22
begin;
do $$
declare
  joana uuid := (select id from auth.users where email = 'joana@supababy.test');
  amanha date := (now() at time zone 'America/Sao_Paulo')::date + 1;
  horario timestamptz := (amanha + time '10:00') at time zone 'America/Sao_Paulo';
  alice bigint;
  alvo bigint;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', joana, 'role', 'authenticated')::text, true);
  select id into strict alice from public.criancas where nome = 'Alice Lima';
  insert into public.necessidades (crianca_id, categoria, descricao, previsto_para)
  values (alice, 'outros', 'T06 - ausência posterior', horario) returning id into alvo;
  if (select situacao from public.necessidades_situacao where id = alvo) is distinct from 'pendente' then
    raise exception 'a necessidade não começou pendente';
  end if;
  insert into public.ausencias (crianca_id, motivo, inicio, fim)
  values (alice, 'T06 - ausência', horario - interval '1 hour', horario + interval '1 hour');
  if not exists (select from public.necessidades_situacao
                 where id = alvo and status = 'pendente' and situacao = 'suspensa') then
    raise exception 'esperava situação suspensa e status pendente';
  end if;
  raise notice 'ok: ausência posterior suspende a necessidade';
exception when others then
  raise exception 'FALHOU: ausência posterior: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

-- 7. RF16. Nome e dose válidos, apenas a receita falta.
begin;
do $$
declare
  marcos uuid := (select id from auth.users where email = 'marcos@supababy.test');
  theo bigint;
  restricao text;
begin
  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', marcos, 'role', 'authenticated')::text, true);
  select id into strict theo from public.criancas where nome = 'Theo Oliveira' and turma_id is not null;
  begin
    insert into public.necessidades (crianca_id, categoria, descricao, medicamento, dose, previsto_para)
    values (theo, 'medicacao', 'T06 - sem receita', 'Teste T06', '1 ml', now());
    raise exception 'aceitou medicação sem receita';
  exception when check_violation then
    get stacked diagnostics restricao = constraint_name;
    if restricao is distinct from 'necessidades_check' then raise; end if;
  end;
  raise notice 'ok: medicação sem receita bloqueada (23514)';
exception when others then
  raise exception 'FALHOU: medicação sem receita: % (%)', sqlerrm, sqlstate;
end $$;
rollback;

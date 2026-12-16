-- SupaBaby: schema.sql
-- Modelo de dados descrito em docs/03-modelo-de-dados.md.
-- Rode no SQL Editor do Supabase, uma vez, num projeto vazio. Depois rode dados.sql.
-- Fuso da creche: America/Sao_Paulo. Todo horário é gravado como timestamptz.

-- =====================================================================
-- 1. Tabelas
-- =====================================================================

-- RF01, RF02, RF05: quem acessa o sistema e com qual perfil
create table usuarios (
  id               uuid primary key references auth.users (id) on delete cascade,
  nome             text not null check (btrim(nome) <> ''),
  telefone         text,
  papel            text not null check (papel in ('pais', 'cuidador', 'coordenador')),
  status_cadastro  text not null default 'pendente'
                   check (status_cadastro in ('pendente', 'aprovado', 'recusado')),
  criado_em        timestamptz not null default now(),
  -- RF05: cuidador e coordenador já nascem aprovados; só os pais passam por aprovação
  check (papel = 'pais' or status_cadastro = 'aprovado')
);

-- RF01: cada pedido de cadastro dos pais e a decisão do coordenador (auditoria)
create table pedidos_cadastro (
  id            bigint generated always as identity primary key,
  usuario_id    uuid not null references usuarios (id) on delete cascade,
  pedido_em     timestamptz not null default now(),
  status        text not null default 'pendente'
                check (status in ('pendente', 'aprovado', 'recusado')),
  decidido_por  uuid references usuarios (id),
  decidido_em   timestamptz,
  check ((status = 'pendente') = (decidido_em is null))
);

-- Um pedido aberto por vez para cada pessoa
create unique index pedidos_um_pendente_por_usuario
  on pedidos_cadastro (usuario_id)
  where status = 'pendente';

-- RF06: turmas por faixa etária
create table turmas (
  id            bigint generated always as identity primary key,
  nome          text not null unique check (btrim(nome) <> ''),   -- 'Berçário I A'
  faixa_etaria  text not null
                check (faixa_etaria in ('bercario_1', 'bercario_2', 'maternal_1')),
  criada_em     timestamptz not null default now()
);

-- RF05: cuidador atribuído a uma ou mais turmas
create table cuidadores_turmas (
  cuidador_id   uuid   not null references usuarios (id) on delete cascade,
  turma_id      bigint not null references turmas (id) on delete cascade,
  atribuido_em  timestamptz not null default now(),
  primary key (cuidador_id, turma_id)
);

create index cuidadores_turmas_turma on cuidadores_turmas (turma_id);

-- RF03, RF06: criança cadastrada pelos pais e enturmada pelo coordenador
create table criancas (
  id               bigint generated always as identity primary key,
  nome             text not null check (btrim(nome) <> ''),
  data_nascimento  date not null,
  turma_id         bigint references turmas (id),            -- vazio = sem turma
  cadastrada_por   uuid not null references usuarios (id),
  cadastrada_em    timestamptz not null default now(),
  enturmada_em     timestamptz,
  check ((turma_id is null) = (enturmada_em is null))
);

create index criancas_turma on criancas (turma_id);

-- RF02, RF03: quem são os pais de cada criança (pai e mãe podem dividir a mesma criança)
create table responsaveis (
  crianca_id  bigint not null references criancas (id) on delete cascade,
  usuario_id  uuid   not null references usuarios (id) on delete cascade,
  primary key (crianca_id, usuario_id)
);

create index responsaveis_usuario on responsaveis (usuario_id);

-- RF04: ficha de saúde, uma por criança
create table fichas_saude (
  crianca_id              bigint primary key references criancas (id) on delete cascade,
  alergias                text,
  restricoes_alimentares  text,
  condicoes_saude         text,
  tipo_sanguineo          text check (tipo_sanguineo in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  plano_saude             text,
  pediatra_nome           text,
  pediatra_telefone       text,
  atualizada_em           timestamptz not null default now()
);

-- RF07: alimentação
create table alimentacoes (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrado_por  uuid   not null default auth.uid() references usuarios (id),
  horario         timestamptz not null,
  oferecido       text not null check (btrim(oferecido) <> ''),
  aceitacao       text not null check (aceitacao in ('tudo', 'metade', 'recusou')),
  mamadeira_ml    int check (mamadeira_ml > 0),
  registrado_em   timestamptz not null default now()
);

create index alimentacoes_crianca_horario on alimentacoes (crianca_id, horario);

-- RF08: sono (fim fica vazio enquanto a criança dorme)
create table sonos (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrado_por  uuid   not null default auth.uid() references usuarios (id),
  inicio          timestamptz not null,
  fim             timestamptz,
  qualidade       text check (qualidade in ('boa', 'regular', 'ruim')),
  registrado_em   timestamptz not null default now(),
  check (fim is null or fim > inicio)
);

create index sonos_crianca_inicio on sonos (crianca_id, inicio);
create unique index sonos_um_aberto_por_crianca on sonos (crianca_id) where fim is null;

-- RF09: troca de fralda
create table trocas_fralda (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrado_por  uuid   not null default auth.uid() references usuarios (id),
  horario         timestamptz not null,
  tipo            text not null check (tipo in ('xixi', 'coco')),
  consistencia    text,
  registrado_em   timestamptz not null default now()
);

create index trocas_fralda_crianca_horario on trocas_fralda (crianca_id, horario);

-- RF10: humor e atividades
create table humor_atividades (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrado_por  uuid   not null default auth.uid() references usuarios (id),
  horario         timestamptz not null,
  humor           text check (humor in ('feliz', 'tranquilo', 'choroso', 'irritado', 'sonolento')),
  atividades      text,
  registrado_em   timestamptz not null default now(),
  check (humor is not null or nullif(btrim(atividades), '') is not null)
);

create index humor_atividades_crianca_horario on humor_atividades (crianca_id, horario);

-- RF17: regra de recorrência que gera necessidades
create table recorrencias (
  id             bigint generated always as identity primary key,
  crianca_id     bigint not null references criancas (id),
  criada_por     uuid   not null default auth.uid() references usuarios (id),
  categoria      text not null
                 check (categoria in ('alimentacao', 'leite_materno', 'medicacao', 'higiene', 'sono', 'outros')),
  prioridade     text not null default 'normal' check (prioridade in ('baixa', 'normal', 'alta')),
  descricao      text not null check (btrim(descricao) <> ''),
  medicamento    text,
  dose           text,
  receita_path   text,                                 -- caminho no Storage
  horarios       time[]     not null check (cardinality(horarios) > 0),
  dias_semana    smallint[] not null
                 check (cardinality(dias_semana) > 0 and dias_semana <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  data_inicio    date not null,
  data_fim       date check (data_fim >= data_inicio),  -- opcional
  status         text not null default 'ativa' check (status in ('ativa', 'pausada', 'cancelada')),
  criada_em      timestamptz not null default now(),
  atualizada_em  timestamptz not null default now(),
  -- RF16: medicação exige nome, dose e receita
  check (categoria <> 'medicacao' or (nullif(btrim(medicamento), '') is not null
                                      and nullif(btrim(dose), '') is not null
                                      and nullif(btrim(receita_path), '') is not null))
);

-- RF12 a RF16: necessidade de um horário só
create table necessidades (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  criada_por      uuid   not null default auth.uid() references usuarios (id),
  recorrencia_id  bigint references recorrencias (id),  -- vazio = necessidade avulsa
  categoria       text not null
                  check (categoria in ('alimentacao', 'leite_materno', 'medicacao', 'higiene', 'sono', 'outros')),
  prioridade      text not null default 'normal' check (prioridade in ('baixa', 'normal', 'alta')),
  descricao       text not null check (btrim(descricao) <> ''),
  medicamento     text,
  dose            text,
  receita_path    text,
  previsto_para   timestamptz not null,
  status          text not null default 'pendente'
                  check (status in ('pendente', 'atendida', 'nao_executada')),
  criada_em       timestamptz not null default now(),
  check (categoria <> 'medicacao' or (nullif(btrim(medicamento), '') is not null
                                      and nullif(btrim(dose), '') is not null
                                      and nullif(btrim(receita_path), '') is not null))
);

-- RF17: a recorrência gera no máximo uma necessidade por horário (o gerador pode rodar de novo sem duplicar)
create unique index necessidades_uma_por_horario_da_recorrencia
  on necessidades (recorrencia_id, previsto_para)
  where recorrencia_id is not null;

-- RF16: o mesmo medicamento não aparece duas vezes no mesmo horário para a mesma criança
create unique index necessidades_medicacao_uma_por_horario
  on necessidades (crianca_id, lower(btrim(medicamento)), previsto_para)
  where categoria = 'medicacao';

create index necessidades_crianca_previsto on necessidades (crianca_id, previsto_para);
create index necessidades_pendentes on necessidades (previsto_para) where status = 'pendente';

-- RF13, RF19: quem atendeu e quando (no máximo um registro por necessidade)
create table atendimentos (
  necessidade_id  bigint primary key references necessidades (id),
  atendida_por    uuid not null default auth.uid() references usuarios (id),
  atendida_em     timestamptz not null default now()
);

-- RF18, RF19: não execução, guardada separada, com justificativa obrigatória
create table nao_execucoes (
  necessidade_id  bigint primary key references necessidades (id),
  registrada_por  uuid not null default auth.uid() references usuarios (id),
  registrada_em   timestamptz not null default now(),
  justificativa   text not null check (btrim(justificativa) <> '')
);

-- RF22: ausência por doença; o período é [inicio, fim)
create table ausencias (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrada_por  uuid   not null default auth.uid() references usuarios (id),
  motivo          text   not null check (btrim(motivo) <> ''),
  inicio          timestamptz not null,
  fim             timestamptz not null,
  atestado_path   text,                                 -- opcional, caminho no Storage
  registrada_em   timestamptz not null default now(),
  check (fim > inicio)
);

create index ausencias_crianca_periodo on ausencias (crianca_id, inicio, fim);

-- RF21: ocorrências
create table ocorrencias (
  id              bigint generated always as identity primary key,
  crianca_id      bigint not null references criancas (id),
  registrada_por  uuid   not null default auth.uid() references usuarios (id),
  tipo            text   not null check (btrim(tipo) <> ''),   -- queda, febre, mordida...
  descricao       text,
  ocorrida_em     timestamptz not null default now(),
  registrada_em   timestamptz not null default now()
);

create index ocorrencias_crianca_ocorrida on ocorrencias (crianca_id, ocorrida_em);

-- RF01, RF06, RF20, RF21: avisos para cada destinatário
create table notificacoes (
  id                  bigint generated always as identity primary key,
  destinatario_id     uuid not null references usuarios (id) on delete cascade,
  tipo                text not null check (tipo in ('pedido_cadastro', 'crianca_cadastrada', 'ocorrencia',
                                                    'necessidade_proxima', 'necessidade_atrasada')),
  pedido_cadastro_id  bigint references pedidos_cadastro (id) on delete cascade,
  crianca_id          bigint references criancas (id) on delete cascade,
  ocorrencia_id       bigint references ocorrencias (id) on delete cascade,
  necessidade_id      bigint references necessidades (id) on delete cascade,
  criada_em           timestamptz not null default now(),
  lida_em             timestamptz,
  -- cada tipo aponta para o registro que o originou
  check (case tipo
           when 'pedido_cadastro'    then pedido_cadastro_id is not null
           when 'crianca_cadastrada' then crianca_id is not null
           when 'ocorrencia'         then ocorrencia_id is not null
           else necessidade_id is not null
         end)
);

create index notificacoes_destinatario on notificacoes (destinatario_id, criada_em desc);

-- =====================================================================
-- 2. Funções auxiliares
--    security definer: leem as tabelas sem passar pelo RLS e evitam recursão nas políticas.
--    Todas exigem cadastro aprovado (RF01), direto ou via posso_ver_crianca().
--    Só authenticated pode executá-las (seção 6).
-- =====================================================================

create function meu_papel() returns text
language sql stable security definer set search_path = public as $$
  select papel from usuarios where id = auth.uid() and status_cadastro = 'aprovado'
$$;

create function sou_coordenador() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(meu_papel() = 'coordenador', false)
$$;

create function sou_responsavel(p_crianca bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(meu_papel() = 'pais', false)
     and exists (select 1 from responsaveis
                 where crianca_id = p_crianca and usuario_id = auth.uid())
$$;

-- RF02 e RF05: cuidador sem turma não enxerga criança nenhuma
create function cuido_da_crianca(p_crianca bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(meu_papel() = 'cuidador', false)
     and exists (select 1
                 from criancas c
                 join cuidadores_turmas ct on ct.turma_id = c.turma_id
                 where c.id = p_crianca and ct.cuidador_id = auth.uid())
$$;

create function posso_ver_crianca(p_crianca bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select sou_coordenador() or sou_responsavel(p_crianca) or cuido_da_crianca(p_crianca)
$$;

-- As duas abaixo só respondem para quem pode ver a criança (ou para o backend, sem auth.uid()).
create function crianca_da_necessidade(p_necessidade bigint) returns bigint
language sql stable security definer set search_path = public as $$
  select crianca_id from necessidades
  where id = p_necessidade
    and (auth.uid() is null or posso_ver_crianca(crianca_id))
$$;

-- RF22: a suspensão vale por horário. Um horário dentro de uma ausência fica suspenso
-- para sempre, inclusive depois que a ausência termina.
create function necessidade_suspensa(p_crianca bigint, p_momento timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select (auth.uid() is null or posso_ver_crianca(p_crianca))
     and exists (select 1 from ausencias
                 where crianca_id = p_crianca
                   and p_momento >= inicio
                   and p_momento <  fim)
$$;

-- =====================================================================
-- 3. Regras guardadas por gatilhos
--    Quando auth.uid() é nulo, quem escreve é o backend (service_role) ou o SQL Editor:
--    as regras de "quem pode" deixam passar, as de integridade valem para todos.
-- =====================================================================

-- Colunas que não mudam depois de gravadas (auditoria). Uso: execute function tg_colunas_fixas('col1', 'col2')
create function tg_colunas_fixas() returns trigger
language plpgsql as $$
declare
  c text;
begin
  foreach c in array tg_argv loop
    if to_jsonb(new) -> c is distinct from to_jsonb(old) -> c then
      raise exception 'A coluna % de % não pode ser alterada.', c, tg_table_name
        using errcode = '42501';
    end if;
  end loop;
  return new;
end $$;

-- "Quando foi gravado" é sempre a hora do servidor para quem usa o app (auth.uid() presente).
-- Uso: execute function tg_hora_do_servidor('registrado_em')
create function tg_hora_do_servidor() returns trigger
language plpgsql as $$
declare
  c text;
begin
  if auth.uid() is not null then
    foreach c in array tg_argv loop
      new := jsonb_populate_record(new, jsonb_build_object(c, now()));
    end loop;
  end if;
  return new;
end $$;

create function tg_atualizada_em() returns trigger
language plpgsql as $$
begin
  new.atualizada_em := now();
  return new;
end $$;

-- Registros de auditoria nunca são alterados nem apagados (RF19)
create function tg_somente_insercao() returns trigger
language plpgsql as $$
begin
  raise exception '% guarda histórico: não pode ser alterado nem apagado.', tg_table_name
    using errcode = '42501';
end $$;

create trigger alimentacoes_hora     before insert on alimentacoes     for each row execute function tg_hora_do_servidor('registrado_em');
create trigger sonos_hora            before insert on sonos            for each row execute function tg_hora_do_servidor('registrado_em');
create trigger trocas_fralda_hora    before insert on trocas_fralda    for each row execute function tg_hora_do_servidor('registrado_em');
create trigger humor_atividades_hora before insert on humor_atividades for each row execute function tg_hora_do_servidor('registrado_em');
create trigger fichas_saude_hora     before insert on fichas_saude     for each row execute function tg_hora_do_servidor('atualizada_em');
create trigger recorrencias_hora     before insert on recorrencias     for each row execute function tg_hora_do_servidor('criada_em', 'atualizada_em');
create trigger necessidades_hora     before insert on necessidades     for each row execute function tg_hora_do_servidor('criada_em');
create trigger ausencias_hora        before insert on ausencias        for each row execute function tg_hora_do_servidor('registrada_em');
create trigger ocorrencias_hora      before insert on ocorrencias      for each row execute function tg_hora_do_servidor('registrada_em');

-- 3.1 Acesso (RF01, RF05)

create function tg_avisa_pedido_cadastro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notificacoes (destinatario_id, tipo, pedido_cadastro_id)
  select id, 'pedido_cadastro', new.id
  from usuarios
  where papel = 'coordenador' and status_cadastro = 'aprovado';
  return null;
end $$;

create trigger avisa_pedido_cadastro
  after insert on pedidos_cadastro
  for each row when (new.status = 'pendente')
  execute function tg_avisa_pedido_cadastro();

create function tg_confere_papel() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_coluna text := tg_argv[0];
  v_papel  text := tg_argv[1];
  v_id     uuid := (to_jsonb(new) ->> v_coluna)::uuid;
begin
  if not exists (select 1 from usuarios where id = v_id and papel = v_papel) then
    raise exception 'O usuário informado em %.% precisa ter o perfil %.', tg_table_name, v_coluna, v_papel
      using errcode = '23514';
  end if;
  return new;
end $$;

create trigger cuidadores_turmas_so_cuidador
  before insert or update on cuidadores_turmas
  for each row execute function tg_confere_papel('cuidador_id', 'cuidador');

create trigger responsaveis_so_pais
  before insert or update on responsaveis
  for each row execute function tg_confere_papel('usuario_id', 'pais');

-- 3.2 Criança (RF03, RF06)

create function tg_crianca_antes_inserir() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null then
    new.cadastrada_por := auth.uid();
    new.cadastrada_em  := now();
  end if;
  new.enturmada_em := case when new.turma_id is null then null else now() end;
  return new;
end $$;

create trigger crianca_antes_inserir
  before insert on criancas
  for each row execute function tg_crianca_antes_inserir();

-- Quem cadastra vira responsável; o coordenador é avisado (RF06)
create function tg_crianca_depois_inserir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from usuarios where id = new.cadastrada_por and papel = 'pais') then
    insert into responsaveis (crianca_id, usuario_id) values (new.id, new.cadastrada_por);
  end if;

  insert into notificacoes (destinatario_id, tipo, crianca_id)
  select id, 'crianca_cadastrada', new.id
  from usuarios
  where papel = 'coordenador' and status_cadastro = 'aprovado';
  return null;
end $$;

create trigger crianca_depois_inserir
  after insert on criancas
  for each row execute function tg_crianca_depois_inserir();

-- Só o coordenador enturma (RF06)
create function tg_crianca_enturmacao() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.turma_id is distinct from old.turma_id then
    if auth.uid() is not null and not sou_coordenador() then
      raise exception 'Só o coordenador pode enturmar a criança.' using errcode = '42501';
    end if;
    new.enturmada_em := case when new.turma_id is null then null else now() end;
  else
    new.enturmada_em := old.enturmada_em;
  end if;
  return new;
end $$;

create trigger crianca_enturmacao
  before update on criancas
  for each row execute function tg_crianca_enturmacao();

create trigger criancas_colunas_fixas
  before update on criancas
  for each row execute function tg_colunas_fixas('cadastrada_por', 'cadastrada_em');

create trigger fichas_saude_colunas_fixas
  before update on fichas_saude
  for each row execute function tg_colunas_fixas('crianca_id');

create trigger fichas_saude_atualizada_em
  before update on fichas_saude
  for each row execute function tg_atualizada_em();

-- 3.3 Rotina (RF07 a RF10): quem registrou e quando não mudam

create trigger alimentacoes_colunas_fixas before update on alimentacoes
  for each row execute function tg_colunas_fixas('crianca_id', 'registrado_por', 'registrado_em');
create trigger sonos_colunas_fixas before update on sonos
  for each row execute function tg_colunas_fixas('crianca_id', 'registrado_por', 'registrado_em');
create trigger trocas_fralda_colunas_fixas before update on trocas_fralda
  for each row execute function tg_colunas_fixas('crianca_id', 'registrado_por', 'registrado_em');
create trigger humor_atividades_colunas_fixas before update on humor_atividades
  for each row execute function tg_colunas_fixas('crianca_id', 'registrado_por', 'registrado_em');

-- 3.4 Necessidades (RF06, RF12 a RF19)

-- Pais só enviam necessidade de criança enturmada (RF06)
create function tg_exige_crianca_enturmada() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Quem não é responsável pela criança recebe só o erro do RLS (não descobre se ela tem turma)
  if auth.uid() is not null and not sou_responsavel(new.crianca_id) then
    return new;
  end if;
  if not exists (select 1 from criancas where id = new.crianca_id and turma_id is not null) then
    raise exception 'A criança ainda não tem turma. Aguarde o coordenador enturmar para enviar necessidades.'
      using errcode = '23514';
  end if;
  return new;
end $$;

create trigger necessidades_exige_enturmada
  before insert on necessidades
  for each row execute function tg_exige_crianca_enturmada();

create trigger recorrencias_exige_enturmada
  before insert on recorrencias
  for each row execute function tg_exige_crianca_enturmada();

-- Depois de atendida ou não executada, a necessidade não muda mais.
-- O status só muda junto com o registro de auditoria correspondente.
create function tg_necessidade_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.status <> 'pendente' then
    raise exception 'Esta necessidade já está % e não pode mudar.', old.status using errcode = '42501';
  end if;

  if (new.crianca_id, new.criada_por, new.recorrencia_id, new.categoria, new.prioridade, new.descricao,
      new.medicamento, new.dose, new.receita_path, new.previsto_para, new.criada_em)
     is distinct from
     (old.crianca_id, old.criada_por, old.recorrencia_id, old.categoria, old.prioridade, old.descricao,
      old.medicamento, old.dose, old.receita_path, old.previsto_para, old.criada_em) then
    raise exception 'Só o status da necessidade pode mudar. Para mudar a regra, edite a recorrência.'
      using errcode = '42501';
  end if;

  if new.status = 'atendida'
     and not exists (select 1 from atendimentos where necessidade_id = new.id) then
    raise exception 'Para marcar como atendida, registre o atendimento.' using errcode = '23514';
  end if;

  if new.status = 'nao_executada'
     and not exists (select 1 from nao_execucoes where necessidade_id = new.id) then
    raise exception 'Para marcar como não executada, registre a justificativa.' using errcode = '23514';
  end if;

  return new;
end $$;

create trigger necessidade_status
  before update on necessidades
  for each row execute function tg_necessidade_status();

-- Quem executa é sempre cuidador, e o horário do registro é o do servidor
create function tg_atendimento_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.atendida_por := auth.uid();
    new.atendida_em  := now();
  end if;
  if not exists (select 1 from usuarios where id = new.atendida_por and papel = 'cuidador') then
    raise exception 'Só cuidadores marcam necessidades como atendidas.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger atendimento_antes
  before insert on atendimentos
  for each row execute function tg_atendimento_antes();

create function tg_nao_execucao_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    new.registrada_por := auth.uid();
    new.registrada_em  := now();
  end if;
  if not exists (select 1 from usuarios where id = new.registrada_por and papel = 'cuidador') then
    raise exception 'Só cuidadores marcam necessidades como não executadas.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger nao_execucao_antes
  before insert on nao_execucoes
  for each row execute function tg_nao_execucao_antes();

-- Fecha a necessidade junto com o registro. O "for update" faz dois cuidadores
-- clicando ao mesmo tempo esperarem um pelo outro: o segundo recebe erro (RF16).
create function tg_encerra_necessidade() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_novo_status text := tg_argv[0];
  v_n necessidades;
begin
  select * into v_n from necessidades where id = new.necessidade_id for update;

  if v_n.status <> 'pendente' then
    raise exception 'Esta necessidade já foi registrada como %.', v_n.status using errcode = '23505';
  end if;

  -- Necessidade suspensa não gera alerta nem pendência, mas pode ser registrada:
  -- se a criança voltar antes do fim da ausência, o atendimento fica guardado (RF19).
  update necessidades set status = v_novo_status where id = new.necessidade_id;
  return null;
end $$;

create trigger atendimento_encerra
  after insert on atendimentos
  for each row execute function tg_encerra_necessidade('atendida');

create trigger nao_execucao_encerra
  after insert on nao_execucoes
  for each row execute function tg_encerra_necessidade('nao_executada');

create trigger atendimentos_somente_insercao
  before update or delete on atendimentos
  for each row execute function tg_somente_insercao();

create trigger nao_execucoes_somente_insercao
  before update or delete on nao_execucoes
  for each row execute function tg_somente_insercao();

create trigger atendimentos_sem_truncate
  before truncate on atendimentos
  for each statement execute function tg_somente_insercao();

create trigger nao_execucoes_sem_truncate
  before truncate on nao_execucoes
  for each statement execute function tg_somente_insercao();

-- 3.5 Recorrência (RF17)

-- Gera as necessidades das recorrências ativas até p_ate (padrão: próximos 7 dias).
-- Só gera horários futuros. Pode rodar quantas vezes quiser: não duplica.
create function gerar_necessidades_recorrentes(p_ate date default null, p_recorrencia bigint default null)
returns int
language plpgsql security definer set search_path = public as $$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_ate  date := coalesce(p_ate, v_hoje + 7);
  v_qtd  int;
begin
  -- Trava as regras lidas. Sem isso, pausar, editar ou cancelar a recorrência durante
  -- a geração deixaria horários antigos pendentes (ou dose dupla de medicação).
  perform 1 from recorrencias
  where status = 'ativa' and (p_recorrencia is null or id = p_recorrencia)
  for share;

  insert into necessidades (crianca_id, criada_por, recorrencia_id, categoria, prioridade, descricao,
                            medicamento, dose, receita_path, previsto_para)
  select r.crianca_id, r.criada_por, r.id, r.categoria, r.prioridade, r.descricao,
         r.medicamento, r.dose, r.receita_path,
         (d.dia::date + h.hora) at time zone 'America/Sao_Paulo'
  from recorrencias r
  join criancas c on c.id = r.crianca_id and c.turma_id is not null
  cross join lateral generate_series(greatest(r.data_inicio, v_hoje),
                                     least(coalesce(r.data_fim, v_ate), v_ate),
                                     interval '1 day') as d(dia)
  cross join lateral unnest(r.horarios) as h(hora)
  where r.status = 'ativa'
    and (p_recorrencia is null or r.id = p_recorrencia)
    and extract(isodow from d.dia)::smallint = any (r.dias_semana)
    and (d.dia::date + h.hora) at time zone 'America/Sao_Paulo' > now()
  on conflict do nothing;

  get diagnostics v_qtd = row_count;
  return v_qtd;
end $$;

create function tg_recorrencia_antes_alterar() returns trigger
language plpgsql as $$
begin
  if old.status = 'cancelada' then
    raise exception 'Recorrência cancelada não pode ser alterada.' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger recorrencia_antes_alterar
  before update on recorrencias
  for each row execute function tg_recorrencia_antes_alterar();

create trigger recorrencias_colunas_fixas
  before update on recorrencias
  for each row execute function tg_colunas_fixas('crianca_id', 'criada_por', 'criada_em');

create trigger recorrencias_atualizada_em
  before update on recorrencias
  for each row execute function tg_atualizada_em();

-- Ao criar: gera os próximos horários.
-- Ao pausar, editar ou cancelar: apaga os horários futuros ainda pendentes e gera de novo se estiver ativa.
-- Horários já atendidos ou não executados ficam como estão (RF19).
create function tg_recorrencia_depois() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    delete from necessidades
    where recorrencia_id = new.id
      and status = 'pendente'
      and previsto_para > now();
  end if;

  if new.status = 'ativa' then
    perform gerar_necessidades_recorrentes(null, new.id);
  end if;
  return null;
end $$;

create trigger recorrencia_depois
  after insert or update on recorrencias
  for each row execute function tg_recorrencia_depois();

-- 3.6 Ausência e ocorrência (RF21, RF22)

create trigger ausencias_somente_insercao
  before update or delete on ausencias
  for each row execute function tg_somente_insercao();

-- Os pais são avisados no momento do registro (RF21)
create function tg_avisa_ocorrencia() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notificacoes (destinatario_id, tipo, ocorrencia_id, crianca_id)
  select r.usuario_id, 'ocorrencia', new.id, new.crianca_id
  from responsaveis r
  join usuarios u on u.id = r.usuario_id and u.status_cadastro = 'aprovado'
  where r.crianca_id = new.crianca_id;
  return null;
end $$;

create trigger avisa_ocorrencia
  after insert on ocorrencias
  for each row execute function tg_avisa_ocorrencia();

create trigger ocorrencias_colunas_fixas
  before update on ocorrencias
  for each row execute function tg_colunas_fixas('crianca_id', 'registrada_por', 'registrada_em');

-- 3.7 Alerta de horário (RF20): última barreira antes de gravar o aviso.
-- Alerta que não vale mais é descartado em silêncio, porque o status pode ter mudado
-- entre a consulta do job e a gravação.
create function tg_filtra_alerta() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_n necessidades;
begin
  if new.tipo not in ('necessidade_proxima', 'necessidade_atrasada') then
    return new;   -- avisos gerados pelos outros gatilhos; usuário direto é barrado pelo RLS
  end if;

  -- Alertas de horário só vêm do job do backend. Recusar antes de qualquer consulta
  -- evita que o usuário use a resposta para descobrir o status da necessidade.
  if auth.uid() is not null then
    raise exception 'Alertas de horário são gerados pelo sistema.' using errcode = '42501';
  end if;

  select * into v_n from necessidades where id = new.necessidade_id;

  -- Fluxo 8: sem alerta se o horário caiu numa ausência ou se a criança está ausente agora
  if v_n.status <> 'pendente'
     or necessidade_suspensa(v_n.crianca_id, v_n.previsto_para)
     or necessidade_suspensa(v_n.crianca_id, now())
     or (new.tipo = 'necessidade_atrasada' and now() <= v_n.previsto_para)
     or (new.tipo = 'necessidade_proxima'  and now() >  v_n.previsto_para)
     or not exists (select 1
                    from criancas c
                    join cuidadores_turmas ct on ct.turma_id = c.turma_id
                    where c.id = v_n.crianca_id and ct.cuidador_id = new.destinatario_id) then
    return null;
  end if;

  new.crianca_id := v_n.crianca_id;
  return new;
end $$;

create trigger filtra_alerta
  before insert on notificacoes
  for each row execute function tg_filtra_alerta();

-- =====================================================================
-- 4. Funções chamadas pelo app (RPC)
-- =====================================================================

-- RF01: botão "Cadastrar-se". Precisa de sessão: com a confirmação de e-mail ligada, o signUp
-- não devolve sessão, então o app chama esta função no primeiro login (nome e telefone
-- guardados nos metadados do signUp). Também serve para os pais recusados pedirem de novo.
create function pedir_cadastro(p_nome text, p_telefone text) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_status text;
  v_pedido bigint;
begin
  if auth.uid() is null then
    raise exception 'Crie o login (e-mail e senha) antes de pedir cadastro.' using errcode = '42501';
  end if;

  select status_cadastro into v_status from usuarios where id = auth.uid() for update;

  if not found then
    insert into usuarios (id, nome, telefone, papel, status_cadastro)
    values (auth.uid(), p_nome, p_telefone, 'pais', 'pendente');
  elsif v_status = 'recusado' then
    update usuarios
    set nome = p_nome, telefone = p_telefone, status_cadastro = 'pendente'
    where id = auth.uid();
  elsif v_status = 'pendente' then
    raise exception 'Seu cadastro já está aguardando aprovação do coordenador.' using errcode = '23505';
  else
    raise exception 'Seu cadastro já está aprovado.' using errcode = '23505';
  end if;

  insert into pedidos_cadastro (usuario_id) values (auth.uid()) returning id into v_pedido;
  return v_pedido;
end $$;

-- RF01: coordenador aprova ou recusa
create function decidir_pedido_cadastro(p_pedido bigint, p_aprovar boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_usuario uuid;
  v_status  text := case when p_aprovar then 'aprovado' else 'recusado' end;
begin
  if not sou_coordenador() then
    raise exception 'Só o coordenador decide pedidos de cadastro.' using errcode = '42501';
  end if;

  update pedidos_cadastro
  set status = v_status, decidido_por = auth.uid(), decidido_em = now()
  where id = p_pedido and status = 'pendente'
  returning usuario_id into v_usuario;

  if v_usuario is null then
    raise exception 'Pedido não encontrado ou já decidido.' using errcode = 'P0002';
  end if;

  update usuarios set status_cadastro = v_status where id = v_usuario;
end $$;

-- =====================================================================
-- 5. Visões (security_invoker: respeitam o RLS de quem consulta)
-- =====================================================================

-- RF14, RF19, RF22: status de cada necessidade, com auditoria e suspensão por ausência
create view necessidades_situacao with (security_invoker = true) as
select n.*,
       case when n.status = 'pendente' and necessidade_suspensa(n.crianca_id, n.previsto_para)
            then 'suspensa' else n.status end as situacao,
       a.atendida_por,
       a.atendida_em,
       ne.registrada_por as nao_executada_por,
       ne.registrada_em  as nao_executada_em,
       ne.justificativa
from necessidades n
left join atendimentos  a  on a.necessidade_id  = n.id
left join nao_execucoes ne on ne.necessidade_id = n.id;

-- RF11: linha do tempo do dia da criança
create view linha_do_tempo with (security_invoker = true) as
select t.*, (t.momento at time zone 'America/Sao_Paulo')::date as dia
from (
  select crianca_id, horario as momento, 'alimentacao' as tipo, id as registro_id,
         concat_ws(' · ', oferecido, 'aceitou: ' || aceitacao, mamadeira_ml || ' ml') as resumo
  from alimentacoes
  union all
  select crianca_id, inicio, 'sono', id,
         concat_ws(' · ', 'até ' || to_char(fim at time zone 'America/Sao_Paulo', 'HH24:MI'),
                   'qualidade: ' || qualidade)
  from sonos
  union all
  select crianca_id, horario, 'fralda', id, concat_ws(' · ', tipo, consistencia)
  from trocas_fralda
  union all
  select crianca_id, horario, 'humor_atividades', id, concat_ws(' · ', 'humor: ' || humor, atividades)
  from humor_atividades
  union all
  select crianca_id, previsto_para, 'necessidade', id,
         concat_ws(' · ', categoria, descricao, situacao, justificativa)
  from necessidades_situacao
  union all
  select crianca_id, ocorrida_em, 'ocorrencia', id, concat_ws(' · ', tipo, descricao)
  from ocorrencias
) t;

-- RF06: lista de crianças ainda sem turma
create view criancas_sem_turma with (security_invoker = true) as
select id, nome, data_nascimento, cadastrada_por, cadastrada_em
from criancas
where turma_id is null;

-- =====================================================================
-- 6. Permissões e Row Level Security (RF02)
-- =====================================================================

-- O Supabase já dá esses grants por padrão; ficam explícitos para o arquivo valer sozinho.
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- Notificação: o destinatário só marca como lida
revoke update on notificacoes from authenticated;
grant update (lida_em) on notificacoes to authenticated;

-- TRUNCATE pula os gatilhos por linha: só o dono do banco usa
revoke truncate on all tables in schema public from anon, authenticated;

-- Funções: ninguém executa por padrão (o Supabase expõe funções do public em /rpc).
-- authenticated recebe só as usadas pelas políticas e as RPCs do app.
-- O gerador roda pelo agendador (pg_cron ou Edge Function), nunca pelo app.
-- Gatilhos não precisam de EXECUTE para disparar.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function meu_papel(), sou_coordenador(), sou_responsavel(bigint), cuido_da_crianca(bigint),
                          posso_ver_crianca(bigint), crianca_da_necessidade(bigint),
                          necessidade_suspensa(bigint, timestamptz),
                          pedir_cadastro(text, text), decidir_pedido_cadastro(bigint, boolean)
  to authenticated;

alter table usuarios           enable row level security;
alter table pedidos_cadastro   enable row level security;
alter table turmas             enable row level security;
alter table cuidadores_turmas  enable row level security;
alter table criancas           enable row level security;
alter table responsaveis       enable row level security;
alter table fichas_saude       enable row level security;
alter table alimentacoes       enable row level security;
alter table sonos              enable row level security;
alter table trocas_fralda      enable row level security;
alter table humor_atividades   enable row level security;
alter table recorrencias       enable row level security;
alter table necessidades       enable row level security;
alter table atendimentos       enable row level security;
alter table nao_execucoes      enable row level security;
alter table ausencias          enable row level security;
alter table ocorrencias        enable row level security;
alter table notificacoes       enable row level security;

-- Usuários: cada um vê o próprio cadastro (inclusive pendente ou recusado, para a mensagem do login).
-- Ninguém grava direto: pedir_cadastro, decidir_pedido_cadastro e o backend (cadastro de cuidador).
create policy "vê o próprio cadastro; coordenador vê todos" on usuarios
  for select to authenticated using (id = auth.uid() or sou_coordenador());

create policy "vê o próprio pedido; coordenador vê todos" on pedidos_cadastro
  for select to authenticated using (usuario_id = auth.uid() or sou_coordenador());

-- Turmas
create policy "aprovado vê turmas" on turmas
  for select to authenticated using (meu_papel() is not null);
create policy "coordenador cria turma" on turmas
  for insert to authenticated with check (sou_coordenador());
create policy "coordenador altera turma" on turmas
  for update to authenticated using (sou_coordenador()) with check (sou_coordenador());
create policy "coordenador apaga turma" on turmas
  for delete to authenticated using (sou_coordenador());

create policy "cuidador vê as próprias turmas; coordenador vê todas" on cuidadores_turmas
  for select to authenticated using (cuidador_id = auth.uid() or sou_coordenador());
create policy "coordenador atribui cuidador" on cuidadores_turmas
  for insert to authenticated with check (sou_coordenador());
create policy "coordenador tira cuidador da turma" on cuidadores_turmas
  for delete to authenticated using (sou_coordenador());

-- Crianças
create policy "vê crianças que pode ver" on criancas
  for select to authenticated
  -- A segunda condição só vale na transação do cadastro (insert ... returning), antes de
  -- o gatilho gravar o responsável. Depois, quem foi desvinculado deixa de ver a criança.
  using (posso_ver_crianca(id)
         or (cadastrada_por = auth.uid() and cadastrada_em = now() and meu_papel() = 'pais'));
create policy "pais cadastram criança sem turma" on criancas
  for insert to authenticated
  with check (meu_papel() = 'pais' and cadastrada_por = auth.uid() and turma_id is null);
create policy "coordenador ou pais alteram a criança" on criancas
  for update to authenticated
  using (sou_coordenador() or sou_responsavel(id))
  with check (sou_coordenador() or sou_responsavel(id));

create policy "vê responsáveis das crianças que pode ver" on responsaveis
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "coordenador vincula responsável" on responsaveis
  for insert to authenticated with check (sou_coordenador());
create policy "coordenador desvincula responsável" on responsaveis
  for delete to authenticated using (sou_coordenador());

-- Ficha de saúde: pais escrevem, cuidadores da turma e coordenador leem
create policy "vê ficha das crianças que pode ver" on fichas_saude
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "pais criam a ficha" on fichas_saude
  for insert to authenticated with check (sou_responsavel(crianca_id));
create policy "pais alteram a ficha" on fichas_saude
  for update to authenticated using (sou_responsavel(crianca_id)) with check (sou_responsavel(crianca_id));

-- Rotina: cuidador da turma registra e corrige o que ele mesmo registrou; pais e coordenador leem
create policy "vê rotina" on alimentacoes for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "cuidador registra" on alimentacoes for insert to authenticated
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());
create policy "cuidador corrige o próprio registro" on alimentacoes for update to authenticated
  using (cuido_da_crianca(crianca_id) and registrado_por = auth.uid())
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());

create policy "vê rotina" on sonos for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "cuidador registra" on sonos for insert to authenticated
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());
create policy "cuidador corrige o próprio registro" on sonos for update to authenticated
  using (cuido_da_crianca(crianca_id) and registrado_por = auth.uid())
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());

create policy "vê rotina" on trocas_fralda for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "cuidador registra" on trocas_fralda for insert to authenticated
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());
create policy "cuidador corrige o próprio registro" on trocas_fralda for update to authenticated
  using (cuido_da_crianca(crianca_id) and registrado_por = auth.uid())
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());

create policy "vê rotina" on humor_atividades for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "cuidador registra" on humor_atividades for insert to authenticated
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());
create policy "cuidador corrige o próprio registro" on humor_atividades for update to authenticated
  using (cuido_da_crianca(crianca_id) and registrado_por = auth.uid())
  with check (cuido_da_crianca(crianca_id) and registrado_por = auth.uid());

-- Necessidades e recorrências: pais criam; cuidador só registra atendimento ou não execução
create policy "vê recorrências" on recorrencias
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "pais criam recorrência" on recorrencias
  for insert to authenticated with check (sou_responsavel(crianca_id) and criada_por = auth.uid());
create policy "pais pausam, editam ou cancelam" on recorrencias
  for update to authenticated using (sou_responsavel(crianca_id)) with check (sou_responsavel(crianca_id));

create policy "vê necessidades" on necessidades
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "pais enviam necessidade avulsa" on necessidades
  for insert to authenticated
  with check (sou_responsavel(crianca_id) and criada_por = auth.uid()
              and recorrencia_id is null and status = 'pendente');

create policy "vê atendimentos" on atendimentos
  for select to authenticated using (posso_ver_crianca(crianca_da_necessidade(necessidade_id)));
create policy "cuidador da turma atende" on atendimentos
  for insert to authenticated
  with check (cuido_da_crianca(crianca_da_necessidade(necessidade_id)) and atendida_por = auth.uid());

create policy "vê não execuções" on nao_execucoes
  for select to authenticated using (posso_ver_crianca(crianca_da_necessidade(necessidade_id)));
create policy "cuidador da turma registra não execução" on nao_execucoes
  for insert to authenticated
  with check (cuido_da_crianca(crianca_da_necessidade(necessidade_id)) and registrada_por = auth.uid());

-- Ausência e ocorrência
create policy "vê ausências" on ausencias
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "pais avisam ausência" on ausencias
  for insert to authenticated with check (sou_responsavel(crianca_id) and registrada_por = auth.uid());

create policy "vê ocorrências" on ocorrencias
  for select to authenticated using (posso_ver_crianca(crianca_id));
create policy "cuidador da turma registra ocorrência" on ocorrencias
  for insert to authenticated with check (cuido_da_crianca(crianca_id) and registrada_por = auth.uid());

-- Notificações: cada um vê e marca como lidas só as suas
create policy "vê as próprias notificações" on notificacoes
  for select to authenticated using (destinatario_id = auth.uid());
create policy "marca as próprias como lidas" on notificacoes
  for update to authenticated using (destinatario_id = auth.uid()) with check (destinatario_id = auth.uid());

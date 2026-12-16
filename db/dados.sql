-- SupaBaby: dados.sql
-- Dados de exemplo para testar os fluxos. Rode depois de schema.sql, uma vez, num banco vazio.
--
-- Antes, crie estes 9 usuários em Authentication > Users (e-mail e senha, "Auto Confirm User").
-- Não precisa copiar ids: o script acha cada um pelo e-mail.
--
--   coordenacao@supababy.test   Helena Prado      coordenador
--   ana@supababy.test           Ana Souza         cuidador, Berçário I A
--   bia@supababy.test           Beatriz Costa     cuidador, Berçário II A
--   carla@supababy.test         Carla Mendes      cuidador ainda sem turma (RF05: não vê criança nenhuma)
--   joana@supababy.test         Joana Lima        pais, aprovado (mãe da Alice)
--   caio@supababy.test          Caio Lima         pais, aprovado (pai da Alice)
--   marcos@supababy.test        Marcos Oliveira   pais, aprovado (pai do Theo e da Lara)
--   rafael@supababy.test        Rafael Dias       pais, cadastro pendente
--   bruno@supababy.test         Bruno Alves       pais, cadastro recusado
--
-- Os horários são relativos ao dia em que o script roda, no fuso America/Sao_Paulo.
-- Rode depois das 11h para a rotina de hoje não ficar no futuro.

do $$
declare
  v_faltando text;
begin
  select string_agg(e, ', ') into v_faltando
  from unnest(array['coordenacao@supababy.test', 'ana@supababy.test', 'bia@supababy.test',
                    'carla@supababy.test', 'joana@supababy.test', 'caio@supababy.test',
                    'marcos@supababy.test', 'rafael@supababy.test', 'bruno@supababy.test']) as e
  where not exists (select 1 from auth.users u where u.email = e);

  if v_faltando is not null then
    raise exception 'Crie antes em Authentication > Users: %', v_faltando;
  end if;
end $$;

-- 1. Usuários (RF01, RF05)
insert into usuarios (id, nome, telefone, papel, status_cadastro)
select u.id, v.nome, v.telefone, v.papel, v.status
from (values
  ('coordenacao@supababy.test', 'Helena Prado',    '(41) 90000-0001', 'coordenador', 'aprovado'),
  ('ana@supababy.test',         'Ana Souza',       '(41) 90000-0101', 'cuidador',    'aprovado'),
  ('bia@supababy.test',         'Beatriz Costa',   '(41) 90000-0102', 'cuidador',    'aprovado'),
  ('carla@supababy.test',       'Carla Mendes',    '(41) 90000-0103', 'cuidador',    'aprovado'),
  ('joana@supababy.test',       'Joana Lima',      '(41) 90000-0201', 'pais',        'aprovado'),
  ('caio@supababy.test',        'Caio Lima',       '(41) 90000-0202', 'pais',        'aprovado'),
  ('marcos@supababy.test',      'Marcos Oliveira', '(41) 90000-0203', 'pais',        'aprovado'),
  ('rafael@supababy.test',      'Rafael Dias',     '(41) 90000-0204', 'pais',        'pendente'),
  ('bruno@supababy.test',       'Bruno Alves',     '(41) 90000-0205', 'pais',        'recusado')
) as v(email, nome, telefone, papel, status)
join auth.users u on u.email = v.email;

-- Pedidos de cadastro dos pais. O do Rafael está pendente e gera aviso para a Helena.
insert into pedidos_cadastro (usuario_id, pedido_em, status, decidido_por, decidido_em)
select p.id,
       now() - v.dias_atras * interval '1 day',
       v.status,
       case when v.status <> 'pendente' then c.id end,
       case when v.status <> 'pendente' then now() - v.dias_atras * interval '1 day' + interval '3 hours' end
from (values
  ('Joana Lima',      30, 'aprovado'),
  ('Caio Lima',       30, 'aprovado'),
  ('Marcos Oliveira', 20, 'aprovado'),
  ('Bruno Alves',      5, 'recusado'),
  ('Rafael Dias',      0, 'pendente')
) as v(nome, dias_atras, status)
join usuarios p on p.nome = v.nome
cross join (select id from usuarios where papel = 'coordenador') c;

-- 2. Turmas e cuidadores (RF05, RF06)
insert into turmas (nome, faixa_etaria) values
  ('Berçário I A',  'bercario_1'),
  ('Berçário II A', 'bercario_2'),
  ('Maternal I A',  'maternal_1');

insert into cuidadores_turmas (cuidador_id, turma_id)
select u.id, t.id
from (values ('Ana Souza', 'Berçário I A'), ('Beatriz Costa', 'Berçário II A')) as v(cuidador, turma)
join usuarios u on u.nome = v.cuidador
join turmas t on t.nome = v.turma;

-- 3. Crianças (RF03). Entram sem turma; quem cadastra vira responsável e a Helena é avisada.
insert into criancas (nome, data_nascimento, cadastrada_por, cadastrada_em)
select v.nome, (current_date - v.idade)::date, u.id, now() - interval '15 days'
from (values
  ('Alice Lima',     interval '10 months', 'Joana Lima'),
  ('Theo Oliveira',  interval '20 months', 'Marcos Oliveira'),
  ('Lara Oliveira',  interval '30 months', 'Marcos Oliveira')   -- fica sem turma (RF06)
) as v(nome, idade, pais)
join usuarios u on u.nome = v.pais;

-- Caio também é responsável pela Alice
insert into responsaveis (crianca_id, usuario_id)
select c.id, u.id from criancas c, usuarios u
where c.nome = 'Alice Lima' and u.nome = 'Caio Lima';

-- Enturmação pelo coordenador (RF06). A Lara continua em criancas_sem_turma.
update criancas set turma_id = (select id from turmas where nome = 'Berçário I A')  where nome = 'Alice Lima';
update criancas set turma_id = (select id from turmas where nome = 'Berçário II A') where nome = 'Theo Oliveira';

-- 4. Fichas de saúde (RF04)
insert into fichas_saude (crianca_id, alergias, restricoes_alimentares, condicoes_saude,
                          tipo_sanguineo, plano_saude, pediatra_nome, pediatra_telefone)
select c.id, v.alergias, v.restricoes, v.condicoes, v.sangue, v.plano, v.pediatra, v.tel
from (values
  ('Alice Lima',    'Proteína do leite de vaca (APLV)', 'Sem leite de vaca e derivados', null,
                    'O+', 'Unimed Curitiba', 'Dra. Paula Tanaka', '(41) 3000-1000'),
  ('Theo Oliveira', null, null, 'Bronquite; usa bombinha só com receita',
                    'A+', null, 'Dr. Sérgio Ramos', '(41) 3000-2000'),
  ('Lara Oliveira', 'Dipirona', null, null,
                    'A+', null, 'Dr. Sérgio Ramos', '(41) 3000-2000')
) as v(nome, alergias, restricoes, condicoes, sangue, plano, pediatra, tel)
join criancas c on c.nome = v.nome;

-- Atalho para "hoje às HH:MI" no fuso da creche
create temporary table hoje as
select (now() at time zone 'America/Sao_Paulo')::date as dia;

-- 5. Rotina de hoje da Alice, registrada pela Ana (RF07 a RF10)
insert into alimentacoes (crianca_id, registrado_por, horario, oferecido, aceitacao, mamadeira_ml)
select c.id, u.id, (h.dia + time '08:30') at time zone 'America/Sao_Paulo',
       'Mamadeira de fórmula extensamente hidrolisada (APLV)', 'tudo', 180
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

insert into alimentacoes (crianca_id, registrado_por, horario, oferecido, aceitacao)
select c.id, u.id, (h.dia + time '11:00') at time zone 'America/Sao_Paulo',
       'Papinha de mandioquinha com frango', 'metade'
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

insert into sonos (crianca_id, registrado_por, inicio, fim, qualidade)
select c.id, u.id,
       (h.dia + time '09:00') at time zone 'America/Sao_Paulo',
       (h.dia + time '10:15') at time zone 'America/Sao_Paulo',
       'boa'
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

insert into trocas_fralda (crianca_id, registrado_por, horario, tipo, consistencia)
select c.id, u.id, (h.dia + v.hora) at time zone 'America/Sao_Paulo', v.tipo, v.consistencia
from (values (time '08:00', 'xixi', null), (time '10:30', 'coco', 'pastosa, normal')) as v(hora, tipo, consistencia),
     criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

insert into humor_atividades (crianca_id, registrado_por, horario, humor, atividades)
select c.id, u.id, (h.dia + time '10:20') at time zone 'America/Sao_Paulo',
       'feliz', 'Música com chocalhos e tapete sensorial'
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

-- 6. Necessidades (RF12 a RF19)

-- Recorrência da Alice: mamadeira às 10h, de segunda a sexta, sem data final (RF17).
-- Ao ser criada, já gera os horários dos próximos 7 dias.
insert into recorrencias (crianca_id, criada_por, categoria, prioridade, descricao, horarios, dias_semana, data_inicio)
select c.id, u.id, 'alimentacao', 'normal', 'Mamadeira de fórmula extensamente hidrolisada (APLV), 180 ml',
       array[time '10:00'], array[1, 2, 3, 4, 5]::smallint[], h.dia
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Joana Lima';

-- Após configurar o Storage, rode scripts/preparar-anexos-exemplo.mjs para os dois PDFs.
-- Recorrência do Theo: antibiótico às 8h e às 16h, por 7 dias (RF16 e RF17).
-- Os horários que caem na ausência abaixo aparecem como suspensos (RF22).
insert into recorrencias (crianca_id, criada_por, categoria, prioridade, descricao,
                          medicamento, dose, receita_path, horarios, dias_semana, data_inicio, data_fim)
select c.id, u.id, 'medicacao', 'alta', 'Antibiótico para otite',
       'Amoxicilina 250 mg/5 ml', '5 ml',
       format('criancas/%s/receita/fdddda29-cc84-4917-b24f-0e83c88804ac-receita-exemplo.pdf', c.id),
       array[time '08:00', time '16:00'], array[1, 2, 3, 4, 5, 6, 7]::smallint[], h.dia, h.dia + 6
from criancas c, usuarios u, hoje h
where c.nome = 'Theo Oliveira' and u.nome = 'Marcos Oliveira';

-- Avulsas de hoje da Alice
insert into necessidades (crianca_id, criada_por, categoria, prioridade, descricao, previsto_para)
select c.id, u.id, v.categoria, v.prioridade, v.descricao, (h.dia + v.hora) at time zone 'America/Sao_Paulo'
from (values
  ('leite_materno', 'alta',   'Leite materno congelado, 150 ml (aquecer em banho-maria)', time '08:15'),
  ('higiene',       'normal', 'Passar pomada contra assadura em toda troca',              time '07:45'),
  ('outros',        'baixa',  'Trocar a roupa depois do almoço',                          time '13:00')
) as v(categoria, prioridade, descricao, hora),
     criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Joana Lima';

-- Leite materno atendido pela Ana (RF13, RF19)
insert into atendimentos (necessidade_id, atendida_por, atendida_em)
select n.id, u.id, (h.dia + time '08:20') at time zone 'America/Sao_Paulo'
from necessidades n, usuarios u, hoje h
where n.categoria = 'leite_materno' and u.nome = 'Ana Souza';

-- Pomada não executada, com justificativa (RF18, RF19)
insert into nao_execucoes (necessidade_id, registrada_por, registrada_em, justificativa)
select n.id, u.id, (h.dia + time '08:05') at time zone 'America/Sao_Paulo',
       'A pomada não veio na mochila hoje.'
from necessidades n, usuarios u, hoje h
where n.categoria = 'higiene' and u.nome = 'Ana Souza';

-- 7. Ausência do Theo: hoje e amanhã, por doença, com atestado (RF22)
insert into ausencias (crianca_id, registrada_por, motivo, inicio, fim, atestado_path)
select c.id, u.id, 'Febre e otite; em tratamento em casa',
       h.dia::timestamp at time zone 'America/Sao_Paulo',
       (h.dia + 2)::timestamp at time zone 'America/Sao_Paulo',
       format('criancas/%s/atestado/6b6d0c87-daac-4b36-b4ec-dde5fd2021de-atestado-exemplo.pdf', c.id)
from criancas c, usuarios u, hoje h
where c.nome = 'Theo Oliveira' and u.nome = 'Marcos Oliveira';

-- 8. Ocorrência da Alice: Joana e Caio são avisados na hora (RF21)
insert into ocorrencias (crianca_id, registrada_por, tipo, descricao, ocorrida_em)
select c.id, u.id, 'mordida',
       'Mordida leve no braço durante a brincadeira. Feita compressa fria; sem marca depois de 20 minutos.',
       (h.dia + time '10:40') at time zone 'America/Sao_Paulo'
from criancas c, usuarios u, hoje h
where c.nome = 'Alice Lima' and u.nome = 'Ana Souza';

drop table hoje;

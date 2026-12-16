-- Atualização exclusiva da carga antiga de desenvolvimento. Envie antes os
-- dois PDFs com scripts/preparar-anexos-exemplo.mjs. Não execute dados.sql novamente.
begin;
set local lock_timeout = '5s';
do $$
declare
  theo bigint;
  marcos uuid;
  serie bigint;
  ausencia bigint;
  receita text;
  atestado text;
begin
  select c.id, u.id into strict theo, marcos
  from public.criancas c join auth.users u on u.id = c.cadastrada_por
  where c.nome = 'Theo Oliveira' and u.email = 'marcos@supababy.test';
  receita := format('criancas/%s/receita/fdddda29-cc84-4917-b24f-0e83c88804ac-receita-exemplo.pdf', theo);
  atestado := format('criancas/%s/atestado/6b6d0c87-daac-4b36-b4ec-dde5fd2021de-atestado-exemplo.pdf', theo);
  if (select count(*) from storage.objects where bucket_id = 'anexos' and name in (receita, atestado)) <> 2 then
    raise exception 'Confira os dois PDFs no bucket anexos antes de atualizar a carga.';
  end if;

  -- A edição normal da série regeraria a agenda. Bloqueie gravações concorrentes
  -- até o commit e preserve os IDs, horários e desfechos dos exemplos originais.
  lock table public.recorrencias, public.necessidades, public.ausencias in share row exclusive mode;
  select id into strict serie from public.recorrencias
  where crianca_id = theo and criada_por = marcos and categoria = 'medicacao'
    and descricao = 'Antibiótico para otite' and receita_path in ('receitas/theo-amoxicilina.pdf', receita);
  select id into strict ausencia from public.ausencias
  where crianca_id = theo and registrada_por = marcos and motivo = 'Febre e otite; em tratamento em casa'
    and atestado_path in ('atestados/theo-otite.pdf', atestado);

  if exists (select from public.necessidades where recorrencia_id = serie
             and receita_path = 'receitas/theo-amoxicilina.pdf' and status <> 'pendente') then
    raise exception 'A série antiga contém desfechos. Preserve o histórico e revise a carga.';
  end if;
  if not exists (select from public.recorrencias where id = serie and receita_path <> receita)
     and not exists (select from public.necessidades where recorrencia_id = serie and receita_path = 'receitas/theo-amoxicilina.pdf')
     and not exists (select from public.ausencias where id = ausencia and atestado_path <> atestado) then
    return;
  end if;

  -- Somente os três gatilhos que impedem esta correção de caminhos. Em caso
  -- de erro, o PostgreSQL desfaz os UPDATEs e as alterações nos gatilhos juntos.
  alter table public.recorrencias disable trigger recorrencia_depois;
  update public.recorrencias set receita_path = receita
  where id = serie and receita_path = 'receitas/theo-amoxicilina.pdf';
  alter table public.recorrencias enable trigger recorrencia_depois;

  alter table public.necessidades disable trigger necessidade_status;
  update public.necessidades set receita_path = receita
  where recorrencia_id = serie and crianca_id = theo and criada_por = marcos
    and status = 'pendente' and receita_path = 'receitas/theo-amoxicilina.pdf';
  alter table public.necessidades enable trigger necessidade_status;

  alter table public.ausencias disable trigger ausencias_somente_insercao;
  update public.ausencias set atestado_path = atestado
  where id = ausencia and atestado_path = 'atestados/theo-otite.pdf';
  alter table public.ausencias enable trigger ausencias_somente_insercao;
end $$;
commit;

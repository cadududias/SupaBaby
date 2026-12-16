-- Bases existentes. Antes de aplicar, confira se há duplicatas com a consulta abaixo.
-- select crianca_id, count(*) from public.sonos where fim is null
-- group by crianca_id having count(*) > 1;
-- Se houver, confirme os horários reais com a equipe antes de encerrar os registros.
-- A criação do índice falha em caso de duplicidade e não altera dados históricos.
create unique index if not exists sonos_um_aberto_por_crianca
  on public.sonos (crianca_id) where fim is null;

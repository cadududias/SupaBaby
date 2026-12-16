# SupaBaby — Contrato de rotas e funções

Este acordo permite montar as telas com dados de exemplo e desenvolver a API em paralelo. Segue o [modelo da Aula 2](https://claude.ai/artifact/XuyV4qBGPfNXppfNXK8ToD#rotas) e usa os [requisitos](requisitos-funcionais.md), os [fluxos](02-jornada-e-fluxo.md), o [modelo de dados](03-modelo-de-dados.md) e o [schema SQL](../db/schema.sql).

## Convenções

- No Next.js, cada caminho corresponde a `app/api/.../route.js`. Por exemplo, `POST /api/necessidades/[id]/desfecho` fica em `app/api/necessidades/[id]/desfecho/route.js`.
- O Supabase Auth cuida de criar login, entrar e sair com e-mail e senha. A API usa o cookie de sessão e as políticas de acesso do banco (RLS). Toda rota sem sessão devolve `401`. Apenas a consulta do próprio acesso e o pedido de cadastro dispensam aprovação.
- **Pais** só acessam suas crianças. **Cuidador** só acessa crianças das turmas atribuídas. **Coordenação** acessa todas. **Todos** respeita esses vínculos. Uma lista vazia retorna `200 []`, inclusive para cuidador sem turma.
- O servidor identifica autor, papel e horário de auditoria. O corpo só aceita os campos indicados. Os IDs de usuários são UUIDs. Os demais IDs dos exemplos são números. O sufixo `?` indica campo opcional.
- Instantes em ISO 8601 com fuso, como `2026-12-15T10:00:00-03:00`. O filtro `data` usa `AAAA-MM-DD` em `America/Sao_Paulo`, da meia-noite inclusive até a próxima meia-noite exclusiva. Horários semanais usam `HH:mm` local.
- Erros em JSON, por exemplo `{"codigo":"SEM_SESSAO","mensagem":"Entre para continuar."}`. Além dos erros listados, valem `401` sem sessão, `403` por perfil ou aprovação, `404` para recurso inexistente ou fora do vínculo e `400` para formato inválido. As tabelas destacam os erros específicos de cada operação.

## Rotas

### Acesso, turmas e crianças (RF01 a RF06)

| Método | Rota | Quem pode | Envia | Recebe (sucesso) | Erros |
|---|---|---|---|---|---|
| GET | `/api/me` | Com sessão | — | 200 `{id,nome,papel,status_cadastro}` ou `null` sem perfil | 401 |
| POST | `/api/pedidos-cadastro` | Com sessão, sem perfil ou recusado | `{nome,telefone?}` | 201 `{id,status:"pendente"}` | 409 pendente ou aprovado |
| GET | `/api/pedidos-cadastro` | Coordenação | `?status=pendente` | 200 `[{id,usuario_id,nome,telefone,pedido_em,status}]` | 403 |
| PATCH | `/api/pedidos-cadastro/[id]` | Coordenação | `{aprovar:true}` ou `{aprovar:false}` | 200 `{id,status}` | 404 ausente ou já decidido |
| GET | `/api/turmas` | Coordenação e cuidador | — | 200 `[{id,nome,faixa_etaria}]`, só atribuídas para cuidador | 403 |
| POST | `/api/turmas` | Coordenação | `{nome,faixa_etaria}` | 201 `{id,nome,faixa_etaria}` | 409 nome repetido |
| GET | `/api/cuidadores` | Coordenação | — | 200 `[{id,nome,telefone,turma_ids}]` | 403 |
| POST | `/api/cuidadores` | Coordenação | `{nome,email,telefone?}` | 201 `{id,nome,status_cadastro:"aprovado",turma_ids:[]}` | 409 e-mail em uso |
| PUT | `/api/cuidadores/[id]/turmas/[turmaId]` | Coordenação | — | 200 `{cuidador_id,turma_id}`, inclusive se já vinculado | 404 |
| GET | `/api/criancas` | Todos | `?turma_id=3` opcional ou `?sem_turma=true` para coordenação | 200 `[{id,nome,data_nascimento,turma_id}]` | 400 filtros incompatíveis |
| POST | `/api/criancas` | Pais | `{nome,data_nascimento}` | 201 `{id,nome,data_nascimento,turma_id:null}` | 400 |
| PATCH | `/api/criancas/[id]/turma` | Coordenação | `{turma_id}` | 200 `{id,turma_id,enturmada_em}` na primeira enturmação | 404 se indisponível ou já enturmada |
| GET | `/api/coordenacao/painel` | Coordenação | `?contadores=true` opcional | 200 `{pedidos,semTurma,atrasadas,ocorrencias}`. Com `contadores=true`, apenas `{pedidos,semTurma}` | 403 |
| GET | `/api/criancas/[id]/saude` | Todos | — | 200 ficha ou `null` | 404 |
| PUT | `/api/criancas/[id]/saude` | Pais | Ficha completa | 200 ficha salva | 400 |

O pedido usa `pedir_cadastro` e a decisão usa `decidir_pedido_cadastro`. A tela explica a pendência ou recusa e só oferece novo pedido após recusa ou sem perfil. O banco avisa a coordenação sobre pedidos e novas crianças e vincula o responsável que cadastrou a criança. A criação do login do cuidador exige operação administrativa no servidor após conferir o coordenador. O modo de entrega do primeiro acesso ainda precisa ser definido.

Faixas válidas são `bercario_1`, `bercario_2` e `maternal_1`. A ficha contém `alergias`, `restricoes_alimentares`, `condicoes_saude`, `tipo_sanguineo`, `plano_saude`, `pediatra_nome` e `pediatra_telefone`. Use `null` para campos sem informação.

### Rotina e agenda (RF07 a RF11)

| Método | Rota | Quem pode | Envia | Recebe (sucesso) | Erros |
|---|---|---|---|---|---|
| POST | `/api/criancas/[id]/alimentacoes` | Cuidador | `{horario,oferecido,aceitacao,mamadeira_ml?}` | 201 registro | 400 volume inválido |
| POST | `/api/criancas/[id]/sonos` | Cuidador | `{inicio,fim?,qualidade?}` | 201 registro | 409 SONO_EM_ABERTO, 422 fim inválido |
| GET | `/api/criancas/[id]/sonos` | Cuidador | `?abertos=true` obrigatório | 200 `[{id,crianca_id,inicio,fim:null,qualidade,registrado_por,registrado_em}]` | 400 filtro ausente ou inválido, 404 |
| PATCH | `/api/sonos/[id]` | Cuidador autor | `{fim,qualidade}` | 200 registro atualizado | 403, 422 |
| POST | `/api/criancas/[id]/fraldas` | Cuidador | `{horario,tipo,consistencia?}` | 201 registro | 400 tipo inválido |
| POST | `/api/criancas/[id]/humor-atividades` | Cuidador | `{horario,humor?,atividades?}` | 201 registro | 422 ambos vazios |
| GET | `/api/criancas/[id]/agenda` | Todos | `?data=2026-12-15` | 200 eventos de `linha_do_tempo` por momento crescente | 404 |

Cada registro devolve os campos enviados mais `id`, `crianca_id`, `registrado_por` e `registrado_em`. Aceitação admite `tudo`, `metade` ou `recusou`. A mamadeira usa ml inteiros positivos. A troca admite `xixi` ou `coco`. Cada criança pode ter um único sono em aberto. Em bases existentes, aplique [a migração](../db/sono-aberto.sql) antes de publicar a API.

Ao abrir ou recarregar a rotina, a tela consulta os sonos com `fim IS NULL` da criança, em ordem de início, inclusive os iniciados em dias anteriores. Exibe “Encerrar sono” somente quando `registrado_por` coincide com o `id` de `GET /api/me`. O PATCH usa o ID do sono e o servidor confere novamente a turma e a autoria.

#### Exemplo de resposta de GET /api/criancas/7/agenda?data=2026-12-15

~~~json
[
  {"crianca_id":7,"dia":"2026-12-15","momento":"2026-12-15T08:30:00-03:00","tipo":"alimentacao","registro_id":12,"resumo":"Fruta · aceitou: tudo"},
  {"crianca_id":7,"dia":"2026-12-15","momento":"2026-12-15T10:00:00-03:00","tipo":"necessidade","registro_id":42,"resumo":"leite_materno · Mamadeira · atendida"},
  {"crianca_id":7,"dia":"2026-12-15","momento":"2026-12-15T11:00:00-03:00","tipo":"ocorrencia","registro_id":8,"resumo":"Queda · Família avisada"}
]
~~~

A tela usa `tipo` e `registro_id` juntos como chave. A agenda serve para o resumo diário e pode ser consultada novamente após um evento do Realtime. O status estruturado vem da consulta de necessidades.

### Necessidades, saúde e avisos (RF12 a RF22)

| Método | Rota | Quem pode | Envia | Recebe (sucesso) | Erros |
|---|---|---|---|---|---|
| GET | `/api/criancas/[id]/necessidades` | Todos | `?data=2026-12-15` | 200 lista de `necessidades_situacao` por horário | 404 |
| POST | `/api/criancas/[id]/necessidades` | Pais | Dados comuns e `previsto_para` | 201 necessidade pendente | 409 medicação duplicada, 422 sem turma ou dados incompletos |
| POST | `/api/necessidades/[id]/desfecho` | Cuidador | `{resultado,justificativa?}` | 201 desfecho com autoria e hora | 409, 422 |
| GET | `/api/criancas/[id]/recorrencias` | Todos | — | 200 lista de recorrências com `horarios_ignorados` por série | 404 |
| POST | `/api/criancas/[id]/recorrencias` | Pais | Dados comuns e calendário | 201 recorrência ativa com `horarios_ignorados` | 422 sem turma ou regra inválida |
| PATCH | `/api/recorrencias/[id]` | Pais | Campos alterados ou `{status}` | 200 recorrência atualizada com `horarios_ignorados` | 409 cancelada, 422 regra inválida |
| POST | `/api/criancas/[id]/anexos` | Pais | Multipart com `arquivo` e `tipo` (receita ou atestado) | 201 `{path}` privado | 400 |
| GET | `/api/criancas/[id]/anexos` | Todos | `?tipo=receita&registro_id=42` | 200 arquivo da necessidade ou, para atestado, da ausência | 404 |
| POST | `/api/criancas/[id]/ocorrencias` | Cuidador | `{tipo,descricao?,ocorrida_em?}` | 201 `{id,crianca_id,tipo,descricao,ocorrida_em}` | 400 |
| GET | `/api/criancas/[id]/ausencias` | Todos | — | 200 `[{id,inicio,fim,motivo,atestado_path}]` | 404 |
| GET | `/api/criancas/[id]/ausencias` | Pais | `?previa=true&inicio=...&fim=...` | 200 `{suspensas}` com as pendências em todo o intervalo, do início inclusivo ao fim exclusivo | 422 período inválido |
| POST | `/api/criancas/[id]/ausencias` | Pais | `{motivo,inicio,fim,atestado_path?}` | 201 ausência com ID, `crianca_id` e `suspensas` recontadas antes da gravação (`null` se a contagem falhar) | 422 fim anterior ou igual ao início |
| GET | `/api/notificacoes` | Destinatário | — | 200 lista dos próprios avisos, mais recentes primeiro | 401 |
| GET | `/api/notificacoes` | Destinatário | `?pagina=true` e, nas páginas seguintes, `antes` e `id` de `proxima` | 200 `{avisos,proxima}`, até 50 itens, cursor nulo na última página | 400, 401 |
| GET | `/api/notificacoes` | Destinatário | `?resumo=true` | 200 `{naoLidos}` de todas as crianças do destinatário | 401 |
| PATCH | `/api/notificacoes/[id]` | Destinatário | `{lida:true}` | 200 `{id,lida_em}` | 404 |

**Dados comuns.** Envie `categoria`, `descricao` e `prioridade` (padrão `normal`, também aceita `baixa` e `alta`). Categorias válidas são `alimentacao`, `leite_materno`, `medicacao`, `higiene`, `sono` e `outros`. Para `medicacao`, inclua `medicamento`, `dose` e `receita_path`. A mesma criança só pode ter uma necessidade do mesmo medicamento no mesmo instante, ignorando caixa e espaços nas pontas do nome.

**Calendário.** Exemplo de repetição de segunda a sexta, sem data final.

~~~json
{
  "categoria": "leite_materno",
  "descricao": "Mamadeira",
  "prioridade": "normal",
  "horarios": ["10:00", "15:00"],
  "dias_semana": [1, 2, 3, 4, 5],
  "data_inicio": "2026-12-14",
  "data_fim": null
}
~~~

Os dias vão de 1 (segunda) a 7 (domingo). A data final é inclusiva. Ao editar, pausar ou cancelar, o banco remove as pendências futuras da série e preserva o histórico. Uma série `ativa` gera novos horários, inclusive ao retomar uma série `pausada`. Uma série `cancelada` é definitiva. O agendamento diário chama `gerar_necessidades_recorrentes`.

**Conflitos de medicação.** Cada recorrência devolve `id`, `status`, dados comuns, calendário e `horarios_ignorados`. A série pode ser salva mesmo quando todos os horários conflitam. O gerador usa `ON CONFLICT DO NOTHING` e retorna apenas a quantidade inserida. Após salvar e a cada listagem, a API calcula os conflitos atuais para incluir também os que surgirem na geração diária.

Para cada série ativa de medicação, compare os instantes futuros previstos pelo calendário até o sétimo dia à frente inclusive, em São Paulo, com as necessidades gravadas. Liste uma vez, em ordem crescente, cada instante ocupado pelo mesmo medicamento da criança em uma necessidade avulsa ou de outra série. Exclua horários já gerados pela própria série. Devolva `[]` nos demais casos.

Por exemplo, se a série prevê 10h e 15h e só as 10h conflitam, a resposta inclui `"horarios_ignorados":["2026-12-15T10:00:00-03:00"]`. Ao salvar e ao listar, a tela mostra aos pais os dias e horários afetados com o aviso “Já existe um registro desse medicamento nesses horários. A série não criou outra dose. Confira o registro na agenda.”

**Arquivos e avisos.** Antes de aceitar um caminho, a API deve conferir o vínculo do arquivo com a criança e a finalidade. O download resolve o caminho pelo registro autorizado. O Storage privado e suas políticas ainda dependem de configuração. O banco gera o aviso aos responsáveis no registro da ocorrência. Um processo agendado verifica os horários e a turma atual antes de inserir alertas. A antecedência e a repetição continuam [em aberto](03-modelo-de-dados.md#6-decisões-em-aberto).

## Detalhe de POST /api/necessidades/[id]/desfecho

O cuidador registra um único resultado para o horário. Por exemplo, para a necessidade 42, a tela envia um dos dois corpos abaixo.

~~~json
{"resultado":"atendida"}
~~~

~~~json
{"resultado":"nao_executada","justificativa":"A família buscou a criança antes do horário."}
~~~

Para a segunda opção, a resposta é `201 Created`.

~~~json
{
  "necessidade_id": 42,
  "situacao": "nao_executada",
  "atendida_por": null,
  "atendida_em": null,
  "nao_executada_por": "f0000000-0000-4000-8000-000000000001",
  "nao_executada_em": "2026-12-15T10:02:00-03:00",
  "justificativa": "A família buscou a criança antes do horário."
}
~~~

Para `atendida`, a resposta preenche `atendida_por` e `atendida_em` e devolve os três campos de não execução como `null`.

| Status | `codigo` | `mensagem` |
|---|---|---|
| 400 | `RESULTADO_INVALIDO` | Escolha atendida ou não executada. |
| 401 | `SEM_SESSAO` | Entre para continuar. |
| 403 | `ACESSO_NEGADO` | Apenas cuidadores aprovados podem registrar o resultado. |
| 404 | `NECESSIDADE_NAO_ENCONTRADA` | Necessidade não encontrada. |
| 409 | `JA_REGISTRADA` | Esta necessidade já tem um resultado. Atualize a agenda. |
| 422 | `JUSTIFICATIVA_OBRIGATORIA` | Informe por que a necessidade não foi executada. |

~~~mermaid
sequenceDiagram
    participant T as Tela
    participant A as API
    participant R as lib/regras.js
    participant B as Supabase
    T->>A: POST /api/necessidades/42/desfecho
    A->>B: Conferir sessão, perfil e necessidade com RLS
    B-->>A: Cuidador da turma e status armazenado
    A->>R: validarDesfecho(status, resultado, justificativa)
    alt Regra inválida
        A-->>T: 400, 409 ou 422 com código e mensagem
    else Regra válida
        A->>B: Inserir em atendimentos ou nao_execucoes
        alt Outro cuidador registrou primeiro
            B-->>A: Conflito 23505
            A-->>T: 409 JA_REGISTRADA
        else Inserção confirmada
            B-->>A: Gatilho encerra a necessidade
            A->>B: Consultar necessidades_situacao
            B-->>A: Resultado, pessoa e instante
            A-->>T: 201 com o desfecho
        end
    end
~~~

O gatilho `tg_encerra_necessidade` bloqueia a linha durante a decisão. Assim, mesmo que duas telas leiam `pendente`, apenas uma grava o resultado. A API nunca atualiza diretamente o status. Para o desfecho vale o `status` armazenado. Para a lista de pendências vale a `situacao` calculada, que pode ser `suspensa` mesmo quando o status ainda é `pendente`.

## Funções de regra de negócio em `lib/regras.js`

Estas assinaturas definem funções puras. A rota fornece os dados e o relógio. As funções não consultam o banco, a tela nem a hora do computador. Validadores devolvem `null` quando o dado é válido ou o primeiro código de erro na ordem indicada.

| Função | Regra | Recebe | Devolve |
|---|---|---|---|
| `podePedirCadastro(status)` | RF01 | Status ou `null` sem perfil | `true` apenas sem perfil ou após recusa |
| `periodoValido(inicio, fim)` | RF08, RF22 | Dois instantes | `true` se fim for posterior ao início. Para sono aberto, validar só ao informar fim |
| `temHumorOuAtividade(humor, atividades)` | RF10 | Humor permitido ou nulo e texto opcional | `true` com humor ou atividade não vazia após remover espaços externos |
| `validarNecessidade(turmaId, dados)` | RF06, RF12, RF15, RF16 | Turma da criança e dados comuns já tipados | `SEM_TURMA`, `DESCRICAO_OBRIGATORIA`, `MEDICACAO_INCOMPLETA` se faltar nome, dose ou receita na medicação, ou `null` |
| `validarDesfecho(status, resultado, justificativa)` | RF13, RF16, RF18, RF19 | Status persistido, resultado e texto opcional | `RESULTADO_INVALIDO`, `JA_REGISTRADA` se não pendente, `JUSTIFICATIVA_OBRIGATORIA` se não executada sem texto útil, ou `null` |
| `ocorreNoDia(serie, dia)` | RF17 | Recorrência e data local | `true` se ativa, dentro das datas e no dia semanal selecionado |
| `emAusencia(instante, ausencias)` | RF22 | Instante e períodos da criança | `true` se algum período satisfaz `inicio <= instante < fim` |
| `tipoAlerta(n, agora, ausencias, minutos)` | RF20, RF22 | Necessidade com status e previsão, instante atual, períodos da criança e antecedência | `null` se encerrada, ausente agora ou na previsão. Senão, `necessidade_atrasada` após a previsão, `necessidade_proxima` desde o início da janela até a previsão inclusive, ou `null` antes da janela |

## Casos de teste com resultados calculados à mão

Considere terça-feira, 15/12/2026, em São Paulo. A necessidade **N** está pendente para 10h. **A** contém uma ausência das 9h às 11h. **S** é a série do exemplo com fim em 18/12. Os dez minutos de antecedência são apenas um valor de teste.

| # | Função | Entrada | Esperado |
|---|---|---|---|
| 1 | podePedirCadastro | `recusado` | `true` |
| 2 | podePedirCadastro | `pendente` | `false` |
| 3 | periodoValido | 09:00, 09:00 | `false` |
| 4 | periodoValido | 23:50, 00:10 do dia seguinte | `true` |
| 5 | temHumorOuAtividade | `null`, só espaços | `false` |
| 6 | temHumorOuAtividade | `null`, “Pintura” | `true` |
| 7 | validarNecessidade | Sem turma, dados da mamadeira | `SEM_TURMA` |
| 8 | validarNecessidade | Turma 3, medicação com descrição, nome e dose, sem receita | `MEDICACAO_INCOMPLETA` |
| 9 | validarNecessidade | Turma 3, dados da mamadeira sem receita | `null` |
| 10 | validarDesfecho | `pendente`, `nao_executada`, só espaços | `JUSTIFICATIVA_OBRIGATORIA` |
| 11 | validarDesfecho | `pendente`, `nao_executada`, “Saiu antes” | `null` |
| 12 | validarDesfecho | `atendida`, `nao_executada`, “Saiu antes” | `JA_REGISTRADA` |
| 13 | validarDesfecho | `pendente`, `atendida`, sem justificativa | `null` |
| 14 | ocorreNoDia | S, sexta 18/12 | `true` no último dia |
| 15 | ocorreNoDia | S, segunda 21/12 | `false` após o fim |
| 16 | ocorreNoDia | S pausada, terça 15/12 | `false` |
| 17 | emAusencia | 09:00, A | `true` |
| 18 | emAusencia | 11:00, A | `false` |
| 19 | tipoAlerta | N, 09:49, nenhuma ausência, 10 | `null` |
| 20 | tipoAlerta | N, 09:50, nenhuma ausência, 10 | `necessidade_proxima` |
| 21 | tipoAlerta | N, 10:00, nenhuma ausência, 10 | `necessidade_proxima` |
| 22 | tipoAlerta | N, 10:00:01, nenhuma ausência, 10 | `necessidade_atrasada` |
| 23 | tipoAlerta | N, 11:01, A, 10 | `null` porque 10h caiu na ausência |
| 24 | tipoAlerta | N, 10:15, ausência de 10:10 a 11:00, 10 | `null` porque está ausente agora |
| 25 | tipoAlerta | N já atendida, 10:01, nenhuma ausência, 10 | `null` |

### Cenários para testar com a API e o banco

- Um cuidador inicia um sono às 23h50 e recarrega a tela às 00h10. A consulta de abertos devolve o mesmo ID. Outro cuidador da turma recebe `403` ao tentar encerrá-lo. Após o autor encerrar, o sono sai da lista.
- Com uma medicação avulsa às 10h, crie uma série do mesmo medicamento para 10h e 15h antes das 10h. O POST retorna `201` e indica apenas as 10h em `horarios_ignorados`. A agenda contém uma dose por horário. Repetir a geração e consultar a série mantém o aviso sem incluir as 15h. Ao pausar, a lista de conflitos fica vazia.
- Um cuidador sem turma recebe `200 []` em `GET /api/criancas`. Se tentar registrar o desfecho de uma criança de outra turma, recebe `404` e nenhum registro é criado.
- Dois cuidadores da mesma turma enviam resultados diferentes simultaneamente para o mesmo horário. Esperam-se um `201`, um `409` e uma única linha de auditoria entre as duas tabelas.
- Duas solicitações avulsas para a mesma criança, medicamento e instante, uma às `10:00-03:00` e outra às `13:00Z`, geram um `201` e um `409`.
- Uma ausência registrada depois da criação de N faz a consulta retornar `situacao: "suspensa"`. Mesmo depois das 11h, N fica fora das pendências. Um atendimento registrado após retorno antecipado aparece como `atendida` na agenda.

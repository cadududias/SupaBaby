# SupaBaby: Quadro de tasks e combinados entre as frentes

Quadro compartilhado (marque as tasks feitas aqui): **[SupaBaby · Quadro de tasks](https://claude.ai/artifact/UwkdvGafcXZ2VddZcpLtEr)**. Uma cópia local fica em [06-tasks.html](06-tasks.html). Fora do Claude, ela salva as mudanças só no seu navegador.

Este documento junta o que vale para as três frentes. Cada pessoa executa o seu doc:

| Doc | Pessoa | Frente | Cards | Branch |
|---|---|---|---|---|
| [Doc 1](tarefas/Doc%201.md) | Eduardo | Banco e infraestrutura (Supabase) | T01 a T07 | `doc-1/banco-e-infra` |
| [Doc 2](tarefas/Doc%202.md) | Gabriel | Regras de negócio e API | T08 a T14 | `doc-2/regras-e-api` |
| [Doc 3](tarefas/Doc%203.md) | Grégori | Telas | T15 a T20 | `doc-3/telas` |

## 1. Regras do quadro

- Colunas: Backlog, A fazer, Fazendo, Revisão e Pronto.
- **No máximo 1 card por pessoa em Fazendo.** O quadro recusa o segundo.
- Ao começar um card, mova-o para Fazendo. Ao abrir a PR, mova os cards da PR para Revisão. Depois do merge, marque **Feita** (o card vai para Pronto).
- Todo card tem "pronto quando". O card só acaba quando essa frase é verdadeira, conferida na mão.

### Formato do card

```text
T13 · POST /api/criancas/[id]/necessidades e POST /api/necessidades/[id]/desfecho
Frente: API · Responsável: Gabriel
Requisitos: RF12, RF13, RF14, RF15, RF16, RF18, RF19
Pronto quando: dois cuidadores ao mesmo tempo geram um 201 e um 409,
não executada sem justificativa dá 422 e a mesma medicação às
10:00-03:00 e às 13:00Z dá 201 e 409.
```

O título começa com um verbo ou com o nome da rota.

## 2. Por que os três trabalham ao mesmo tempo sem conflito

1. **A base (T00) chega antes, na PR dos Docs.** Ela traz o Next.js 16, todas as dependências com `package-lock.json`, o cliente Supabase (`lib/supabase/`), o `proxy.js` de sessão e um layout inicial.
2. **Cada arquivo tem um único dono** (tabela abaixo). Ninguém edita arquivo de outra pessoa, nem da base.
3. **Ninguém espera ninguém para testar.** Eduardo usa o projeto Supabase do time. Gabriel usa um projeto Supabase próprio, com `schema.sql` e `dados.sql`. Grégori usa dados de exemplo em `lib/exemplos/`, com o mesmo formato do contrato.
4. **Os pontos de contato entre as frentes estão fixados na seção 4.** Quem precisa de algo de outra frente segue o combinado e não espera o código.
5. **As três PRs entram em qualquer ordem.** Como os arquivos não se cruzam, o Git não acusa conflito.

## 3. Quem mexe em qual arquivo

| Quem | Cria e edita só isto |
|---|---|
| **Eduardo** · Doc 1 | `db/storage.sql`, `db/agendamentos.sql`, `db/realtime.sql`, `scripts/**`, `testes/banco/**`, `docs/07-ambiente.md` |
| **Gabriel** · Doc 2 | `lib/regras.js`, `testes/regras.test.js`, `lib/api/**`, `app/api/**` |
| **Grégori** · Doc 3 | `app/**` exceto `app/api/**` (inclui `app/layout.js`, `app/globals.css` e `app/page.js`), `components/**`, `lib/exemplos/**`, `public/**` |
| **Base** · ninguém edita na Fase 1 | `package.json`, `package-lock.json`, `next.config.mjs`, `jsconfig.json`, `proxy.js`, `lib/supabase/**`, `.gitignore`, `.env.example`, `README.md`, `db/schema.sql`, `db/dados.sql`, `docs/**` (exceto `docs/07-ambiente.md`), `prototipo/**`, `Identidade visual/**` |

Regras que valem para todos:

- **Não instale pacotes.** Nunca rode `npm install <pacote>`. Rode só `npm install` (sem nome), que instala o que está no `package-lock.json`.
- **Precisa mudar um arquivo que não é seu, ou de uma dependência nova?** Não edite. Crie um card no Backlog do quadro, avise o time e siga com o resto.
- **Antes de abrir a PR**, rode `git diff --name-only origin/main...HEAD`. A lista só pode ter arquivos da sua linha da tabela.
- Nunca faça commit de `.env.local` nem de chaves.

## 4. Combinados entre as frentes

### 4.1 Anexos no Storage (Doc 1 cria, Doc 2 usa)

| Item | Valor |
|---|---|
| Bucket | `anexos`, privado |
| Caminho do arquivo | `criancas/{crianca_id}/{tipo}/{uuid}-{nome_do_arquivo}`, com `tipo` igual a `receita` ou `atestado` |
| Valor gravado em `receita_path` e `atestado_path` | O caminho acima, sem o nome do bucket |
| Tamanho máximo | 5 MB |
| Tipos aceitos | `application/pdf`, `image/jpeg`, `image/png` |
| Quem envia | Pais responsáveis pela criança (`sou_responsavel`) |
| Quem baixa | Quem pode ver a criança (`posso_ver_crianca`) |
| Alterar ou apagar | Ninguém pelo app |

O SQL oficial é do Doc 1 (`db/storage.sql`). Enquanto ele não está na `main`, quem precisa testar anexos no próprio projeto de desenvolvimento cria o bucket e duas políticas provisórias, como no passo 3 da Parte A do [Doc 2](tarefas/Doc%202.md). Elas nunca vão para o Git.

### 4.2 Alerta de horário (Doc 1)

- Função `gerar_alertas_horario(p_minutos int default 15) returns int`, em `db/agendamentos.sql`, agendada a cada minuto pelo `pg_cron`.
- Antecedência padrão de 15 minutos, como no protótipo, e um aviso por tipo, cuidador e necessidade. **Isso é decisão provisória:** o RF20 ainda está em aberto.
- Os avisos entram em `notificacoes` com `tipo` igual a `necessidade_proxima` ou `necessidade_atrasada`.

### 4.3 Avisos em tempo real (Doc 1 liga, Fase 2 usa)

- A tabela `notificacoes` entra na publicação `supabase_realtime` (`db/realtime.sql`).
- As telas escutam `INSERT` em `notificacoes` só na Fase 2 (T21). Na Fase 1, os avisos vêm dos dados de exemplo.

### 4.4 Códigos de erro da API (Doc 2 devolve, Doc 3 mostra)

Toda resposta de erro tem o formato `{"codigo":"...","mensagem":"..."}`. Os códigos do detalhe do desfecho estão no [05-rotas.md](05-rotas.md). Para as demais rotas, valem estes:

| Status | `codigo` | `mensagem` |
|---|---|---|
| 400 | `DADOS_INVALIDOS` | Confira os dados enviados. |
| 400 | `FILTROS_INCOMPATIVEIS` | Use turma_id ou sem_turma, não os dois. |
| 400 | `ARQUIVO_INVALIDO` | Envie um PDF, JPG ou PNG de até 5 MB. |
| 401 | `SEM_SESSAO` | Entre para continuar. |
| 403 | `ACESSO_NEGADO` | Você não tem permissão para esta ação. |
| 403 | `CADASTRO_PENDENTE` | Seu cadastro está aguardando aprovação do coordenador. |
| 403 | `CADASTRO_RECUSADO` | Seu cadastro foi recusado. Você pode pedir de novo. |
| 404 | `NAO_ENCONTRADO` | Registro não encontrado. |
| 409 | `CADASTRO_JA_PEDIDO` | Seu cadastro já está aguardando aprovação ou já foi aprovado. |
| 409 | `NOME_EM_USO` | Já existe uma turma com esse nome. |
| 409 | `EMAIL_EM_USO` | Este e-mail já está em uso. |
| 409 | `MEDICACAO_DUPLICADA` | Já existe esse medicamento neste horário para a criança. |
| 409 | `RECORRENCIA_CANCELADA` | Recorrência cancelada não pode ser alterada. |
| 422 | `SEM_TURMA` | A criança ainda não tem turma. Aguarde o coordenador. |
| 422 | `DESCRICAO_OBRIGATORIA` | Descreva a necessidade. |
| 422 | `MEDICACAO_INCOMPLETA` | Informe o medicamento, a dose e a receita. |
| 422 | `PERIODO_INVALIDO` | O fim precisa ser depois do início. |
| 422 | `HUMOR_OU_ATIVIDADE` | Informe o humor ou uma atividade. |
| 422 | `REGRA_INVALIDA` | Confira horários, dias da semana e datas da recorrência. |

### 4.5 Dados de exemplo das telas (Doc 3 cria, Fase 2 troca)

- `lib/exemplos/api.js` exporta uma função `async` por rota do contrato. Ela devolve exatamente o JSON de sucesso do [05-rotas.md](05-rotas.md) ou lança `ErroApi(status, codigo, mensagem)` com os códigos da seção 4.4.
- As telas só falam com `lib/exemplos/api.js`, nunca direto com o Supabase nem com `fetch`.
- Na Fase 2 (T21), só o corpo dessas funções muda para `fetch("/api/...")`. As telas continuam iguais.

| Rota do contrato | Função em `lib/exemplos/api.js` |
|---|---|
| `GET /api/me` | `buscarMe()` |
| `POST /api/pedidos-cadastro` | `pedirCadastro({ nome, telefone })` |
| `GET /api/pedidos-cadastro` | `listarPedidosCadastro({ status })` |
| `PATCH /api/pedidos-cadastro/[id]` | `decidirPedidoCadastro(id, { aprovar })` |
| `GET /api/turmas` | `listarTurmas()` |
| `POST /api/turmas` | `criarTurma({ nome, faixa_etaria })` |
| `GET /api/cuidadores` | `listarCuidadores()` |
| `POST /api/cuidadores` | `criarCuidador({ nome, email, telefone })` |
| `PUT /api/cuidadores/[id]/turmas/[turmaId]` | `atribuirTurma(cuidadorId, turmaId)` |
| `GET /api/criancas` | `listarCriancas({ turma_id, sem_turma })` |
| `POST /api/criancas` | `cadastrarCrianca({ nome, data_nascimento })` |
| `PATCH /api/criancas/[id]/turma` | `enturmarCrianca(id, { turma_id })` |
| `GET /api/criancas/[id]/saude` | `buscarFichaSaude(id)` |
| `PUT /api/criancas/[id]/saude` | `salvarFichaSaude(id, ficha)` |
| `POST /api/criancas/[id]/alimentacoes` | `registrarAlimentacao(id, dados)` |
| `POST /api/criancas/[id]/sonos` | `registrarSono(id, dados)` |
| `GET /api/criancas/[id]/sonos?abertos=true` | `listarSonosAbertos(id)` |
| `PATCH /api/sonos/[id]` | `encerrarSono(sonoId, { fim, qualidade })` |
| `POST /api/criancas/[id]/fraldas` | `registrarFralda(id, dados)` |
| `POST /api/criancas/[id]/humor-atividades` | `registrarHumorAtividades(id, dados)` |
| `GET /api/criancas/[id]/agenda` | `buscarAgenda(id, data)` |
| `GET /api/criancas/[id]/necessidades` | `listarNecessidades(id, data)` |
| `POST /api/criancas/[id]/necessidades` | `enviarNecessidade(id, dados)` |
| `POST /api/necessidades/[id]/desfecho` | `registrarDesfecho(necessidadeId, { resultado, justificativa })` |
| `GET /api/criancas/[id]/recorrencias` | `listarRecorrencias(id)` |
| `POST /api/criancas/[id]/recorrencias` | `criarRecorrencia(id, dados)` |
| `PATCH /api/recorrencias/[id]` | `alterarRecorrencia(recorrenciaId, mudancas)` |
| `POST /api/criancas/[id]/anexos` | `enviarAnexo(id, { arquivo, tipo })` |
| `GET /api/criancas/[id]/anexos` | `baixarAnexo(id, { tipo, registro_id })` |
| `POST /api/criancas/[id]/ocorrencias` | `registrarOcorrencia(id, dados)` |
| `GET /api/criancas/[id]/ausencias` | `listarAusencias(id)` |
| `POST /api/criancas/[id]/ausencias` | `avisarAusencia(id, dados)` |
| `GET /api/notificacoes` | `listarNotificacoes()` |
| `PATCH /api/notificacoes/[id]` | `marcarNotificacaoLida(id)` |

### 4.6 Cadastro do cuidador (Doc 2)

`POST /api/cuidadores` é a **única** rota que usa `lib/supabase/admin.js` (chave de serviço). Antes, confere com a sessão do usuário que quem chama é coordenador aprovado. O login é criado sem senha, com o e-mail confirmado. O modo do primeiro acesso continua em aberto.

## 5. Cards

| ID | Card | Frente | Responsável | Requisitos | Pronto quando |
|---|---|---|---|---|---|
| T00 | Base do projeto: Next.js, dependências e cliente Supabase | Base | Todos (vem na PR dos Docs) | — | A partir da main, `npm install` e `npm run dev` funcionam e o `package-lock.json` está no Git. |
| T01 | Criar o projeto Supabase do time e convidar Gabriel e Grégori | Banco | Eduardo | — | Os três acessam o painel, e o `schema.sql` e o `dados.sql` rodaram sem erro no projeto do time. |
| T02 | Escrever `scripts/criar-usuarios-teste.mjs` | Banco | Eduardo | RF01, RF05 | Num projeto vazio, o script cria os 9 usuários do `dados.sql` e, rodado de novo, não duplica nenhum. |
| T03 | Escrever `db/storage.sql` com o bucket privado de anexos | Banco | Eduardo | RF16, RF22 | Marcos sobe a receita do Theo em `anexos/criancas/<id>/receita/`, e Joana não consegue baixar esse arquivo. |
| T04 | Escrever `db/agendamentos.sql`: recorrências diárias e alerta de horário | Banco | Eduardo | RF17, RF20, RF22 | Rodar `gerar_necessidades_recorrentes()` duas vezes não duplica nada, e o alerta não sai para necessidade suspensa nem para atraso antes do horário. |
| T05 | Escrever `db/realtime.sql` para os avisos | Banco | Eduardo | RF11, RF21 | Uma ocorrência da Alice chega para a Joana inscrita no Realtime, e o Marcos não recebe. |
| T06 | Escrever `testes/banco/cenarios.sql` | Banco | Eduardo | RF02, RF13, RF16, RF19, RF22 | Cada cenário termina com ok no SQL Editor: desfecho duplo bloqueado, medicação repetida às 10:00-03:00 e às 13:00Z, ausência posterior deixando N suspensa e Carla sem ver crianças. |
| T07 | Escrever `docs/07-ambiente.md` | Banco | Eduardo | — | Quem nunca abriu o projeto segue o passo a passo, cria o próprio Supabase de desenvolvimento e roda `npm run dev` sem erro. |
| T08 | Escrever `lib/regras.js` com os 25 casos de teste | Regras | Gabriel | RF01, RF08, RF10, RF12, RF16, RF17, RF20, RF22 | `npm test` passa nos 25 casos da tabela do `05-rotas.md`. |
| T09 | Base da API em `lib/api/` e `GET /api/me` | API | Gabriel | RF01, RF02 | Sem sessão a rota devolve 401 com `SEM_SESSAO`, e o Rafael recebe `status_cadastro` pendente. |
| T10 | `/api/pedidos-cadastro`, `/api/turmas` e `/api/cuidadores` | API | Gabriel | RF01, RF05, RF06 | Um segundo pedido pendente dá 409, a Ana recebe 403 ao criar turma, nome repetido dá 409 e o cuidador novo nasce aprovado e sem turma. |
| T11 | `/api/criancas`, enturmação e ficha de saúde | API | Gabriel | RF02, RF03, RF04, RF06 | Carla recebe `200 []`, Marcos recebe 404 ao abrir a Alice e `turma_id` junto com `sem_turma` dá 400. |
| T12 | Rotas da rotina e `GET /api/criancas/[id]/agenda` | API | Gabriel | RF07 a RF11 | O sono aberto às 23h50 volta com o mesmo ID às 00h10, outro cuidador recebe 403 ao encerrar e a agenda sai no formato do contrato. |
| T13 | `POST /api/criancas/[id]/necessidades` e `POST /api/necessidades/[id]/desfecho` | API | Gabriel | RF12 a RF16, RF18, RF19 | Dois cuidadores ao mesmo tempo geram um 201 e um 409, não executada sem justificativa dá 422 e a mesma medicação às 10:00-03:00 e às 13:00Z dá 201 e 409. |
| T14 | Recorrências, anexos, ausências, ocorrências e notificações | API | Gabriel | RF16, RF17, RF21, RF22 | A série de 10h e 15h com medicação avulsa às 10h devolve só as 10h em `horarios_ignorados`, ausência com fim igual ao início dá 422 e a ocorrência gera aviso para Joana e Caio. |
| T15 | Aplicar o tema SupaBaby e os componentes base | Telas | Grégori | — | As 4 pílulas de situação têm ícone e rótulo, as barras inferior e lateral funcionam e o movimento respeita `prefers-reduced-motion`. |
| T16 | Telas de acesso: login, pedir cadastro, aguardando e recusado | Telas | Grégori | RF01 | Com os perfis de exemplo, a Joana abre Hoje, senha errada mostra mensagem, o Rafael vê "aguardando aprovação" e o Bruno pode pedir de novo. |
| T17 | Área dos pais: Hoje, crianças e ficha de saúde | Telas | Grégori | RF03, RF04, RF11 | A agenda de exemplo do contrato aparece no modo celular, com a ocorrência no topo. |
| T18 | Pais: nova necessidade, recorrência e ausência | Telas | Grégori | RF12, RF14 a RF17, RF22 | Medicação sem receita não envia, a Lara sem turma mostra o motivo e o aviso de `horarios_ignorados` aparece. |
| T19 | Área do cuidador: Turma, Agora, rotina e ocorrência | Telas | Grégori | RF07 a RF10, RF13, RF18, RF20, RF21 | A necessidade atrasada vai ao topo com borda pulsando, não executada exige justificativa e "Encerrar sono" só aparece para o autor. |
| T20 | Área da coordenação: painel, pedidos, turmas e cuidadores | Telas | Grégori | RF01, RF05, RF06 | Aprovar um pedido tira ele da lista, e enturmar a Lara tira ela de "sem turma". |
| T21 | Trocar os dados de exemplo pelas rotas reais | Integração (Fase 2) | Gabriel e Grégori | — | O fluxo completo funciona sem nenhum dado fixo no código. |
| T22 | Rodar os cenários do contrato pela API | Fase 2 | Todos | — | Os 6 cenários do `05-rotas.md` passam pela API. Cada bug encontrado vira um card. |
| T23 | Ensaiar a demonstração | Fase 2 | Todos | — | O roteiro do protótipo roda do zero, sem erro no console. |

## 6. Decisões em aberto que afetam os cards

| Decisão | Cards | Como fica até o time decidir |
|---|---|---|
| Antecedência e repetição do alerta (RF20) | T04, T19 | 15 minutos e um aviso por tipo, como no protótipo |
| Bucket e políticas do Storage | T03, T14 | Como na seção 4.1 |
| Primeiro acesso do cuidador | T10 | Login criado sem senha. O time define como a pessoa entra pela primeira vez |
| Itens da biblioteca de design | T15 a T20 | Vários itens do `04-layout-e-design.md` são da conta do Gabriel. Sem eles, a referência é o `prototipo/` |

Quando o time decidir, registre a decisão aqui na Fase 2 e crie um card para ajustar o código.

# Doc 2 · Gabriel · Regras de negócio e API

| Item | Valor |
|---|---|
| Responsável | Gabriel |
| Cards | T08 a T14 |
| Branch | `doc-2/regras-e-api` |
| PR | `Doc 2 · Regras de negócio e API (T08 a T14)` |
| Quadro | [SupaBaby · Quadro de tasks](https://claude.ai/artifact/UwkdvGafcXZ2VddZcpLtEr) |
| Combinados entre as frentes | [docs/06-tasks.md](../06-tasks.md) |

Eduardo (Doc 1) e Grégori (Doc 3) trabalham ao mesmo tempo que você, em outros arquivos. Você testa num projeto Supabase **seu**, sem esperar o projeto do time.

---

## Parte A · Para o Gabriel (passo a passo)

1. Espere a PR dos Docs (a que trouxe este arquivo) estar mergeada na `main`.
2. No terminal, na pasta do repositório:

   ```bash
   git checkout main
   git pull
   git checkout -b doc-2/regras-e-api
   npm install
   ```

   Rode `npm install` **sem nome de pacote**. Ele instala o que está no `package-lock.json` e não muda nenhum arquivo.
3. Prepare o seu banco de desenvolvimento (uma vez só):
   1. Crie um projeto Supabase seu (região São Paulo).
   2. No SQL Editor, rode `db/schema.sql`.
   3. Em Authentication > Users, crie os 9 usuários listados no topo de `db/dados.sql`, com "Auto Confirm User" e uma senha de teste sua.
   4. Rode `db/dados.sql`.
   5. Para testar anexos, crie em Storage um bucket privado chamado `anexos` e rode no SQL Editor do **seu** projeto estas duas políticas provisórias (não vão para o Git):

      ```sql
      create policy "dev: autenticado envia anexos" on storage.objects
        for insert to authenticated with check (bucket_id = 'anexos');
      create policy "dev: autenticado lê anexos" on storage.objects
        for select to authenticated using (bucket_id = 'anexos');
      ```

      Sem políticas, o Storage recusa todo envio. Elas são mais abertas que as oficiais: depois que o `db/storage.sql` do Eduardo entrar na `main`, apague as duas (`drop policy`) e rode o `db/storage.sql` no seu projeto.
   6. Copie `.env.example` para `.env.local` e preencha com a URL, a anon key e a service_role key do **seu** projeto.
4. Abra o Claude Code na raiz do repositório e escolha um dos dois jeitos:
   - **Tudo de uma vez:** `Leia docs/tarefas/Doc 2.md e execute a Parte B, card por card, na ordem. Confira o "pronto quando" de cada card antes de seguir.`
   - **Um card por conversa (recomendado na aula):** abra uma conversa nova para cada card e cole o prompt do card (seção B.4).
5. No quadro, mova o card para **Fazendo** ao começar (no máximo 1 seu por vez). Mova para **Revisão** quando abrir a PR. Marque **Feita** depois do merge.
6. No fim, siga a Parte C para abrir a sua PR.

---

## Parte B · Instruções para o agente

### B.1 Regras (valem para todos os cards)

Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase). Trabalhe só na branch `doc-2/regras-e-api`.

**Leia antes de começar:** `docs/06-tasks.md` (principalmente as seções 3 e 4), `docs/05-rotas.md` (o contrato, que é a fonte da verdade), `docs/requisitos-funcionais.md`, `docs/02-jornada-e-fluxo.md`, `docs/03-modelo-de-dados.md`, `db/schema.sql`, `lib/supabase/server.js` e `lib/supabase/admin.js`.

**Você pode criar e editar SOMENTE estes arquivos:**

- `lib/regras.js`
- `testes/regras.test.js`
- `lib/api/**`
- `app/api/**`

**Você NÃO pode editar nenhum outro arquivo.** Em especial:

- `package.json`, `package-lock.json`, `next.config.mjs`, `jsconfig.json`, `proxy.js`, `lib/supabase/**`, `.env.example` e `README.md` (base do projeto).
- `db/**`, `scripts/**`, `testes/banco/**` e `docs/**` (Doc 1, do Eduardo, e documentos).
- `app/**` fora de `app/api/`, `components/**`, `lib/exemplos/**` e `public/**` (Doc 3, do Grégori). Isso vale também para `app/layout.js`, `app/page.js` e `app/globals.css`.

**Outras regras:**

- Não invente tabela, coluna, rota, campo ou código de erro. Use o `docs/05-rotas.md` e a tabela de códigos da seção 4.4 do `docs/06-tasks.md`.
- Não instale pacotes e não rode `npm install <pacote>`.
- **Sessão do usuário em todas as rotas:** use `criarClienteServidor()` de `@/lib/supabase/server.js`. Assim o RLS do banco vale em toda consulta.
- **Chave de serviço só em `POST /api/cuidadores`:** use `criarClienteAdmin()` de `@/lib/supabase/admin.js` só nessa rota, e só depois de conferir, com a sessão do usuário, que quem chama é coordenador aprovado. Nenhuma outra rota usa a chave de serviço.
- A regra de negócio fica em `lib/regras.js`. A rota não reescreve regra: ela chama a função.
- O servidor define autor e hora: nunca aceite `registrado_por`, `criada_por`, `atendida_por` ou qualquer `*_em` de auditoria vindo do corpo. Ignore campos que o contrato não lista.
- Rotas em JavaScript (`route.js`), módulos ES, `export async function GET/POST/PATCH/PUT`. Em Next.js 16, `params` é uma Promise: use `const { id } = await params`.
- Se precisar de algo fora da sua lista de arquivos, **pare e avise** em vez de editar. A pessoa cria um card no Backlog.
- Se faltar informação nos documentos, pergunte antes de escrever código.
- Faça **um commit por card**, com a mensagem `T0X: <título do card>` ou `T1X: <título do card>`.

### B.2 Convenções da API (implemente no T09 e use em todos os cards)

- `lib/api/respostas.js`:
  - `ok(dados, status = 200)` devolve `Response.json(dados, { status })`.
  - `erro(status, codigo, mensagem)` devolve `Response.json({ codigo, mensagem }, { status })`.
  - `ERROS`: objeto com os códigos e mensagens da seção 4.4 do `docs/06-tasks.md` e do detalhe do desfecho no `05-rotas.md`.
- `lib/api/sessao.js`, com `exigirSessao({ papeis, aprovado = true })`:
  1. `const supabase = await criarClienteServidor()` e `supabase.auth.getUser()`. Sem usuário, devolve `401 SEM_SESSAO`.
  2. Lê `id, nome, papel, status_cadastro` de `usuarios` pelo `id` do usuário.
  3. Se `aprovado` e o status não é `aprovado`, devolve `403 CADASTRO_PENDENTE` ou `403 CADASTRO_RECUSADO`. Sem perfil, devolve `403 ACESSO_NEGADO`.
  4. Se `papeis` foi passado e o papel não está nele, devolve `403 ACESSO_NEGADO`.
  5. Devolve `{ supabase, usuario, perfil }` ou `{ resposta }` com o erro pronto.
- `lib/api/erros-banco.js`, com `traduzirErroBanco(erro)`, que converte o código do Postgres:
  - `23505` vira 409. O código específico vem da rota, por exemplo `MEDICACAO_DUPLICADA`, `NOME_EM_USO` ou `JA_REGISTRADA`.
  - `42501` vira `403 ACESSO_NEGADO`.
  - `P0002` vira `404 NAO_ENCONTRADO`.
  - `23514` vira 422, com o código da rota.
  - `22P02` e `22007` viram `400 DADOS_INVALIDOS`.
  - Qualquer outro vira 500, com `{ codigo: "ERRO_INTERNO", mensagem: "Tente de novo em instantes." }`. Registre o erro original com `console.error`.
- `lib/api/tempo.js`:
  - `paraInstanteSP(iso)` devolve o instante no formato `2026-12-15T10:00:00-03:00`, sempre no fuso `America/Sao_Paulo`. Use `Intl.DateTimeFormat` e não some horas à mão.
  - `intervaloDoDia("AAAA-MM-DD")` devolve `{ inicio, fim }` da meia-noite inclusiva até a próxima meia-noite exclusiva em São Paulo.
  - `validarData(texto)` confere o formato `AAAA-MM-DD`.
- Um recurso fora do vínculo devolve **404**, nunca 403. O RLS já esconde a linha: trate "não veio" como 404.
- Uma lista vazia devolve `200 []`.

### B.3 Como testar as rotas sem tela

As telas são do Grégori e só se ligam à API na Fase 2. Para testar com sessão, crie `app/api/dev/entrar/route.js`. Esse arquivo é seu, porque fica dentro de `app/api/`. Não use pasta com `_` no começo: o App Router ignora pastas privadas (`_pasta`) e a rota daria 404.

- `POST /api/dev/entrar` com `{ email, senha }` chama `supabase.auth.signInWithPassword` com o cliente do servidor e grava o cookie de sessão.
- A rota só funciona com `process.env.NODE_ENV === "development"`. Em qualquer outro ambiente, devolve 404.
- Teste com `curl.exe -c cookies.txt -b cookies.txt`. No Windows, escreva `curl.exe`: no PowerShell, `curl` é outro comando e não aceita `-c` e `-b`.
- Acrescente `cookies.txt` ao seu `.git/info/exclude`. Esse arquivo fica só na sua máquina, e o `.gitignore` é da base.

### B.4 Cards

#### T08 · Escrever `lib/regras.js` com os 25 casos de teste

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md, seções "Funções de
regra de negócio em lib/regras.js" e "Casos de teste com resultados
calculados à mão". Não invente regra.

Tarefa: T08 · Escrever lib/regras.js com os 25 casos de teste
Frente: Regras · Responsável: Gabriel
Requisitos: RF01, RF08, RF10, RF12, RF16, RF17, RF20, RF22

Pronto quando: npm test passa nos 25 casos da tabela do 05-rotas.md.

Faça nesta ordem:
1. Primeiro os testes: testes/regras.test.js com node:test e
   node:assert/strict, um test() por linha da tabela (25), com o número
   do caso no nome ("caso 14: ocorreNoDia S sexta 18/12").
   Rode npm test e veja falhar.
2. Depois lib/regras.js (módulo ES, export function), com as 8 funções e
   as assinaturas exatas: podePedirCadastro, periodoValido,
   temHumorOuAtividade, validarNecessidade, validarDesfecho,
   ocorreNoDia, emAusencia e tipoAlerta.
3. Rode npm test até os 25 passarem.

Regras das funções:
- Funções puras: não leem banco, tela nem relógio do computador. O
  "agora" chega por parâmetro.
- Instantes aceitam Date ou texto ISO 8601 com fuso.
- ocorreNoDia(serie, dia): serie tem status, data_inicio, data_fim
  (ou null), dias_semana (1 = segunda ... 7 = domingo); dia é
  "AAAA-MM-DD". Calcule o dia da semana a partir da data, sem depender
  do fuso da máquina.
- emAusencia: o período é [inicio, fim), ou seja, inicio <= instante < fim.
- Validadores devolvem null quando está tudo certo, ou o PRIMEIRO código
  na ordem da tabela de funções.
- Strings só com espaços contam como vazias.

Regras:
- Crie e edite só lib/regras.js e testes/regras.test.js.

Entregue os dois arquivos e a saída do npm test.
```

#### T09 · Base da API em `lib/api/` e `GET /api/me`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md (Convenções e a
linha GET /api/me), docs/06-tasks.md (seção 4.4), db/schema.sql (tabela
usuarios) e lib/supabase/server.js. Não invente nada.

Tarefa: T09 · Base da API em lib/api/ e GET /api/me
Frente: API · Responsável: Gabriel
Requisitos: RF01, RF02

Pronto quando: sem sessão a rota devolve 401 com SEM_SESSAO, e o Rafael
recebe status_cadastro pendente.

O que fazer:
1. lib/api/respostas.js, lib/api/sessao.js, lib/api/erros-banco.js e
   lib/api/tempo.js, como em "B.2 Convenções da API" do Doc 2.
2. app/api/me/route.js: GET com sessão, SEM exigir aprovação. Devolve
   200 {id,nome,papel,status_cadastro} ou 200 null quando o usuário não
   tem linha em usuarios.
3. app/api/dev/entrar/route.js, como em "B.3" do Doc 2 (só em
   development).

Como testar:
- curl.exe http://localhost:3000/api/me sem cookie: 401 SEM_SESSAO.
- Entrar como rafael@supababy.test pela rota de dev e chamar /api/me:
  status_cadastro "pendente".
- Entrar como joana@supababy.test: papel "pais", "aprovado".

Regras:
- Use criarClienteServidor(); nunca a chave de serviço aqui.
- Crie e edite só arquivos em lib/api/ e app/api/.

Entregue os arquivos completos e os comandos curl.exe de teste.
```

#### T10 · `/api/pedidos-cadastro`, `/api/turmas` e `/api/cuidadores`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Acesso, turmas e
crianças"), docs/06-tasks.md (seções 4.4 e 4.6), db/schema.sql
(pedir_cadastro, decidir_pedido_cadastro, turmas, cuidadores_turmas,
usuarios) e as funções de lib/api/. Não invente nada.

Tarefa: T10 · /api/pedidos-cadastro, /api/turmas e /api/cuidadores
Frente: API · Responsável: Gabriel
Requisitos: RF01, RF05, RF06

Pronto quando: um segundo pedido pendente dá 409, a Ana recebe 403 ao
criar turma, nome repetido dá 409 e o cuidador novo nasce aprovado e sem
turma.

Rotas (arquivos em app/api/):
- POST /api/pedidos-cadastro: sessão sem exigir aprovação; usa
  podePedirCadastro(status) de lib/regras.js e depois
  rpc("pedir_cadastro", { p_nome, p_telefone }). 201 {id,status:"pendente"}.
  23505 vira 409 CADASTRO_JA_PEDIDO.
- GET /api/pedidos-cadastro?status=pendente: só coordenador. Junta nome e
  telefone de usuarios. 200 [{id,usuario_id,nome,telefone,pedido_em,status}].
- PATCH /api/pedidos-cadastro/[id]: só coordenador, corpo {aprovar:boolean}.
  rpc("decidir_pedido_cadastro", { p_pedido, p_aprovar }). 200 {id,status}.
  P0002 vira 404 NAO_ENCONTRADO.
- GET /api/turmas: coordenador vê todas; cuidador vê só as de
  cuidadores_turmas com cuidador_id = ele. Pais recebem 403.
- POST /api/turmas: só coordenador, {nome,faixa_etaria} com faixa em
  bercario_1, bercario_2 ou maternal_1. 23505 vira 409 NOME_EM_USO.
- GET /api/cuidadores: só coordenador. 200 [{id,nome,telefone,turma_ids}].
- POST /api/cuidadores: confira primeiro, com a SESSÃO, que é coordenador
  aprovado. Só então use criarClienteAdmin():
  1. auth.admin.createUser({ email, email_confirm: true,
     user_metadata: { nome } }), sem senha. E-mail já usado vira 409
     EMAIL_EM_USO.
  2. Inserir em usuarios {id, nome, telefone, papel:"cuidador",
     status_cadastro:"aprovado"} com o cliente admin.
  3. Se o passo 2 falhar, apague o login criado no passo 1
     (auth.admin.deleteUser) e devolva o erro.
  4. 201 {id,nome,status_cadastro:"aprovado",turma_ids:[]}.
  Escreva um comentário: o modo do primeiro acesso está em aberto
  (docs/06-tasks.md, seção 6).
- PUT /api/cuidadores/[id]/turmas/[turmaId]: só coordenador, com a
  sessão. Insere em cuidadores_turmas e, se já existir, devolve 200 do
  mesmo jeito. Cuidador ou turma inexistente vira 404.

Como testar: os casos do "pronto quando", com curl.exe e a rota de dev.

Regras:
- criarClienteAdmin() só em POST /api/cuidadores.
- Crie e edite só arquivos em lib/api/ e app/api/.

Entregue os arquivos completos e os comandos de teste.
```

#### T11 · `/api/criancas`, enturmação e ficha de saúde

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Acesso, turmas e
crianças"), docs/06-tasks.md (seção 4.4), db/schema.sql (criancas,
fichas_saude, visão criancas_sem_turma e políticas) e lib/api/.
Não invente nada.

Tarefa: T11 · /api/criancas, enturmação e ficha de saúde
Frente: API · Responsável: Gabriel
Requisitos: RF02, RF03, RF04, RF06

Pronto quando: Carla recebe 200 [], Marcos recebe 404 ao abrir a Alice e
turma_id junto com sem_turma dá 400.

Rotas:
- GET /api/criancas: todos os perfis aprovados. ?turma_id=3 filtra;
  ?sem_turma=true só para coordenador (visão criancas_sem_turma); os dois
  juntos viram 400 FILTROS_INCOMPATIVEIS. 200 [{id,nome,data_nascimento,turma_id}].
- POST /api/criancas: só pais, {nome,data_nascimento}. 201 com turma_id null.
  O banco vincula o responsável e avisa a coordenação.
- PATCH /api/criancas/[id]/turma: só coordenador, {turma_id}.
  200 {id,turma_id,enturmada_em}. Criança ou turma inexistente vira 404.
- GET /api/criancas/[id]/saude: 200 ficha ou null; criança fora do
  vínculo vira 404 (confira a criança antes).
- PUT /api/criancas/[id]/saude: só pais responsáveis, ficha completa com
  os 7 campos do contrato (null quando não há informação); upsert em
  fichas_saude. tipo_sanguineo fora da lista vira 400 DADOS_INVALIDOS.

Regras:
- Crie e edite só arquivos em lib/api/ e app/api/.

Entregue os arquivos completos e os comandos de teste.
```

#### T12 · Rotas da rotina e `GET /api/criancas/[id]/agenda`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Rotina e agenda",
com o exemplo de resposta da agenda), db/schema.sql (alimentacoes, sonos,
trocas_fralda, humor_atividades, visão linha_do_tempo) e lib/regras.js.
Não invente nada.

Tarefa: T12 · Rotas da rotina e GET /api/criancas/[id]/agenda
Frente: API · Responsável: Gabriel
Requisitos: RF07, RF08, RF09, RF10, RF11

Pronto quando: o sono aberto às 23h50 volta com o mesmo ID às 00h10,
outro cuidador recebe 403 ao encerrar e a agenda sai no formato do
contrato.

Rotas:
- POST /api/criancas/[id]/alimentacoes (cuidador):
  {horario,oferecido,aceitacao,mamadeira_ml?}. mamadeira_ml inteiro
  positivo, senão 400 DADOS_INVALIDOS.
- POST /api/criancas/[id]/sonos (cuidador): {inicio,fim?,qualidade?}.
  Com fim, use periodoValido; inválido vira 422 PERIODO_INVALIDO.
- GET /api/criancas/[id]/sonos?abertos=true (cuidador): sem o filtro ou
  com outro valor vira 400. Lista os sonos com fim nulo da criança, de
  qualquer dia, por início crescente.
- PATCH /api/sonos/[id] (cuidador autor): {fim,qualidade}. Outro cuidador
  vira 403 ACESSO_NEGADO; fim inválido vira 422 PERIODO_INVALIDO.
- POST /api/criancas/[id]/fraldas (cuidador): {horario,tipo,consistencia?}
  com tipo xixi ou coco.
- POST /api/criancas/[id]/humor-atividades (cuidador):
  {horario,humor?,atividades?}; use temHumorOuAtividade; os dois vazios
  viram 422 HUMOR_OU_ATIVIDADE.
- GET /api/criancas/[id]/agenda?data=AAAA-MM-DD (todos): linha_do_tempo
  da criança no dia, por momento crescente, com momento em -03:00
  (paraInstanteSP). Criança fora do vínculo vira 404.

Cada registro devolve os campos enviados mais id, crianca_id,
registrado_por e registrado_em.

Regras:
- Crie e edite só arquivos em lib/api/ e app/api/.

Entregue os arquivos completos e os comandos de teste.
```

#### T13 · `POST /api/criancas/[id]/necessidades` e `POST /api/necessidades/[id]/desfecho`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Necessidades, saúde
e avisos" e "Detalhe de POST /api/necessidades/[id]/desfecho", com o
diagrama de sequência), db/schema.sql (necessidades, atendimentos,
nao_execucoes, visão necessidades_situacao, gatilho tg_encerra_necessidade)
e lib/regras.js. Não invente nada.

Tarefa: T13 · POST /api/criancas/[id]/necessidades e POST
/api/necessidades/[id]/desfecho
Frente: API · Responsável: Gabriel
Requisitos: RF12, RF13, RF14, RF15, RF16, RF18, RF19

Pronto quando: dois cuidadores ao mesmo tempo geram um 201 e um 409, não
executada sem justificativa dá 422 e a mesma medicação às 10:00-03:00 e
às 13:00Z dá 201 e 409.

Rotas:
- GET /api/criancas/[id]/necessidades?data=AAAA-MM-DD (todos):
  necessidades_situacao do dia, por previsto_para crescente.
- POST /api/criancas/[id]/necessidades (pais): dados comuns e
  previsto_para. Rode validarNecessidade(turmaId, dados) antes de gravar:
  SEM_TURMA, DESCRICAO_OBRIGATORIA e MEDICACAO_INCOMPLETA viram 422.
  23505 no índice de medicação vira 409 MEDICACAO_DUPLICADA. 201 com a
  necessidade pendente.
- POST /api/necessidades/[id]/desfecho (cuidador): siga o diagrama do
  contrato à risca:
  1. sessão e papel cuidador aprovado (403 ACESSO_NEGADO com a mensagem
     do contrato);
  2. ler a necessidade com a sessão; se não vier, 404
     NECESSIDADE_NAO_ENCONTRADA;
  3. validarDesfecho(status, resultado, justificativa) e devolver
     RESULTADO_INVALIDO (400), JA_REGISTRADA (409) ou
     JUSTIFICATIVA_OBRIGATORIA (422) com as mensagens do contrato;
  4. inserir em atendimentos ou nao_execucoes; 23505 vira 409
     JA_REGISTRADA;
  5. reler necessidades_situacao e devolver 201 no formato exato do
     exemplo do contrato.
  A rota nunca faz update no status.

Como testar a concorrência: dispare dois POST ao mesmo tempo, com dois
cookies de cuidadores da mesma turma (por exemplo, coloque a Carla na
turma da Ana pelo PUT do T10). Espere um 201 e um 409, e uma única linha
entre atendimentos e nao_execucoes.

Regras:
- Crie e edite só arquivos em lib/api/ e app/api/.

Entregue os arquivos completos e os comandos de teste.
```

#### T14 · Recorrências, anexos, ausências, ocorrências e notificações

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Necessidades,
saúde e avisos", "Calendário", "Conflitos de medicação" e "Arquivos e
avisos"), docs/06-tasks.md (seções 4.1 e 4.4), db/schema.sql
(recorrencias, ausencias, ocorrencias, notificacoes) e lib/regras.js.
Não invente nada.

Tarefa: T14 · Recorrências, anexos, ausências, ocorrências e notificações
Frente: API · Responsável: Gabriel
Requisitos: RF16, RF17, RF21, RF22

Pronto quando: a série de 10h e 15h com medicação avulsa às 10h devolve
só as 10h em horarios_ignorados, ausência com fim igual ao início dá 422
e a ocorrência gera aviso para Joana e Caio.

Rotas:
- GET/POST /api/criancas/[id]/recorrencias e PATCH /api/recorrencias/[id]
  (pais escrevem; todos leem). Corpo como o exemplo "Calendário".
  Recorrência cancelada vira 409 RECORRENCIA_CANCELADA; regra inválida
  (horário fora de HH:mm, dias fora de 1 a 7, data_fim antes de
  data_inicio) vira 422 REGRA_INVALIDA. Não chame a geração de
  necessidades: o gatilho tg_recorrencia_depois do banco já gera os
  horários ao salvar, e o agendamento diário é do Doc 1. A API só
  calcula horarios_ignorados.
- horarios_ignorados: implemente em lib/api/recorrencias.js exatamente
  como o parágrafo "Para cada série ativa de medicação..." do contrato
  (até o sétimo dia à frente, em São Paulo, usando ocorreNoDia).
  Devolva [] para séries que não são de medicação ou não estão ativas.
- POST /api/criancas/[id]/anexos (pais responsáveis): multipart com
  arquivo e tipo (receita ou atestado). Siga a seção 4.1 do
  docs/06-tasks.md: até 5 MB, PDF/JPEG/PNG (senão 400 ARQUIVO_INVALIDO),
  caminho criancas/{id}/{tipo}/{crypto.randomUUID()}-{nome limpo}, envio
  com o cliente da SESSÃO para o bucket anexos. 201 {path}.
- GET /api/criancas/[id]/anexos?tipo=receita&registro_id=42 (todos):
  ache o caminho no registro (receita_path da necessidade ou
  atestado_path da ausência) que pertence à criança; baixe com a sessão
  e devolva o arquivo com o Content-Type certo. Fora do vínculo vira 404.
- GET/POST /api/criancas/[id]/ausencias: pais registram
  {motivo,inicio,fim,atestado_path?}; periodoValido falso vira 422
  PERIODO_INVALIDO. Se vier atestado_path, confira que começa com
  criancas/{id}/atestado/.
- POST /api/criancas/[id]/ocorrencias (cuidador): {tipo,descricao?,ocorrida_em?}.
  O banco gera os avisos aos responsáveis.
- GET /api/notificacoes e PATCH /api/notificacoes/[id] {lida:true}:
  só as próprias; PATCH grava lida_em = agora e devolve {id,lida_em}.

Regras:
- Crie e edite só arquivos em lib/api/ e app/api/.
- Não escreva SQL de Storage nem de agendamento: são do Doc 1.

Entregue os arquivos completos e os comandos de teste.
```

---

## Parte C · Abrir a PR

1. Rode os testes: `npm test` (os 25 casos passando) e `npm run build` (sem erro).
2. Confira que só tem arquivos seus na branch:

   ```bash
   git fetch origin
   git diff --name-only origin/main...HEAD
   ```

   A lista só pode ter `lib/regras.js`, `testes/regras.test.js`, arquivos em `lib/api/` e arquivos em `app/api/`. Se aparecer outro arquivo, desfaça a mudança nele antes de seguir.
3. Confira que `.env.local` e `cookies.txt` não aparecem em `git status`.
4. Publique a branch e abra a PR com a sua conta do GitHub:

   ```bash
   git push -u origin doc-2/regras-e-api
   gh pr create --base main --head doc-2/regras-e-api --title "Doc 2 · Regras de negócio e API (T08 a T14)" --body "Cards T08 a T14 do quadro (docs/06-tasks.md). Arquivos: lib/regras.js, testes/regras.test.js, lib/api/ e app/api/. Como testar: npm test (25 casos) e as rotas com curl.exe, como descrito em docs/tarefas/Doc 2.md."
   ```

5. No quadro, mova T08 a T14 para **Revisão**. Depois do merge, marque **Feita**.

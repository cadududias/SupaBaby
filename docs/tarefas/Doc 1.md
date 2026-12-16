# Doc 1 · Grégori · Banco e infraestrutura (Supabase)

| Item | Valor |
|---|---|
| Responsável | Grégori |
| Cards | T01 a T07 |
| Branch | `doc-1/banco-e-infra` |
| PR | `Doc 1 · Banco e infraestrutura (T01 a T07)` |
| Quadro | [SupaBaby · Quadro de tasks](https://claude.ai/artifact/UwkdvGafcXZ2VddZcpLtEr) |
| Combinados entre as frentes | [docs/06-tasks.md](../06-tasks.md) |

Gabriel (Doc 2) e Eduardo (Doc 3) trabalham ao mesmo tempo que você, em outros arquivos. Nada aqui depende do código deles, e nada deles depende do seu código para começar.

---

## Parte A · Para o Grégori (passo a passo)

1. Espere a PR dos Docs (a que trouxe este arquivo) estar mergeada na `main`.
2. No terminal, na pasta do repositório:

   ```bash
   git checkout main
   git pull
   git checkout -b doc-1/banco-e-infra
   npm install
   ```

   Rode `npm install` **sem nome de pacote**. Ele instala o que está no `package-lock.json` e não muda nenhum arquivo.
3. Copie `.env.example` para `.env.local`. Os valores entram no T01.
4. Abra o Claude Code na raiz do repositório e escolha um dos dois jeitos:
   - **Tudo de uma vez:** `Leia docs/tarefas/Doc 1.md e execute a Parte B, card por card, na ordem. Pare e me pergunte quando um passo pedir algo no painel do Supabase.`
   - **Um card por conversa (recomendado na aula):** abra uma conversa nova para cada card e cole o prompt do card (seção B.3).
5. No quadro, mova o card para **Fazendo** ao começar (no máximo 1 seu por vez). Mova para **Revisão** quando abrir a PR. Marque **Feita** depois do merge.
6. No fim, siga a Parte C para abrir a sua PR.

Alguns passos acontecem no painel do Supabase e precisam de você: criar o projeto, convidar o time, copiar as chaves e rodar SQL no SQL Editor. O agente prepara os arquivos e diz o que clicar.

---

## Parte B · Instruções para o agente

### B.1 Regras (valem para todos os cards)

Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase). Trabalhe só na branch `doc-1/banco-e-infra`.

**Leia antes de começar:** `docs/06-tasks.md`, `docs/requisitos-funcionais.md`, `docs/02-jornada-e-fluxo.md`, `docs/03-modelo-de-dados.md`, `docs/05-rotas.md`, `db/schema.sql` e `db/dados.sql`.

**Você pode criar e editar SOMENTE estes arquivos:**

- `db/storage.sql`
- `db/agendamentos.sql`
- `db/realtime.sql`
- `scripts/**` (por exemplo `scripts/criar-usuarios-teste.mjs` e `scripts/ouvir-notificacoes.mjs`)
- `testes/banco/**` (por exemplo `testes/banco/cenarios.sql`)
- `docs/07-ambiente.md`

**Você NÃO pode editar nenhum outro arquivo.** Em especial:

- `db/schema.sql` e `db/dados.sql`: tudo o que for novo no banco vai nos arquivos novos de `db/`.
- `package.json`, `package-lock.json`, `.env.example`, `proxy.js`, `lib/supabase/**` e `README.md` (base do projeto).
- `lib/regras.js`, `lib/api/**`, `app/api/**` e `testes/regras.test.js` (Doc 2, do Gabriel).
- `app/**`, `components/**`, `lib/exemplos/**` e `public/**` (Doc 3, do Eduardo).
- Qualquer arquivo de `docs/` além do `docs/07-ambiente.md`.

**Outras regras:**

- Não invente tabela, coluna, função ou regra. Use os nomes exatos do `db/schema.sql`.
- Não instale pacotes e não rode `npm install <pacote>`. Os scripts usam só o Node e o `@supabase/supabase-js`, que já está instalado.
- Os scripts leem as variáveis com `node --env-file=.env.local`. Nunca escreva chave, senha ou URL real em arquivo do Git.
- Todo SQL novo precisa poder rodar de novo sem erro: use `if not exists`, `on conflict do nothing`, `create or replace` ou blocos `do $$ ... $$` que conferem antes de criar.
- Toda função nova no schema `public` recebe `revoke execute ... from public, anon, authenticated`. Depois, conceda `execute` só a quem precisa. O `db/schema.sql` faz isso na seção 6. Funções novas não herdam esse `revoke`.
- Se precisar de algo fora da sua lista de arquivos, **pare e avise** em vez de editar. A pessoa cria um card no Backlog.
- Se faltar informação nos documentos, pergunte antes de escrever código.
- Faça **um commit por card**, com a mensagem `T0X: <título do card>`.

### B.2 Contratos que outras frentes usam

Siga estes contratos à risca, porque o Doc 2 já programa contra eles (detalhes em `docs/06-tasks.md`, seção 4):

- **Storage:** bucket privado `anexos`. Caminho `criancas/{crianca_id}/{receita|atestado}/{uuid}-{nome}`. Até 5 MB, PDF, JPEG ou PNG. Pais responsáveis enviam, quem pode ver a criança baixa, ninguém altera nem apaga.
- **Alerta:** a função se chama `gerar_alertas_horario(p_minutos int default 15) returns int`.
- **Realtime:** a tabela `notificacoes` entra na publicação `supabase_realtime`.

### B.3 Cards

#### T01 · Criar o projeto Supabase do time e convidar Gabriel e Eduardo

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/03-modelo-de-dados.md (seção 5,
"Como rodar"), db/schema.sql e db/dados.sql. Não invente nada.

Tarefa: T01 · Criar o projeto Supabase do time e convidar Gabriel e Eduardo
Frente: Banco · Responsável: Grégori

Pronto quando: os três acessam o painel, e o schema.sql e o dados.sql
rodaram sem erro no projeto do time.

Este card é quase todo no painel do Supabase. Guie a pessoa, um passo
por vez, e espere a confirmação antes do próximo:
1. Criar o projeto "supababy-time", região South America (São Paulo).
   Guardar a senha do banco num gerenciador de senhas, nunca no Git.
2. Convidar Gabriel e Eduardo para a organização (Organization > Team >
   Invite), com papel Developer.
3. Copiar Project URL e anon key (Project Settings > API) para o
   .env.local: NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY.
   Copiar a service_role key para SUPABASE_SERVICE_ROLE_KEY.
   Conferir com "git status" que o .env.local NÃO aparece.
4. SQL Editor: rodar db/schema.sql inteiro, num projeto vazio.
5. Criar os 9 usuários listados no começo de db/dados.sql: em
   Authentication > Users (e-mail, senha e "Auto Confirm User") ou,
   depois do T02, com o script.
6. SQL Editor: rodar db/dados.sql.
7. Conferir: select count(*) from usuarios; deve dar 9.

Não crie nem edite arquivos neste card. Não há commit.
```

#### T02 · Escrever `scripts/criar-usuarios-teste.mjs`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: db/dados.sql (lista dos 9 usuários no
comentário do topo) e docs/03-modelo-de-dados.md. Não invente nada.

Tarefa: T02 · Escrever scripts/criar-usuarios-teste.mjs
Frente: Banco · Responsável: Grégori
Requisitos: RF01, RF05

Pronto quando: num projeto vazio, o script cria os 9 usuários do
dados.sql e, rodado de novo, não duplica nenhum.

O que fazer:
- Criar scripts/criar-usuarios-teste.mjs (módulo ES, só Node e
  @supabase/supabase-js; não instale nada).
- Ler NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e
  SENHA_USUARIOS_TESTE do ambiente. Se faltar alguma, sair com código 1 e
  uma mensagem que diga qual falta.
- Criar o cliente com createClient(url, chave, { auth: { persistSession:
  false, autoRefreshToken: false } }).
- Para cada um dos 9 e-mails do dados.sql: se já existe em
  auth.admin.listUsers (percorra todas as páginas), imprimir "já existe:
  <email>". Senão, chamar auth.admin.createUser({ email, password:
  SENHA_USUARIOS_TESTE, email_confirm: true, user_metadata: { nome } }) e
  imprimir "criado: <email>".
- Não gravar na tabela usuarios: isso é papel do dados.sql.
- No fim, imprimir: "Agora rode db/dados.sql no SQL Editor."

Como rodar:
  node --env-file=.env.local scripts/criar-usuarios-teste.mjs

Regras:
- A senha vem só do .env.local (SENHA_USUARIOS_TESTE). Nunca escreva
  senha no código nem no Git.
- Crie e edite só scripts/criar-usuarios-teste.mjs.

Entregue o arquivo completo e os passos para testar: rodar duas vezes e
mostrar que a segunda só imprime "já existe".
```

#### T03 · Escrever `db/storage.sql` com o bucket privado de anexos

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/06-tasks.md (seção 4.1),
docs/03-modelo-de-dados.md (seção 4, linha "Arquivos", e decisão 10),
docs/05-rotas.md ("Arquivos e avisos") e db/schema.sql (funções
sou_responsavel e posso_ver_crianca). Não invente nada.

Tarefa: T03 · Escrever db/storage.sql com o bucket privado de anexos
Frente: Banco · Responsável: Grégori
Requisitos: RF16, RF22

Pronto quando: Marcos sobe a receita do Theo em
anexos/criancas/<id>/receita/, e Joana não consegue baixar esse arquivo.

O que fazer em db/storage.sql (roda depois do schema.sql e pode rodar de
novo sem erro):
1. Criar o bucket "anexos": public = false, file_size_limit = 5242880,
   allowed_mime_types = {application/pdf, image/jpeg, image/png}.
   Use insert into storage.buckets ... on conflict (id) do update.
2. Criar public.crianca_do_anexo(p_nome text) returns bigint (sql,
   immutable). Ela devolve o crianca_id quando o caminho segue
   criancas/<número>/<receita|atestado>/<arquivo>, e null em qualquer
   outro caso. Não pode dar erro com caminho estranho: confira com
   expressão regular antes de converter para bigint.
   Depois: revoke execute de public, anon e authenticated, e grant
   execute to authenticated.
3. Políticas em storage.objects (drop policy if exists antes de cada
   create):
   - insert para authenticated: bucket_id = 'anexos' e
     public.sou_responsavel(public.crianca_do_anexo(name)).
   - select para authenticated: bucket_id = 'anexos' e
     public.posso_ver_crianca(public.crianca_do_anexo(name)).
   - Nenhuma política de update ou delete: anexo não muda.
4. Comentários curtos em português no topo, explicando o caminho e quem
   pode o quê.

Como testar (escreva os passos no fim do arquivo, em comentário):
- No painel (Storage), confirmar o bucket privado com os limites.
- Entrar como Marcos num cliente (pode ser um script em scripts/) e
  enviar um PDF para criancas/<id do Theo>/receita/teste.pdf: deve
  funcionar.
- Entrar como Joana e baixar o mesmo caminho: deve falhar.
- Joana enviando para a pasta do Theo: deve falhar.

Regras:
- Crie e edite só db/storage.sql e, se quiser um script de teste,
  scripts/testar-storage.mjs.
- Não edite db/schema.sql.

Entregue o arquivo completo e os passos para testar.
```

#### T04 · Escrever `db/agendamentos.sql`: recorrências diárias e alerta de horário

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/02-jornada-e-fluxo.md
(fluxograma 8, alerta de horário), docs/03-modelo-de-dados.md (seção 4,
linhas RF17, RF20 e RF22), docs/06-tasks.md (seção 4.2) e db/schema.sql
(gerar_necessidades_recorrentes, tg_filtra_alerta, necessidade_suspensa,
tabela notificacoes). Não invente nada.

Tarefa: T04 · Escrever db/agendamentos.sql: recorrências diárias e alerta
de horário
Frente: Banco · Responsável: Grégori
Requisitos: RF17, RF20, RF22

Pronto quando: rodar gerar_necessidades_recorrentes() duas vezes não
duplica nada, e o alerta não sai para necessidade suspensa nem para
atraso antes do horário.

O que fazer em db/agendamentos.sql (pode rodar de novo sem erro):
1. Comentário no topo: pg_cron precisa estar ligado em Database >
   Extensions antes de rodar o arquivo.
2. Criar public.gerar_alertas_horario(p_minutos int default 15)
   returns int, plpgsql, security definer, set search_path = public:
   - Para cada necessidade com status 'pendente' e previsto_para entre
     now() - interval '12 hours' e now() + p_minutos minutos, e para
     cada cuidador da turma atual da criança (cuidadores_turmas), inserir
     em notificacoes (destinatario_id, tipo, necessidade_id):
     'necessidade_proxima' se now() <= previsto_para, senão
     'necessidade_atrasada'.
   - Não repetir: pular se já existe notificação com o mesmo
     destinatario_id, tipo e necessidade_id.
   - Não filtre ausência nem status de novo: o gatilho
     tg_filtra_alerta do schema.sql já descarta o que não vale. Ele só
     aceita quando auth.uid() é nulo, como no pg_cron.
   - Devolver quantas linhas entraram de fato (get diagnostics).
   - revoke execute de public, anon e authenticated. Não conceda a
     ninguém: só o agendador roda.
3. Agendar com cron.schedule, usando o nome do job para não duplicar:
   - 'gerar-recorrencias', '5 3 * * *' (03:05 UTC = 00:05 em São
     Paulo): select public.gerar_necessidades_recorrentes();
   - 'alertas-de-horario', '* * * * *': select
     public.gerar_alertas_horario(15);
4. Comentário explicando que 15 minutos e "um aviso por tipo" são
   decisão provisória (RF20 em aberto, docs/06-tasks.md seção 6).

Como testar (escreva no fim do arquivo, em comentário):
- select public.gerar_necessidades_recorrentes(); duas vezes: a segunda
  devolve 0.
- Com os dados do dados.sql, a medicação do Theo durante a ausência
  (hoje e amanhã) não gera notificação ao rodar
  public.gerar_alertas_horario(15).
- Criar pelo SQL Editor uma necessidade da Alice para daqui a 5
  minutos: a função cria 'necessidade_proxima' para a Ana, nenhuma
  'necessidade_atrasada' antes do horário, e uma segunda chamada não
  repete o aviso.
- select * from cron.job; mostra os dois jobs.

Regras:
- Crie e edite só db/agendamentos.sql.
- Não edite db/schema.sql.

Entregue o arquivo completo e os passos para testar.
```

#### T05 · Escrever `db/realtime.sql` para os avisos

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/03-modelo-de-dados.md (seção 4,
linha "Entrega do aviso"), docs/06-tasks.md (seção 4.3) e db/schema.sql
(tabela notificacoes e política "vê as próprias notificações").
Não invente nada.

Tarefa: T05 · Escrever db/realtime.sql para os avisos
Frente: Banco · Responsável: Grégori
Requisitos: RF11, RF21

Pronto quando: uma ocorrência da Alice chega para a Joana inscrita no
Realtime, e o Marcos não recebe.

O que fazer:
1. db/realtime.sql: adicionar public.notificacoes à publicação
   supabase_realtime só se ela ainda não estiver lá (bloco do $$ que
   confere pg_publication_tables). O RLS de select da tabela já filtra o
   que cada pessoa recebe.
2. scripts/ouvir-notificacoes.mjs: recebe um e-mail como argumento, entra
   com signInWithPassword (senha em SENHA_USUARIOS_TESTE), assina
   postgres_changes de INSERT em public.notificacoes e imprime cada
   evento com o tipo e o horário. Fica rodando até Ctrl+C.
   Rodar: node --env-file=.env.local scripts/ouvir-notificacoes.mjs joana@supababy.test

Como testar:
- Em dois terminais, ouvir como joana@supababy.test e como
  marcos@supababy.test.
- No SQL Editor, inserir uma ocorrência da Alice com registrada_por
  igual ao id da Ana (o gatilho tg_avisa_ocorrencia gera os avisos).
- A Joana recebe o evento, e o Marcos não recebe nada.

Regras:
- Crie e edite só db/realtime.sql e scripts/ouvir-notificacoes.mjs.

Entregue os arquivos completos e os passos para testar.
```

#### T06 · Escrever `testes/banco/cenarios.sql`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/05-rotas.md ("Cenários para testar
com a API e o banco"), docs/03-modelo-de-dados.md (seções 3 e 4),
db/schema.sql e db/dados.sql. Não invente nada.

Tarefa: T06 · Escrever testes/banco/cenarios.sql
Frente: Banco · Responsável: Grégori
Requisitos: RF02, RF13, RF16, RF19, RF22

Pronto quando: cada cenário termina com ok no SQL Editor: desfecho duplo
bloqueado, medicação repetida às 10:00-03:00 e às 13:00Z, ausência
posterior deixando N suspensa e Carla sem ver crianças.

O que fazer:
- Um arquivo que roda inteiro no SQL Editor, depois do schema.sql e do
  dados.sql, e não deixa sujeira: cada cenário fica entre begin e
  rollback.
- Para agir como uma pessoa, dentro da transação:
    set local role authenticated;
    select set_config('request.jwt.claims',
      json_build_object('sub', <id do usuário>, 'role', 'authenticated')::text,
      true);
  Busque o id pelo e-mail em auth.users, nunca fixe um uuid.
- Cada cenário termina com raise notice 'ok: <nome>' quando passa e com
  raise exception 'FALHOU: <nome>: <motivo>' quando não passa. Para
  esperar um erro, use um bloco com exception when ... then.
- Cenários mínimos:
  1. Carla (cuidador sem turma) conta 0 linhas em criancas.
  2. Rafael (pendente) conta 0 linhas em turmas e em criancas.
  3. Desfecho duplo: Ana atende uma necessidade pendente da Alice (se
     não houver nenhuma, crie antes uma como Joana, na mesma
     transação); em seguida, a não execução da mesma necessidade falha
     com 23505.
  4. RF19: update e delete em atendimentos falham.
  5. Medicação repetida: Marcos cria medicação avulsa do Theo (com
     receita_path) para amanhã às 10:00-03:00; a mesma às 13:00Z falha
     com 23505.
  6. Ausência posterior: Joana cria uma necessidade da Alice para amanhã
     às 10h; depois registra ausência das 9h às 11h; a visão
     necessidades_situacao mostra situacao = 'suspensa'.
  7. Medicação sem receita falha no check (RF16).

Regras:
- Crie e edite só testes/banco/cenarios.sql.
- Não edite db/schema.sql nem db/dados.sql.

Entregue o arquivo completo e cole a saída das notices.
```

#### T07 · Escrever `docs/07-ambiente.md`

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/03-modelo-de-dados.md (seção 5),
docs/06-tasks.md, .env.example, package.json e os arquivos que você
criou em db/, scripts/ e testes/banco/. Não invente nada.

Tarefa: T07 · Escrever docs/07-ambiente.md
Frente: Banco · Responsável: Grégori

Pronto quando: quem nunca abriu o projeto segue o passo a passo, cria o
próprio Supabase de desenvolvimento e roda npm run dev sem erro.

Conteúdo, em passos numerados e curtos:
1. Pré-requisitos: Node 20.6 ou mais novo (por causa do --env-file) e
   Git.
2. Clonar, npm install (sem nome de pacote) e copiar .env.example para
   .env.local. Explicar cada variável e acrescentar
   SENHA_USUARIOS_TESTE, que só existe no .env.local de quem roda os
   scripts.
3. Criar um projeto Supabase próprio de desenvolvimento e rodar, nesta
   ordem: db/schema.sql, scripts/criar-usuarios-teste.mjs,
   db/dados.sql, db/storage.sql, db/agendamentos.sql (com pg_cron
   ligado) e db/realtime.sql.
4. Conferir com testes/banco/cenarios.sql.
5. npm run dev e abrir http://localhost:3000.
6. Projeto do time x projeto próprio: quando usar cada um.
7. Problemas comuns: variável faltando, pg_cron desligado, usuário não
   criado antes do dados.sql.

Regras:
- Crie e edite só docs/07-ambiente.md.
- Escreva em português claro, frases curtas, sem jargão desnecessário.

Entregue o arquivo completo.
```

---

## Parte C · Abrir a PR

1. Confira que só tem arquivos seus na branch:

   ```bash
   git fetch origin
   git diff --name-only origin/main...HEAD
   ```

   A lista só pode ter: `db/storage.sql`, `db/agendamentos.sql`, `db/realtime.sql`, arquivos em `scripts/`, arquivos em `testes/banco/` e `docs/07-ambiente.md`. Se aparecer outro arquivo, desfaça a mudança nele antes de seguir.
2. Confira que o `.env.local` não está na lista: `git status` não pode mostrá-lo.
3. Publique a branch e abra a PR com a sua conta do GitHub:

   ```bash
   git push -u origin doc-1/banco-e-infra
   gh pr create --base main --head doc-1/banco-e-infra --title "Doc 1 · Banco e infraestrutura (T01 a T07)" --body "Cards T01 a T07 do quadro (docs/06-tasks.md). Arquivos: db/storage.sql, db/agendamentos.sql, db/realtime.sql, scripts/, testes/banco/ e docs/07-ambiente.md. Como testar: seguir docs/07-ambiente.md e rodar testes/banco/cenarios.sql."
   ```

4. No quadro, mova T02 a T07 para **Revisão**. T01 não tem arquivo: marque **Feita** quando o projeto do time estiver pronto.
5. Depois do merge, marque os cards como **Feita**.

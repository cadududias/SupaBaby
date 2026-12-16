# Doc 3 · Eduardo · Telas

| Item | Valor |
|---|---|
| Responsável | Eduardo |
| Cards | T15 a T20 |
| Branch | `doc-3/telas` |
| PR | `Doc 3 · Telas (T15 a T20)` |
| Quadro | [SupaBaby · Quadro de tasks](https://claude.ai/artifact/UwkdvGafcXZ2VddZcpLtEr) |
| Combinados entre as frentes | [docs/06-tasks.md](../06-tasks.md) |

Grégori (Doc 1) e Gabriel (Doc 2) trabalham ao mesmo tempo que você, em outros arquivos. Nesta fase as telas usam **dados de exemplo** com o mesmo formato do contrato de rotas. Você não precisa de banco nem da API para terminar os seus cards. A troca pelos dados reais é o card T21, na Fase 2.

---

## Parte A · Para o Eduardo (passo a passo)

1. Espere a PR dos Docs (a que trouxe este arquivo) estar mergeada na `main`.
2. No terminal, na pasta do repositório:

   ```bash
   git checkout main
   git pull
   git checkout -b doc-3/telas
   npm install
   npm run dev
   ```

   Rode `npm install` **sem nome de pacote**. Ele instala o que está no `package-lock.json` e não muda nenhum arquivo. Abra `http://localhost:3000`. Nesta fase você não precisa de `.env.local`.
3. Abra o Claude Code na raiz do repositório e escolha um dos dois jeitos:
   - **Tudo de uma vez:** `Leia docs/tarefas/Doc 3.md e execute a Parte B, card por card, na ordem. Confira o "pronto quando" de cada card no navegador antes de seguir.`
   - **Um card por conversa (recomendado na aula):** abra uma conversa nova para cada card e cole o prompt do card (seção B.4).
4. No quadro, mova o card para **Fazendo** ao começar (no máximo 1 seu por vez). Mova para **Revisão** quando abrir a PR. Marque **Feita** depois do merge.
5. No fim, siga a Parte C para abrir a sua PR.

---

## Parte B · Instruções para o agente

### B.1 Regras (valem para todos os cards)

Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase). Trabalhe só na branch `doc-3/telas`.

**Leia antes de começar:** `docs/06-tasks.md` (principalmente as seções 3, 4.4 e 4.5), `docs/04-layout-e-design.md`, `docs/05-rotas.md` (formato de cada resposta), `docs/requisitos-funcionais.md`, `docs/02-jornada-e-fluxo.md`, `prototipo/README.md` e os arquivos de `prototipo/`, além de `Identidade visual/6/guia.md` e `Identidade visual/6/tema.css`.

**Você pode criar e editar SOMENTE estes arquivos:**

- `app/**`, **exceto** `app/api/**`. Isso inclui `app/layout.js`, `app/page.js` e `app/globals.css`, que vieram da base e agora são seus.
- `components/**`
- `lib/exemplos/**`
- `public/**`

**Você NÃO pode editar nenhum outro arquivo.** Em especial:

- `app/api/**`, `lib/api/**`, `lib/regras.js` e `testes/regras.test.js` (Doc 2, do Gabriel).
- `db/**`, `scripts/**`, `testes/banco/**` e `docs/**` (Doc 1, do Grégori, e documentos).
- `package.json`, `package-lock.json`, `next.config.mjs`, `jsconfig.json`, `proxy.js`, `lib/supabase/**`, `.env.example` e `README.md` (base do projeto).
- `prototipo/**` e `Identidade visual/**`. Use como referência ou **copie** para `public/` ou `app/`, mas não altere os originais.

**Outras regras:**

- Não instale pacotes e não rode `npm install <pacote>`. Animações em CSS puro, tomando `prototipo/movimento.css` e `prototipo/movimento.js` como referência. Ícones em SVG, copiados de `Identidade visual/6/icones/` para `public/icones/`.
- **As telas só falam com `lib/exemplos/api.js`.** Nada de `fetch`, de Supabase ou de `lib/supabase/` nas telas nesta fase. Assim, a troca do T21 muda só esse arquivo.
- Telas interativas são client components (`"use client"`). Os layouts podem ser server components.
- Mobile first para pais e cuidador: confira tudo com a janela em 375 px de largura. Desktop first para a coordenação.
- Acessibilidade: alvos de toque de 44 px ou mais, foco visível, rótulo em todo campo, cor nunca sozinha (sempre ícone e texto), `prefers-reduced-motion` desligando animações.
- Use só dados fictícios do `db/dados.sql` e do protótipo.
- Sobre `docs/04-layout-e-design.md`: vários itens da biblioteca ProfitizeBuild citados lá são **da conta do Gabriel** e você provavelmente não consegue abri-los. Use o `prototipo/` como referência visual. Nunca cole no repositório o conteúdo de prompts licenciados.
- Se precisar de algo fora da sua lista de arquivos, **pare e avise** em vez de editar. A pessoa cria um card no Backlog.
- Se faltar informação nos documentos, pergunte antes de escrever código.
- Faça **um commit por card**, com a mensagem `T1X: <título do card>`.

### B.2 Camada de dados de exemplo (crie no T15 e use em todos os cards)

- `lib/exemplos/dados.js`: os dados do `db/dados.sql` em JavaScript. São 9 usuários (Helena, Ana, Beatriz, Carla, Joana, Caio, Marcos, Rafael e Bruno), 3 turmas, 3 crianças (Alice, Theo e Lara, que fica sem turma), as fichas de saúde, a rotina de hoje da Alice, as necessidades, a recorrência, a ausência do Theo, a ocorrência da Alice e as notificações. O `prototipo/modelo.js` já tem uma versão disso para adaptar. Os horários são relativos ao dia de hoje em São Paulo.
- `lib/exemplos/api.js`: uma função `async` por rota, **com os nomes exatos da tabela da seção 4.5 do `docs/06-tasks.md`**.
  - Cada função devolve o mesmo JSON de sucesso do `05-rotas.md`.
  - Nos erros, cada função lança `new ErroApi(status, codigo, mensagem)`, com os códigos da seção 4.4 do `docs/06-tasks.md` e do detalhe do desfecho.
  - As funções aplicam as mesmas regras do contrato: o que cada perfil vê, medicação sem receita, criança sem turma, justificativa obrigatória e o resultado registrado uma só vez.
  - Simule de 200 a 400 ms de espera, para as telas mostrarem o estado de carregando.
  - As mudanças ficam em memória, na mesma aba.
- `lib/exemplos/sessao.js`: login simulado, como no protótipo. A senha é `demo` para todos os e-mails `@supababy.test`. Guarda o e-mail em `sessionStorage`. Exporta `entrar(email, senha)`, `sair()` e `usuarioAtual()`. `buscarMe()` usa `usuarioAtual()`.
- No topo de `lib/exemplos/api.js`, escreva um comentário: "Fase 1: dados de exemplo. No T21 o corpo de cada função vira fetch('/api/...') com a mesma assinatura."

### B.3 Mapa das telas (rotas de página)

| Área | Caminho | Card |
|---|---|---|
| Início | `/` redireciona conforme o perfil, ou para `/entrar` | T16 |
| Acesso | `/entrar`, `/pedir-cadastro`, `/aguardando` | T16 |
| Pais | `/pais/hoje`, `/pais/necessidades`, `/pais/criancas`, `/pais/avisos` | T17, T18 |
| Cuidador | `/cuidador/turma`, `/cuidador/agora`, `/cuidador/registrar`, `/cuidador/avisos` | T19 |
| Coordenação | `/coordenacao`, `/coordenacao/pedidos`, `/coordenacao/criancas-sem-turma`, `/coordenacao/turmas`, `/coordenacao/cuidadores` | T20 |

Pais e cuidador usam barra inferior com 4 itens. A coordenação usa barra lateral. Uma página de um perfil aberta por outro perfil redireciona para a área certa.

### B.4 Cards

#### T15 · Aplicar o tema SupaBaby e os componentes base

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/04-layout-e-design.md (seções 1 e
2), Identidade visual/6/guia.md, Identidade visual/6/tema.css,
prototipo/estilo.css, prototipo/movimento.css e docs/06-tasks.md (seção
4.5). Não invente cor, fonte nem regra.

Tarefa: T15 · Aplicar o tema SupaBaby e os componentes base
Frente: Telas · Responsável: Eduardo

Pronto quando: as 4 pílulas de situação têm ícone e rótulo, as barras
inferior e lateral funcionam e o movimento respeita
prefers-reduced-motion.

O que fazer:
1. app/globals.css: tokens --sb-* do tema.css, cores das 6 categorias
   (RF15) e das situações (pendente amarelo, atendida verde, não
   executada vermelho suave, suspensa cinza, atrasada laranja com borda
   pulsando), tipografia e espaçamentos.
2. Fonte Nunito local: copie prototipo/assets/nunito-latin-wght-normal.woff2
   para app/fonts/ e use next/font/local em app/layout.js.
3. Copie os ícones de Identidade visual/6/icones/ e os arquivos da marca
   (simbolo.svg, marca.svg) para public/.
4. Componentes em components/ui/: Pilula (situação com ícone e rótulo),
   BotaoAdesivo, Cartao, BarraInferior (4 itens), BarraLateral,
   Carregando, MensagemErro (mostra mensagem de ErroApi) e
   ConfirmarDeslizando (arrastar para confirmar, com alternativa por
   teclado).
5. Camada de dados de exemplo em lib/exemplos/ (dados.js, api.js e
   sessao.js), como em "B.2" do Doc 3, com TODAS as funções da tabela
   4.5 do docs/06-tasks.md.
6. Uma página provisória /componentes, que mostra os componentes, para
   conferir o pronto quando. Ela sai no T20.

Regras:
- Não instale pacotes. CSS puro para animação, desligado em
  prefers-reduced-motion.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador.
```

#### T16 · Telas de acesso: login, pedir cadastro, aguardando e recusado

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/requisitos-funcionais.md (RF01),
docs/02-jornada-e-fluxo.md (fluxo 2), docs/04-layout-e-design.md
(seção 4.1), docs/05-rotas.md (GET /api/me e /api/pedidos-cadastro),
docs/06-tasks.md (seções 4.4 e 4.5) e o protótipo. Não invente regra.

Tarefa: T16 · Telas de acesso: login, pedir cadastro, aguardando e recusado
Frente: Telas · Responsável: Eduardo
Requisitos: RF01

Pronto quando: com os perfis de exemplo, a Joana abre Hoje, senha errada
mostra mensagem, o Rafael vê "aguardando aprovação" e o Bruno pode pedir
de novo.

O que fazer:
- /entrar: e-mail e senha, botão "Entrar" e botão "Pedir cadastro".
  Usa entrar() de lib/exemplos/sessao.js e depois buscarMe(). Mande para
  /pais/hoje, /cuidador/agora ou /coordenacao conforme o papel. Com
  cadastro pendente ou recusado, mande para /aguardando.
- /pedir-cadastro: nome, telefone (opcional), e-mail e senha; chama
  pedirCadastro(). Confirme com o visto e confete leve (sem confete em
  prefers-reduced-motion). CADASTRO_JA_PEDIDO mostra a mensagem do
  contrato.
- /aguardando: pendente mostra "Seu cadastro está aguardando aprovação
  do coordenador."; recusado mostra a mensagem e o botão "Pedir de
  novo", que leva a /pedir-cadastro.
- / redireciona conforme a sessão.
- Botão "Sair" disponível nas três áreas (barras do T15).

Regras:
- Só lib/exemplos/ para dados. Nada de Supabase nesta fase.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador.
```

#### T17 · Área dos pais: Hoje, crianças e ficha de saúde

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/requisitos-funcionais.md (RF03,
RF04, RF11), docs/04-layout-e-design.md (seção 4.2),
docs/05-rotas.md (GET /api/criancas, saude e agenda, com o exemplo de
resposta da agenda) e o protótipo. Não invente regra.

Tarefa: T17 · Área dos pais: Hoje, crianças e ficha de saúde
Frente: Telas · Responsável: Eduardo
Requisitos: RF03, RF04, RF11

Pronto quando: a agenda de exemplo do contrato aparece no modo celular,
com a ocorrência no topo.

O que fazer:
- Layout de /pais com barra inferior: Hoje · Necessidades · Crianças ·
  Avisos.
- /pais/hoje: seletor das crianças do usuário (listarCriancas), data,
  linha do tempo de buscarAgenda(id, data) com um cartão por evento
  (ícone, horário em São Paulo e resumo). Ocorrência do dia fixada no
  topo com destaque. Alternar "Ao vivo" e "Resumo do dia".
- /pais/criancas: lista, cadastro de criança (cadastrarCrianca, a
  criança nasce sem turma e mostra "aguardando turma") e ficha de saúde
  (buscarFichaSaude e salvarFichaSaude) com os 7 campos do contrato.
- /pais/avisos: listarNotificacoes e marcarNotificacaoLida.

Regras:
- Só lib/exemplos/ para dados.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador em 375 px.
```

#### T18 · Pais: nova necessidade, recorrência e ausência

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/requisitos-funcionais.md (RF12 e
RF14 a RF17, RF22), docs/02-jornada-e-fluxo.md (fluxos 5, 6, 7 e 10),
docs/04-layout-e-design.md (seção 4.2), docs/05-rotas.md
("Necessidades, saúde e avisos", "Calendário" e "Conflitos de
medicação") e docs/06-tasks.md (seção 4.4). Não invente regra.

Tarefa: T18 · Pais: nova necessidade, recorrência e ausência
Frente: Telas · Responsável: Eduardo
Requisitos: RF12, RF14, RF15, RF16, RF17, RF22

Pronto quando: medicação sem receita não envia, a Lara sem turma mostra o
motivo e o aviso de horarios_ignorados aparece.

O que fazer em /pais/necessidades:
- Nova necessidade: 6 botões de categoria (com ícone e rótulo),
  prioridade (baixa, normal, alta), horário previsto e descrição.
  Leite materno e mamadeira com régua de ml em passos de 10.
  Medicação: medicamento, dose e receita (enviarAnexo antes); o botão de
  envio fica bloqueado sem a receita.
- Criança sem turma: mostrar "A criança ainda não tem turma. Aguarde o
  coordenador." e não deixar enviar.
- Lista do dia com a pílula de situação e a justificativa da não
  execução (RF14). A situação suspensa aparece explicada pela ausência.
- Recorrência: horários, dias da semana em pílulas, data inicial e final
  opcional; pausar, retomar, editar e cancelar (alterarRecorrencia).
  Quando horarios_ignorados não estiver vazio, mostrar os dias e horários
  com o aviso exato do contrato: "Já existe um registro desse
  medicamento nesses horários. A série não criou outra dose. Confira o
  registro na agenda."
- Aviso de ausência: motivo, início, fim e atestado opcional
  (avisarAusencia); mostrar quantas necessidades ficam suspensas; fim
  igual ou antes do início mostra PERIODO_INVALIDO.

Regras:
- Só lib/exemplos/ para dados.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador em 375 px.
```

#### T19 · Área do cuidador: Turma, Agora, rotina e ocorrência

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/requisitos-funcionais.md (RF07 a
RF10, RF13, RF18, RF20, RF21), docs/02-jornada-e-fluxo.md (fluxos 4,
5, 8 e 9), docs/04-layout-e-design.md (seção 4.3), docs/05-rotas.md
("Rotina e agenda" e o detalhe do desfecho) e docs/06-tasks.md
(seções 4.2 e 4.4). Não invente regra.

Tarefa: T19 · Área do cuidador: Turma, Agora, rotina e ocorrência
Frente: Telas · Responsável: Eduardo
Requisitos: RF07, RF08, RF09, RF10, RF13, RF18, RF20, RF21

Pronto quando: a necessidade atrasada vai ao topo com borda pulsando, não
executada exige justificativa e "Encerrar sono" só aparece para o autor.

O que fazer:
- Layout de /cuidador com barra inferior: Turma · Agora · Registrar ·
  Avisos.
- /cuidador/turma: grade de crianças da turma com foto grande e
  contador de pendências; criança ausente em cinza. A Carla (sem turma)
  vê uma lista vazia explicada.
- /cuidador/agora: necessidades em ordem de horário; atrasadas no topo
  com borda pulsando; próximas (até 15 minutos antes, decisão
  provisória) destacadas. "Atendida" com ConfirmarDeslizando.
  "Não executada" abre a justificativa obrigatória
  (JUSTIFICATIVA_OBRIGATORIA). Depois do registro, o botão some
  (JA_REGISTRADA se tentar de novo). Medicação com nome e dose bem
  visíveis.
- /cuidador/registrar: alimentação (oferecido, aceitação, ml pela régua),
  sono ("dormiu agora" e "acordou agora", qualidade), fralda (xixi ou
  cocô, consistência), humor e atividades (rostinhos) e ocorrência (tipo
  e descrição). O "Encerrar sono" usa listarSonosAbertos e só aparece
  quando registrado_por é o id de buscarMe().
- /cuidador/avisos: listarNotificacoes.

Regras:
- Só lib/exemplos/ para dados.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador em 375 px.
```

#### T20 · Área da coordenação: painel, pedidos, turmas e cuidadores

```text
Você é dev do projeto SupaBaby (Next.js 16 com App Router e Supabase).
Use só o que está nos documentos: docs/requisitos-funcionais.md (RF01,
RF05, RF06), docs/04-layout-e-design.md (seção 4.4), docs/05-rotas.md
("Acesso, turmas e crianças") e docs/06-tasks.md (seções 4.4 e 4.5).
Não invente regra.

Tarefa: T20 · Área da coordenação: painel, pedidos, turmas e cuidadores
Frente: Telas · Responsável: Eduardo
Requisitos: RF01, RF05, RF06

Pronto quando: aprovar um pedido tira ele da lista, e enturmar a Lara
tira ela de "sem turma".

O que fazer:
- Layout de /coordenacao com barra lateral e contadores (pedidos
  pendentes e crianças sem turma).
- /coordenacao: painel com pedidos de cadastro, crianças sem turma,
  necessidades atrasadas hoje e ocorrências do dia.
- /coordenacao/pedidos: aprovar ou recusar (decidirPedidoCadastro).
- /coordenacao/criancas-sem-turma: enturmar por botão
  (enturmarCrianca).
- /coordenacao/turmas: cartões das turmas com as crianças e os
  cuidadores; criar turma (NOME_EM_USO no nome repetido).
- /coordenacao/cuidadores: lista, cadastro (criarCuidador, EMAIL_EM_USO)
  e atribuição a turmas (atribuirTurma).
- Apagar a página provisória /componentes do T15.

Regras:
- Só lib/exemplos/ para dados.
- Crie e edite só app/ (fora de app/api/), components/, lib/exemplos/ e
  public/.

Entregue os arquivos e os passos para conferir no navegador.
```

---

## Parte C · Abrir a PR

1. Rode `npm run build` e confira que não dá erro.
2. Confira que só tem arquivos seus na branch:

   ```bash
   git fetch origin
   git diff --name-only origin/main...HEAD
   ```

   A lista só pode ter arquivos em `app/` (nenhum em `app/api/`), `components/`, `lib/exemplos/` e `public/`. Se aparecer outro arquivo, desfaça a mudança nele antes de seguir.
3. Publique a branch e abra a PR com a sua conta do GitHub:

   ```bash
   git push -u origin doc-3/telas
   gh pr create --base main --head doc-3/telas --title "Doc 3 · Telas (T15 a T20)" --body "Cards T15 a T20 do quadro (docs/06-tasks.md). Arquivos: app/ (sem app/api/), components/, lib/exemplos/ e public/. As telas usam dados de exemplo (lib/exemplos/api.js); a troca pelas rotas reais é o T21. Como testar: npm run dev e o roteiro de cada card em docs/tarefas/Doc 3.md."
   ```

4. No quadro, mova T15 a T20 para **Revisão**. Depois do merge, marque **Feita**.

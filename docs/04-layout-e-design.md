# SupaBaby: Layout e design

Análise de layout derivada de [requisitos-funcionais.md](requisitos-funcionais.md), [02-jornada-e-fluxo.md](02-jornada-e-fluxo.md) e [03-modelo-de-dados.md](03-modelo-de-dados.md). Ela liga cada tela do SupaBaby a uma peça da biblioteca ProfitizeBuild que serve de referência de composição e movimento.

Este documento cita só os nomes (slugs) e as chaves de seção da biblioteca. O conteúdo dos prompts é licenciado e não entra neste repositório: abra cada item pelo MCP `profitize` com `abrir_meu_item` (itens da conta) ou `pegar_prompt` (itens grátis).

## 1. Princípios

O SupaBaby tem dois públicos com necessidades opostas.

| Público | Contexto de uso | O que a interface precisa |
| --- | --- | --- |
| Pais | Celular, fora da creche, ansiosos pelo dia do filho | Calma, carinho, leitura rápida da linha do tempo, notificação clara de ocorrência |
| Cuidador | Celular ou tablet na sala, com uma criança no colo, muitas vezes com uma mão só | Alvos grandes, poucos toques por registro, alerta de horário impossível de ignorar, zero toque acidental em medicação |
| Coordenador | Computador, na secretaria | Painel denso, listas com ação em lote (aprovar, enturmar), contadores |

Decisões que saem daí:

1. **Mobile first para pais e cuidador, desktop first para coordenador.** O coordenador tem barra lateral; pais e cuidador têm barra inferior com 4 itens.
2. **Tom claro, papel branco ou creme, cantos redondos.** Nada de escuro na área dos pais: o app é aberto também à noite para ver o resumo do dia, mas a sensação deve ser de livro infantil, não de painel técnico.
3. **Uma cor de acento por categoria de necessidade** (RF15), sempre com ícone e rótulo, nunca só cor:
   alimentação, leite materno, medicação, higiene, sono, outros.
4. **Situação da necessidade sempre visível como pílula** (`pendente`, `suspensa`, `atendida`, `nao_executada`, visão `necessidades_situacao`). `suspensa` aparece só para cuidador e coordenador; para os pais a ausência explica a suspensão.
5. **Movimento que confirma, não que distrai.** Mola curta no toque, visto que se desenha ao registrar, confete só em ações raras (pedido de cadastro enviado, criança cadastrada). Tudo com `prefers-reduced-motion`.

## 2. Design system

Base recomendada: **Estilo Duolingo** (`estilo-duolingo`). Papel branco, títulos arredondados (Nunito 800), botões que parecem adesivos com contorno de 2 px, sem sombra e sem vidro. Ele lê como livro infantil e dá alvos grandes, o que serve aos pais e ao cuidador.

Alternativa para a área do coordenador: **Estilo Notion** (`estilo-notion`). Fundo creme, cartões brancos com fio fino e cores só em pílulas. Serve para listas densas sem perder o parentesco com o resto do app.

Ajustes sobre o Duolingo:

- Trocar o verde principal por uma cor própria da marca SupaBaby e manter o verde só para `atendida`.
- `nao_executada` em vermelho suave com a justificativa sempre ao lado (RF14).
- `pendente` em amarelo; `atrasada` (RF20) em laranja com borda pulsando.

Os dois design systems saem de graça pelo MCP (`pegar_design_system`).

## 3. Página pública (landing)

Objetivo: apresentar o SupaBaby às creches e às famílias e levar ao login ou ao pedido de cadastro (RF01).

Base de estrutura: **Pátio** (`patio`). A demo é um app de condomínio com painel do síndico e app do morador. É a mesma forma do SupaBaby: painel do coordenador e app dos pais. A rolagem é nativa, sem seção presa, o que mantém a página leve.

| Seção do SupaBaby | Referência | Troca |
| --- | --- | --- |
| Barra | `patio` · `nav` | Links: Famílias · Cuidadores · Coordenação. Botões "Entrar" e "Pedir cadastro". |
| Hero | `patio` · `hero` | Carrossel de 4 cards: linha do tempo do dia, mamadeira registrada, medicação dada, ocorrência avisada. Fotos de creche (bebês, berço, sala) no lugar das do condomínio. |
| Dois lados da creche | `patio` · `lados` | Foto larga de uma sala de berçário. |
| Para a coordenação | `patio` · `sindicos` | A tela de painel vira o painel do coordenador: pedidos de cadastro, crianças sem turma, turmas. |
| Para as famílias | `patio` · `moradores` | O celular que se usa sozinho envia uma necessidade de mamadeira e mostra o status mudar para atendida. |
| Recursos | `product-feature-bento` | Cenas em loop com as telas do SupaBaby: linha do tempo, alerta de horário, recorrência, ausência. |
| Perguntas | `patio` · `perguntas` | Dúvidas reais: quem vê os dados do meu filho (RF02), como a medicação é registrada (RF16). |
| Chamada final | `patio` · `teste` | Formulário de pedido de cadastro dos pais (RF01). |
| Rodapé | `patio` · `rodape` | Nome gigante SupaBaby. |

Sem preços, números de clientes ou depoimentos inventados: ficam `[preencher]` até o dono do produto informar.

Variações de tom para comparar no design:

- **mypet** (`mypet`): ilustração à mão em duas tintas, título condensado gigante. Para uma versão mais calorosa e ilustrada: a cena do hero com uma cuidadora e bebês no lugar do veterinário e dos bichos. Seções úteis: `hero`, `sobre`, `servicos` (o fio que passa pelos 6 tipos de necessidade), `duvidas`.
- **Kite** (`kite`): lousa e objetos de argila 3D. Para uma versão lúdica: mamadeira, chocalho e blocos de montar no lugar de lápis e livros. Seções úteis: `hero`, `segmentos` (o caderno com Berçário I, Berçário II e Maternal I), `mural` (bilhetes das famílias), `visita`.

## 4. Telas do app

### 4.1 Acesso (RF01, RF02)

| Tela | Referência | Detalhe |
| --- | --- | --- |
| Login | `mascot-login-page` | Mascote que tapa os olhos na senha. Trocar o esquilo por um mascote da marca (ursinho, por exemplo). Botão "Pedir cadastro" abaixo do formulário. |
| Pedir cadastro (pais) | `mascot-login-page` + `confetti-submit-button` | O mesmo mascote. Ao enviar, o botão mostra o visto e o confete. |
| Cadastro aguardando | estado do login | Mascote esperando, mensagem "aguardando aprovação do coordenador". |
| Cadastro recusado | estado do login | Mascote triste, mensagem e botão para pedir de novo. |

Login alternativo, mais sóbrio, para o coordenador: `patio` · `entrar` ou `sign-in-page` (grátis).

### 4.2 Pais

Barra inferior: Hoje · Necessidades · Crianças · Avisos.

| Tela | Referência | Detalhe |
| --- | --- | --- |
| Hoje: linha do tempo (RF11) | composição própria, cartões no ritmo do `patio` · `moradores` | Visão `linha_do_tempo`. Cada item é um cartão com ícone, horário e resumo. Alternar "Ao vivo" e "Resumo do dia". Ocorrência (RF21) entra no topo com destaque. |
| Minhas crianças (RF03) | `avatar-group` (grátis) | Fotos das crianças sobrepostas no topo; tocar troca a criança da linha do tempo. |
| Ficha de saúde (RF04) | formulário do design system | Alergias e restrições em pílulas grandes; tipo sanguíneo, plano e pediatra em lista. |
| Nova necessidade (RF12, RF15) | `confetti-submit-button` | Escolha de categoria em 6 botões-adesivo; prioridade; horário. |
| Mamadeira / leite materno | `ruler-picker` | Régua para a quantidade em ml, com encaixe em passos de 10 ml. |
| Medicação (RF16) | `glass-folder` (grátis) | Nome, dose e receita anexada. A pasta mostra a receita como arquivo dentro; o envio fica bloqueado sem ela. |
| Recorrência (RF17) | composição própria | Dias da semana em pílulas, horário, data final opcional; ações pausar, editar, cancelar. |
| Status (RF14) | pílulas do design system | Lista com a situação e a justificativa da não execução. |
| Aviso de ausência (RF22) | `glass-folder` (grátis) | Motivo, período e atestado opcional. Mostrar quantas necessidades ficam suspensas. |
| Avisos | lista | Notificações de `ocorrencia`. |

### 4.3 Cuidador

Barra inferior: Turma · Agora · Registrar · Avisos.

| Tela | Referência | Detalhe |
| --- | --- | --- |
| Minha turma (RF02, RF13) | `avatar-group` (grátis) + grade de cartões | Uma foto grande por criança, com contadores de necessidades pendentes. Crianças ausentes (RF22) em cinza. |
| Agora (RF13, RF20) | `progress-metric-card` (já da conta) | Próximas necessidades em ordem de horário; atrasadas no topo com borda pulsando. |
| Atender necessidade (RF13, RF18) | `slide-confirm-button` | Arrastar para confirmar "atendida". "Não executada" abre a justificativa obrigatória. |
| Dar medicação (RF16) | `slide-confirm-button` | Arrastar para confirmar, com nome e dose bem visíveis. O botão some depois do registro: cada horário só é atendido uma vez. |
| Registrar rotina (RF07 a RF10) | `ruler-picker` + botões-adesivo | Alimentação: oferecido, aceitação (tudo, metade, recusou), ml pela régua. Sono: início e fim em toque único ("dormiu agora", "acordou agora"), qualidade boa, regular ou ruim. Fralda: xixi ou cocô, consistência. Humor: feliz, tranquilo, choroso, irritado, sonolento, em rostinhos. |
| Ocorrência (RF21) | `confetti-submit-button` sem confete | Tipo (queda, febre, mordida, outro), descrição. Confirma que os pais foram avisados. |

### 4.4 Coordenador

Barra lateral: `dashboard-sidebar` (já da conta), com contadores e busca ⌘K.

| Tela | Referência | Detalhe |
| --- | --- | --- |
| Painel | `draggable-widget-grid` (já da conta) + `progress-metric-card` (já da conta) | Widgets: pedidos de cadastro, crianças sem turma, necessidades atrasadas hoje, ocorrências do dia. |
| Pedidos de cadastro (RF01) | lista com ação | Aprovar ou recusar, com contador na barra lateral. |
| Crianças sem turma (RF06) | lista com ação | Visão `criancas_sem_turma`. Enturmar por arrasto ou por botão. |
| Turmas (RF06) | cartões | Berçário I, Berçário II, Maternal I, com `avatar-group` das crianças e dos cuidadores. |
| Cuidadores (RF05) | lista + formulário | Cadastro e atribuição a turmas. |

## 5. Itens da biblioteca usados

| Item | Tipo | Situação na conta |
| --- | --- | --- |
| `patio` | landing page | da conta |
| `mypet` | landing page | da conta |
| `kite` | landing page | da conta |
| `mascot-login-page` | componente | da conta |
| `ruler-picker` | componente | da conta |
| `slide-confirm-button` | componente | da conta |
| `confetti-submit-button` | componente | da conta |
| `product-feature-bento` | componente | da conta |
| `dashboard-sidebar` | componente | da conta (antes) |
| `progress-metric-card` | componente | da conta (antes) |
| `draggable-widget-grid` | componente | da conta (antes) |
| `avatar-group` | componente | grátis |
| `glass-folder` | componente | grátis |
| `sign-in-page` | componente | grátis |
| `estilo-duolingo` | design system | grátis no plano |
| `estilo-notion` | design system | grátis no plano |
| `direcao-de-arte` | skill | grátis no plano |

## 6. Pendências

- Nome, logo, cor da marca e mascote do SupaBaby.
- Fotos de creche para a landing (gerar ou fornecer).
- Textos de prova (número de creches, depoimentos) e preço, se houver: `[preencher]`.
- Antecedência e repetição do alerta de horário (RF20), em aberto no fluxograma 8.

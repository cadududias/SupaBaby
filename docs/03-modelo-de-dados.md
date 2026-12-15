# SupaBaby: Modelo de dados

Modelo de dados derivado de [requisitos-funcionais.md](requisitos-funcionais.md) e [02-jornada-e-fluxo.md](02-jornada-e-fluxo.md). O banco é o PostgreSQL do Supabase: o login fica no Supabase Auth (`auth.users`) e os arquivos (receita e atestado) ficam no Supabase Storage.

Arquivos:

- [`db/schema.sql`](../db/schema.sql): tabelas, regras, funções, visões e RLS.
- [`db/dados.sql`](../db/dados.sql): dados de exemplo para testar os fluxos.

Índice:

1. [Diagrama](#1-diagrama)
2. [Dicionário de dados](#2-dicionário-de-dados)
3. [Situação da necessidade](#3-situação-da-necessidade)
4. [O que o banco garante e o que fica com o código](#4-o-que-o-banco-garante-e-o-que-fica-com-o-código)
5. [Como rodar](#5-como-rodar)
6. [Decisões em aberto](#6-decisões-em-aberto)

Convenções:

- Nomes em português, no plural, sem acento (`criancas`, `nao_execucoes`).
- Todo horário é `timestamptz`. O fuso da creche é `America/Sao_Paulo` e só é usado para calcular o dia e a hora local.
- Valores fixos usam `text` com `check` em vez de `enum`, para facilitar a mudança.
- Registros de auditoria só recebem inserção (RF19).
- Colunas de "quando foi gravado" (`registrado_em`, `criada_em`...) recebem a hora do servidor quando quem grava é um usuário do app.

## 1. Diagrama

```mermaid
erDiagram
    usuarios ||--o{ pedidos_cadastro : "pede cadastro"
    usuarios ||--o{ cuidadores_turmas : "cuida de"
    turmas ||--o{ cuidadores_turmas : "tem cuidadores"
    turmas |o--o{ criancas : "enturma"
    usuarios ||--o{ responsaveis : "é pai ou mãe de"
    criancas ||--o{ responsaveis : "tem"
    criancas ||--o| fichas_saude : "tem"
    criancas ||--o{ alimentacoes : ""
    criancas ||--o{ sonos : ""
    criancas ||--o{ trocas_fralda : ""
    criancas ||--o{ humor_atividades : ""
    criancas ||--o{ recorrencias : ""
    recorrencias |o--o{ necessidades : "gera"
    criancas ||--o{ necessidades : ""
    necessidades ||--o| atendimentos : "atendida"
    necessidades ||--o| nao_execucoes : "não executada"
    criancas ||--o{ ausencias : "suspende horários"
    criancas ||--o{ ocorrencias : ""
    usuarios ||--o{ notificacoes : "recebe"

    usuarios {
        uuid id PK "mesmo id do auth.users"
        text nome
        text telefone
        text papel "pais, cuidador, coordenador"
        text status_cadastro "pendente, aprovado, recusado"
        timestamptz criado_em
    }
    pedidos_cadastro {
        bigint id PK
        uuid usuario_id FK
        timestamptz pedido_em
        text status "pendente, aprovado, recusado"
        uuid decidido_por FK "coordenador"
        timestamptz decidido_em
    }
    turmas {
        bigint id PK
        text nome UK
        text faixa_etaria "bercario_1, bercario_2, maternal_1"
        timestamptz criada_em
    }
    cuidadores_turmas {
        uuid cuidador_id PK, FK
        bigint turma_id PK, FK
        timestamptz atribuido_em
    }
    criancas {
        bigint id PK
        text nome
        date data_nascimento
        bigint turma_id FK "vazio = sem turma"
        uuid cadastrada_por FK
        timestamptz cadastrada_em
        timestamptz enturmada_em
    }
    responsaveis {
        bigint crianca_id PK, FK
        uuid usuario_id PK, FK
    }
    fichas_saude {
        bigint crianca_id PK, FK
        text alergias
        text restricoes_alimentares
        text condicoes_saude
        text tipo_sanguineo
        text plano_saude
        text pediatra_nome
        text pediatra_telefone
        timestamptz atualizada_em
    }
    alimentacoes {
        bigint id PK
        bigint crianca_id FK
        uuid registrado_por FK
        timestamptz horario
        text oferecido
        text aceitacao "tudo, metade, recusou"
        int mamadeira_ml
    }
    sonos {
        bigint id PK
        bigint crianca_id FK
        uuid registrado_por FK
        timestamptz inicio
        timestamptz fim
        text qualidade
    }
    trocas_fralda {
        bigint id PK
        bigint crianca_id FK
        uuid registrado_por FK
        timestamptz horario
        text tipo "xixi, coco"
        text consistencia
    }
    humor_atividades {
        bigint id PK
        bigint crianca_id FK
        uuid registrado_por FK
        timestamptz horario
        text humor
        text atividades
    }
    recorrencias {
        bigint id PK
        bigint crianca_id FK
        text categoria
        text descricao
        text medicamento
        text dose
        text receita_path
        time_array horarios
        smallint_array dias_semana "1 = segunda ... 7 = domingo"
        date data_inicio
        date data_fim "opcional"
        text status "ativa, pausada, cancelada"
    }
    necessidades {
        bigint id PK
        bigint crianca_id FK
        bigint recorrencia_id FK "vazio = avulsa"
        text categoria
        text prioridade
        text descricao
        text medicamento
        text dose
        text receita_path
        timestamptz previsto_para
        text status "pendente, atendida, nao_executada"
    }
    atendimentos {
        bigint necessidade_id PK, FK
        uuid atendida_por FK
        timestamptz atendida_em
    }
    nao_execucoes {
        bigint necessidade_id PK, FK
        uuid registrada_por FK
        timestamptz registrada_em
        text justificativa
    }
    ausencias {
        bigint id PK
        bigint crianca_id FK
        text motivo
        timestamptz inicio
        timestamptz fim
        text atestado_path "opcional"
    }
    ocorrencias {
        bigint id PK
        bigint crianca_id FK
        uuid registrada_por FK
        text tipo
        text descricao
        timestamptz ocorrida_em
    }
    notificacoes {
        bigint id PK
        uuid destinatario_id FK
        text tipo
        bigint necessidade_id FK
        bigint ocorrencia_id FK
        bigint crianca_id FK
        bigint pedido_cadastro_id FK
        timestamptz criada_em
        timestamptz lida_em
    }
```

No diagrama, `time_array` e `smallint_array` representam `time[]` e `smallint[]`. Para simplificar, as colunas `registrado_em`, `criada_por` e `criada_em` aparecem só no dicionário.

## 2. Dicionário de dados

### usuarios (RF01, RF02, RF05)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | uuid | Mesmo id do login no `auth.users` |
| nome | text | Nome da pessoa |
| telefone | text | Contato, opcional |
| papel | text | `pais`, `cuidador` ou `coordenador` |
| status_cadastro | text | `pendente`, `aprovado` ou `recusado`. Só os pais passam por aprovação; cuidador e coordenador já nascem `aprovado` (RF05). Só `aprovado` enxerga dados (RF01). |
| criado_em | timestamptz | Quando o cadastro foi criado |

### pedidos_cadastro (RF01)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do pedido |
| usuario_id | uuid | Quem pediu |
| pedido_em | timestamptz | Quando pediu |
| status | text | `pendente`, `aprovado` ou `recusado`. Cada pessoa tem no máximo um pedido pendente. |
| decidido_por | uuid | Coordenador que decidiu |
| decidido_em | timestamptz | Quando decidiu. Fica vazio enquanto o pedido está pendente. |

Um pedido recusado continua guardado. Quando os pais pedem de novo, o sistema abre um pedido novo.

### turmas (RF06)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da turma |
| nome | text | Nome único, ex.: "Berçário I A" |
| faixa_etaria | text | `bercario_1`, `bercario_2` ou `maternal_1` |
| criada_em | timestamptz | Quando foi criada |

### cuidadores_turmas (RF05)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| cuidador_id | uuid | Cuidador. O banco recusa quem não tem perfil `cuidador`. |
| turma_id | bigint | Turma atribuída |
| atribuido_em | timestamptz | Quando foi atribuído |

### criancas (RF03, RF06)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da criança |
| nome | text | Nome da criança |
| data_nascimento | date | Data de nascimento |
| turma_id | bigint | Turma. Vazio = criança sem turma: os pais ainda não enviam necessidades. |
| cadastrada_por | uuid | Pai ou mãe que cadastrou. Não muda. |
| cadastrada_em | timestamptz | Quando foi cadastrada |
| enturmada_em | timestamptz | Quando o coordenador enturmou. O banco preenche. |

### responsaveis (RF02, RF03)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| crianca_id | bigint | Criança |
| usuario_id | uuid | Pai ou mãe que vê a criança. Quem cadastra entra aqui automaticamente; o coordenador pode vincular o outro. |

### fichas_saude (RF04)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| crianca_id | bigint | Criança (uma ficha por criança) |
| alergias | text | Alergias |
| restricoes_alimentares | text | Restrições alimentares |
| condicoes_saude | text | Condições de saúde |
| tipo_sanguineo | text | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+` ou `O-` |
| plano_saude | text | Plano de saúde |
| pediatra_nome | text | Nome do pediatra |
| pediatra_telefone | text | Telefone do pediatra |
| atualizada_em | timestamptz | Última alteração. O banco preenche. |

### alimentacoes (RF07)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do registro |
| crianca_id | bigint | Criança |
| registrado_por | uuid | Cuidador que registrou |
| horario | timestamptz | Horário da refeição |
| oferecido | text | O que foi oferecido |
| aceitacao | text | `tudo`, `metade` ou `recusou` |
| mamadeira_ml | int | Quantidade da mamadeira em ml. Vazio quando não é mamadeira. |
| registrado_em | timestamptz | Quando o registro foi gravado |

### sonos (RF08)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do registro |
| crianca_id | bigint | Criança |
| registrado_por | uuid | Cuidador que registrou |
| inicio | timestamptz | Início do sono |
| fim | timestamptz | Fim do sono. Vazio enquanto a criança dorme; precisa ser depois do início. |
| qualidade | text | `boa`, `regular` ou `ruim` |
| registrado_em | timestamptz | Quando o registro foi gravado |

### trocas_fralda (RF09)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do registro |
| crianca_id | bigint | Criança |
| registrado_por | uuid | Cuidador que registrou |
| horario | timestamptz | Horário da troca |
| tipo | text | `xixi` ou `coco` |
| consistencia | text | Observação sobre a consistência |
| registrado_em | timestamptz | Quando o registro foi gravado |

### humor_atividades (RF10)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do registro |
| crianca_id | bigint | Criança |
| registrado_por | uuid | Cuidador que registrou |
| horario | timestamptz | Momento do registro |
| humor | text | `feliz`, `tranquilo`, `choroso`, `irritado` ou `sonolento` |
| atividades | text | Atividades realizadas. É preciso preencher o humor, as atividades ou os dois. |
| registrado_em | timestamptz | Quando o registro foi gravado |

### recorrencias (RF17)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da regra |
| crianca_id | bigint | Criança |
| criada_por | uuid | Pai ou mãe que criou |
| categoria | text | `alimentacao`, `leite_materno`, `medicacao`, `higiene`, `sono` ou `outros` (RF15) |
| prioridade | text | `baixa`, `normal` ou `alta` |
| descricao | text | O que fazer, ex.: "Mamadeira de fórmula, 180 ml" |
| medicamento, dose, receita_path | text | Obrigatórios quando a categoria é `medicacao` (RF16). `receita_path` é o caminho do arquivo no Storage. |
| horarios | time[] | Horários do dia, na hora local da creche, ex.: `{08:00,16:00}` |
| dias_semana | smallint[] | Dias da semana: 1 = segunda ... 7 = domingo |
| data_inicio | date | Primeiro dia da regra |
| data_fim | date | Último dia. Opcional. |
| status | text | `ativa`, `pausada` ou `cancelada`. Cancelada não muda mais. |
| criada_em, atualizada_em | timestamptz | Criação e última alteração |

### necessidades (RF12 a RF16)

Cada linha é um horário. Uma recorrência gera uma linha por dia e horário.

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da necessidade |
| crianca_id | bigint | Criança. Precisa estar enturmada (RF06). |
| criada_por | uuid | Pai ou mãe que enviou (ou que criou a recorrência) |
| recorrencia_id | bigint | Recorrência que gerou. Vazio = necessidade avulsa. |
| categoria, prioridade, descricao | text | Como em `recorrencias` (RF15) |
| medicamento, dose, receita_path | text | Obrigatórios quando a categoria é `medicacao` (RF16) |
| previsto_para | timestamptz | Horário previsto |
| status | text | `pendente`, `atendida` ou `nao_executada`. Depois de sair de `pendente`, não muda mais. Uma necessidade suspensa continua `pendente` no banco e ainda pode ser atendida, caso a criança volte antes. |
| criada_em | timestamptz | Quando foi criada |

### atendimentos (RF13, RF19)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| necessidade_id | bigint | Necessidade atendida (no máximo um atendimento por necessidade) |
| atendida_por | uuid | Cuidador que atendeu |
| atendida_em | timestamptz | Quando atendeu. Para usuários do app, o banco grava a hora do servidor. |

### nao_execucoes (RF18, RF19)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| necessidade_id | bigint | Necessidade não executada (no máximo um registro por necessidade) |
| registrada_por | uuid | Cuidador que registrou a não execução |
| registrada_em | timestamptz | Quando registrou. Para usuários do app, o banco grava a hora do servidor. |
| justificativa | text | Por que não foi executada. Obrigatória. |

### ausencias (RF22)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da ausência |
| crianca_id | bigint | Criança |
| registrada_por | uuid | Pai ou mãe que avisou |
| motivo | text | Motivo, ex.: "Febre e otite" |
| inicio | timestamptz | Início do período (incluído) |
| fim | timestamptz | Fim do período (não incluído) |
| atestado_path | text | Caminho do atestado no Storage. Opcional. |
| registrada_em | timestamptz | Quando foi registrada |

### ocorrencias (RF21)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador da ocorrência |
| crianca_id | bigint | Criança |
| registrada_por | uuid | Cuidador que registrou |
| tipo | text | Tipo livre: queda, febre, mordida... |
| descricao | text | O que aconteceu e o que foi feito |
| ocorrida_em | timestamptz | Quando aconteceu |
| registrada_em | timestamptz | Quando foi registrada |

### notificacoes (RF01, RF06, RF20, RF21)

| Coluna | Tipo | Significado |
| --- | --- | --- |
| id | bigint | Identificador do aviso |
| destinatario_id | uuid | Quem recebe |
| tipo | text | `pedido_cadastro` (para o coordenador), `crianca_cadastrada` (para o coordenador), `ocorrencia` (para os pais), `necessidade_proxima` ou `necessidade_atrasada` (para o cuidador) |
| pedido_cadastro_id, crianca_id, ocorrencia_id, necessidade_id | bigint | Registro que gerou o aviso. O tipo define qual é obrigatório. |
| criada_em | timestamptz | Quando o aviso foi gerado |
| lida_em | timestamptz | Quando foi lido. É a única coluna que o destinatário altera. |

### Visões

| Visão | Para quê |
| --- | --- |
| `necessidades_situacao` | Necessidade com `situacao` (`pendente`, `suspensa`, `atendida` ou `nao_executada`), quem atendeu ou registrou a não execução, quando e a justificativa (RF14, RF19, RF22) |
| `linha_do_tempo` | Rotina, necessidades e ocorrências da criança em ordem de horário, com a coluna `dia` no fuso da creche (RF11) |
| `criancas_sem_turma` | Crianças que o coordenador ainda precisa enturmar (RF06) |

As três respeitam o RLS de quem consulta (`security_invoker`). Os pais só veem as próprias crianças, e o cuidador só vê as crianças das suas turmas.

## 3. Situação da necessidade

O banco grava três status. A situação `suspensa` é calculada a partir das ausências, sem ser gravada.

```mermaid
stateDiagram-v2
    [*] --> pendente: pais enviam ou a recorrência gera
    pendente --> suspensa: o horário cai dentro de uma ausência
    suspensa --> atendida: a criança voltou antes e o cuidador registrou
    suspensa --> nao_executada: a criança voltou antes e o cuidador registrou
    pendente --> atendida: cuidador insere em atendimentos
    pendente --> nao_executada: cuidador insere em nao_execucoes com justificativa
    suspensa --> [*]: não gera alerta nem pendência e não volta a pendente
    atendida --> [*]
    nao_executada --> [*]
```

Por que calcular em vez de gravar: a suspensão vale por horário (RF22). Uma necessidade é suspensa quando existe ausência da criança com `inicio <= previsto_para < fim`. A regra:

- alcança as necessidades que já estavam pendentes quando a ausência foi registrada;
- continua valendo depois que a ausência termina (o horário caiu dentro dela);
- não precisa de um job para sincronizar o status.

Uma necessidade suspensa não gera alerta nem aparece como pendência. Mesmo assim, o cuidador ainda pode registrá-la: se a criança voltar antes do fim da ausência, o atendimento fica guardado (RF19).

Além do horário previsto, o alerta também confere se a criança está ausente **agora** (fluxograma 8). Uma necessidade pendente de antes do início da ausência não gera alerta enquanto a criança estiver em casa.

## 4. O que o banco garante e o que fica com o código

| Regra | Onde fica | Por quê |
| --- | --- | --- |
| RF02: cada perfil vê só o que pode | Banco: RLS com `posso_ver_crianca()`, `sou_responsavel()` e `cuido_da_crianca()`. Só `authenticated` executa funções; `anon` não executa nenhuma. | Vale mesmo se o app ou a API tiver bug |
| RF01: pendente e recusado não acessam | Banco: as funções de permissão exigem `status_cadastro = 'aprovado'`. Código: no login, lê `usuarios.status_cadastro` e mostra a mensagem | O banco bloqueia; o código explica a situação |
| RF01: pedir cadastro, aprovar e recusar | Banco: funções `pedir_cadastro()` e `decidir_pedido_cadastro()`. Código: com a confirmação de e-mail ligada, chamar `pedir_cadastro()` no primeiro login, porque o signUp não devolve sessão. | O status e o histórico do pedido mudam juntos, numa transação. Ninguém se aprova sozinho. |
| RF01, RF06, RF21: aviso gerado na hora | Banco: gatilhos gravam em `notificacoes` na mesma transação do registro | Não existe registro sem aviso |
| Entrega do aviso (tela, push) | Código: Supabase Realtime em `notificacoes` e envio de push | Depende do canal e do aparelho |
| RF05: cadastro do cuidador | Código: Edge Function com `service_role` cria o login (Admin API) e grava em `usuarios`. Banco: `check` garante cuidador sempre aprovado; gatilho só deixa cuidador em `cuidadores_turmas` | Criar login exige chave de serviço, que não pode ficar no navegador |
| RF06: só o coordenador enturma | Banco: gatilho em `criancas` e RLS | Os pais podem editar a criança, mas não a turma |
| RF06: necessidade só com criança enturmada | Banco: gatilho em `necessidades` e `recorrencias`. Código: esconde o botão e explica | Defesa dupla. O código dá a mensagem amigável. |
| RF07 a RF10, RF15: valores válidos | Banco: `check`. Código: formulários com as opções | Defesa dupla |
| RF16: medicação com nome, dose e receita | Banco: `check`. Código: envia a receita ao Storage antes de gravar | O banco não aceita medicação sem receita |
| RF16: cada horário executado uma vez | Banco: chave primária em `atendimentos` e `nao_execucoes` e trava `for update` na necessidade. Para não haver duas necessidades do mesmo remédio no mesmo horário, há um índice único de medicação. | Só o banco resolve dois cuidadores clicando ao mesmo tempo |
| RF17: gerar necessidades da recorrência | Banco: `gerar_necessidades_recorrentes()`, que não duplica e trava as regras que lê, e gatilhos que regeneram ao pausar, editar ou cancelar. Código: agendar a função 1 vez por dia (pg_cron ou Edge Function agendada) | A regra de datas fica num lugar só. A trava evita horários antigos ou dose dupla se os pais editarem durante a geração. |
| RF18: justificativa obrigatória | Banco: `check` em `nao_execucoes` | Não existe não execução sem justificativa |
| RF19: histórico de execução | Banco: `atendimentos` e `nao_execucoes` só aceitam inserção (UPDATE, DELETE e TRUNCATE bloqueados), com hora do servidor para usuários do app, e o status só muda junto com eles | Auditoria que nenhum usuário altera. O backend com chave de serviço pode gravar com outro horário (como faz o `dados.sql`) e é tratado como confiável. |
| RF20: quando avisar (antecedência, repetição) | Código: job que consulta `necessidades_situacao` e grava os alertas | Regra ainda não definida e fácil de mudar |
| RF20: alerta que não vale mais | Banco: gatilho descarta o alerta se a necessidade não está pendente, se está suspensa, se a criança está ausente agora, se o atraso é antes do horário ou se o cuidador não é da turma | O status pode mudar entre a consulta do job e a gravação |
| RF22: suspensão por ausência | Banco: `necessidade_suspensa()` e a visão `necessidades_situacao` | Calculada, sem job; vale também para necessidades já pendentes |
| RF11: linha do tempo | Banco: visão `linha_do_tempo`. Código: tela em tempo real (Realtime) e resumo no fim do dia (job) | A visão junta tudo com o mesmo RLS; o horário do resumo é configuração |
| Arquivos (receita, atestado) | Código: upload no Storage. Configuração: bucket e políticas do Storage (fora do `schema.sql`) | O banco guarda só o caminho |

## 5. Como rodar

No SQL Editor do Supabase, num projeto vazio:

1. Rode [`db/schema.sql`](../db/schema.sql).
2. Em Authentication > Users, crie os 9 usuários listados no começo de [`db/dados.sql`](../db/dados.sql), com e-mail, senha e "Auto Confirm User". Não precisa copiar ids: o script acha cada um pelo e-mail.
3. Rode [`db/dados.sql`](../db/dados.sql).
4. Agende `select gerar_necessidades_recorrentes();` uma vez por dia (pg_cron ou Edge Function agendada).

O que os dados de exemplo cobrem:

| Caso | Dados |
| --- | --- |
| Pedido pendente e recusado (RF01) | Rafael (pendente) e Bruno (recusado, pode pedir de novo) |
| Cuidador sem turma (RF05) | Carla não vê criança nenhuma |
| Criança sem turma (RF06) | Lara: aparece em `criancas_sem_turma` e não aceita necessidade |
| Dois responsáveis (RF02) | Joana e Caio veem a Alice |
| Rotina do dia (RF07 a RF11) | Alice: alimentação, sono, fralda, humor e atividades de hoje |
| Recorrência (RF17) | Alice: mamadeira às 10h, de segunda a sexta |
| Medicação recorrente (RF16) | Theo: amoxicilina às 8h e às 16h por 7 dias, com receita |
| Atendida e não executada (RF13, RF18, RF19) | Alice: leite materno atendido; pomada não executada, com justificativa |
| Ausência (RF22) | Theo, hoje e amanhã: os horários de medicação nesse período aparecem como `suspensa` |
| Ocorrência (RF21) | Alice: mordida; Joana e Caio recebem o aviso |

## 6. Decisões em aberto

Estes pontos não estão nos requisitos. O modelo usa a opção indicada, que precisa ser confirmada:

1. **Valores de `qualidade` do sono, `humor` e `prioridade`:** usei `boa/regular/ruim`, `feliz/tranquilo/choroso/irritado/sonolento` e `baixa/normal/alta`.
2. **Xixi e cocô na mesma troca:** o RF09 diz "xixi ou cocô", então hoje isso vira duas linhas.
3. **Segundo responsável:** não há RF para o outro pai ou mãe se vincular à criança. Hoje só o coordenador vincula.
4. **Situação `suspensa` na tela dos pais:** o RF14 lista só pendente, atendida e não executada.
5. **Antecedência e repetição do alerta (RF20):** já estava em aberto nos fluxogramas.
6. **Horizonte da recorrência:** a função gera de hoje até 7 dias à frente. Se duas recorrências tiverem o mesmo remédio no mesmo horário, a segunda pula esse horário sem avisar.
7. **Ausência não é editada nem cancelada:** os requisitos não preveem isso. Hoje uma ausência registrada não pode mudar, nem pelo backend. Se a criança voltar antes, o cuidador ainda registra as necessidades, mas a ausência continua no histórico com o período original. Falta decidir quem encerra a ausência antes (pais ou coordenador).
8. **Faixa etária x idade:** o banco não confere se a idade da criança combina com a faixa da turma.
9. **Troca de turma com necessidades pendentes:** o novo cuidador passa a vê-las. Não há regra além disso.
10. **Bucket e políticas do Storage** para receita e atestado ainda não estão no `schema.sql`.
11. **Correção de rotina:** os RFs não falam em corrigir registros. Hoje cada cuidador corrige só o que ele mesmo registrou (ex.: fechar o próprio registro de sono).
12. **Atendimento antecipado:** o cuidador pode marcar como atendida uma necessidade de um horário futuro.
13. **Cancelar necessidade avulsa:** os pais ainda não podem.
14. **Dois papéis e desligamento:** uma funcionária que também é mãe precisaria de dois logins. Não há como desativar um cuidador que saiu, além de tirá-lo das turmas.

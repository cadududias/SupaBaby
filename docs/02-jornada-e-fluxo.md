# SupaBaby: Fluxogramas (diagramas como código)

Fluxogramas em Mermaid, derivados de [requisitos-funcionais.md](requisitos-funcionais.md). O GitHub desenha os diagramas direto neste arquivo. Cada diagrama indica os requisitos que cobre (RFxx).

Índice:

1. [Visão geral por perfil](#1-visão-geral-por-perfil)
2. [Acesso e permissões](#2-acesso-e-permissões-rf01-rf02)
    - [Aprovação de cadastro pelo coordenador](#aprovação-de-cadastro-pelo-coordenador)
3. [Cadastro da criança e enturmação](#3-cadastro-da-criança-e-enturmação-rf03-rf04-rf05-rf06)
4. [Rotina diária e linha do tempo](#4-rotina-diária-e-linha-do-tempo-rf07-a-rf11)
5. [Ciclo de vida da necessidade](#5-ciclo-de-vida-da-necessidade-rf12-a-rf19)
6. [Necessidade de medicação](#6-necessidade-de-medicação-rf16)
7. [Necessidade recorrente](#7-necessidade-recorrente-rf17)
8. [Alerta de horário](#8-alerta-de-horário-rf20)
9. [Ocorrência](#9-ocorrência-rf21)
10. [Aviso de ausência](#10-aviso-de-ausência-rf22)
11. [Matriz de cobertura](#11-matriz-de-cobertura)

## 1. Visão geral por perfil

```mermaid
flowchart LR
    subgraph Pais["Pais"]
        P0[Pede cadastro pela tela de login]
        P1[Cadastra criança e ficha de saúde]
        P2[Envia necessidades]
        P3[Acompanha status e linha do tempo]
        P4[Avisa ausência]
    end
    subgraph Coord["Coordenador"]
        C0[Aprova ou recusa cadastro dos pais]
        C2[Cria turmas]
        C1[Cadastra cuidadores e atribui às turmas]
        C3[Enturma crianças]
    end
    subgraph Cuid["Cuidador"]
        U1[Registra rotina]
        U2[Executa necessidades]
        U3[Registra ocorrências]
    end

    P0 -->|pedido pendente| C0
    C0 -->|aprovado| P1
    P1 -->|aviso ao coordenador| C3
    C2 --> C1
    C2 --> C3
    C3 -->|criança enturmada| P2
    P2 --> U2
    U2 --> P3
    U1 --> P3
    U3 -->|notifica na hora| P3
    P4 -->|suspende necessidades| U2
```

## 2. Acesso e permissões (RF01, RF02)

O coordenador controla quem entra no sistema. Os pais podem pedir cadastro pelo botão da tela de login, mas só acessam depois que o coordenador aprova. O cuidador é cadastrado pelo próprio coordenador (RF05).

```mermaid
flowchart TD
    A([Usuário abre o sistema]) --> B{Está logado?}
    B -- Não --> C[Tela de login com botão Cadastrar-se]
    C --> D{O que o usuário faz?}
    D -- Entrar --> E{Credenciais válidas?}
    E -- Não --> F[Mensagem de erro]
    F --> C
    E -- Sim --> G{Cadastro aprovado?}
    G -- Não, aguardando --> H[Mensagem: cadastro aguardando aprovação do coordenador]
    G -- Não, recusado --> H2[Mensagem: cadastro não aprovado, pode pedir de novo]
    H --> C
    H2 --> C
    G -- Sim --> I{Qual o perfil?}
    B -- Sim --> I
    D -- Cadastrar-se --> R[Pais preenchem o cadastro]
    R --> S[(Cadastro pendente)]
    S --> T[Coordenador é avisado de novo pedido]
    I -- Pais --> J[Vê só os dados das próprias crianças]
    I -- Cuidador --> K[Vê só as crianças das turmas atribuídas a ele]
    I -- Coordenador --> L[Vê os dados de todas as turmas]
```

### Aprovação de cadastro pelo coordenador

```mermaid
flowchart TD
    A([Coordenador logado]) --> B[Vê a lista de cadastros pendentes]
    B --> C{Coordenador decide}
    C -- Aprova --> D[Aprova]
    C -- Recusa --> E[Recusa]
    D --> F[(Cadastro aprovado)]
    F --> G[Pais passam a conseguir entrar]
    E --> H[(Cadastro recusado)]
    H --> I[Pais não acessam, mas podem pedir cadastro de novo pela tela de login]

    J([Coordenador cadastra cuidador]) --> K[(Cuidador aprovado ao ser criado)]
    K --> M[Cuidador já pode entrar no sistema]
    K --> L[Coordenador atribui o cuidador a turmas já criadas]
    L --> N[Cuidador vê apenas as crianças dessas turmas]
```

## 3. Cadastro da criança e enturmação (RF03, RF04, RF05, RF06)

```mermaid
flowchart TD
    A([Pais com cadastro aprovado e logados]) --> B[Cadastra a criança]
    B --> C[Preenche a ficha de saúde: alergias, restrições alimentares, condições de saúde, tipo sanguíneo, plano de saúde, pediatra]
    C --> D[(Criança salva, sem turma)]
    D --> E[Coordenador é avisado do novo cadastro]
    D --> F[Criança entra na lista de crianças sem turma]
    F --> G{Turma da faixa etária já existe?}
    G -- Não --> H[Coordenador cria a turma: Berçário I, Berçário II ou Maternal I]
    H --> I
    G -- Sim --> I[Coordenador enturma a criança]
    I --> J[(Criança enturmada)]
    J --> K[Pais podem enviar necessidades]

    L([Coordenador]) --> M[Cadastra cuidador]
    M --> N[Atribui o cuidador a uma ou mais turmas]
    N --> O[(Cuidador vê as crianças dessas turmas)]
```

Enquanto a criança estiver sem turma, os pais não conseguem enviar necessidades (RF06).

## 4. Rotina diária e linha do tempo (RF07 a RF11)

```mermaid
flowchart TD
    A([Cuidador escolhe uma criança da turma]) --> B{Que registro?}
    B -- Alimentação --> C[RF07: o que foi oferecido, quanto aceitou - tudo, metade ou recusou, horário e ml da mamadeira]
    B -- Sono --> D[RF08: início, fim e qualidade]
    B -- Fralda --> E[RF09: horário, tipo - xixi ou cocô e observação da consistência]
    B -- Humor e atividades --> F[RF10: humor e atividades do dia]
    C --> G[(Registro salvo)]
    D --> G
    E --> G
    F --> G
    G --> H[Linha do tempo do dia da criança]

    I[Necessidades e status - RF12 a RF18] --> H
    J[Ocorrências - RF21] --> H

    H --> K{Como os pais veem?}
    K -- Em tempo real --> L[Acompanham durante o dia]
    K -- Resumo --> M[Recebem o resumo no fim do dia]
```

## 5. Ciclo de vida da necessidade (RF12 a RF19)

```mermaid
flowchart TD
    A([Pais criam necessidade]) --> B{Criança está enturmada?}
    B -- Não --> B1[Bloqueado: aguardar o coordenador enturmar]
    B -- Sim --> C[Informa categoria, prioridade e horário previsto]
    C --> D{Categoria é medicação?}
    D -- Sim --> E[Valida nome, dose e receita conforme a seção 6]
    D -- Não --> F
    E --> F{É recorrente?}
    F -- Sim --> G[Fluxo de recorrência - seção 7]
    F -- Não --> J{O horário previsto cai dentro de uma ausência?}
    G -->|A cada horário da regra| J
    J -- Sim --> K[(Suspensa: sem alerta e sem pendência)]
    J -- Não --> H[(Necessidade pendente)]
    H -->|Ausência registrada depois, cobrindo o horário| K
    H --> I[Cuidador vê a necessidade na sua turma]
    I --> L[Cuidador atende no horário e, para medicação, segue a seção 6]
    L --> M{Conseguiu executar?}
    M -- Sim --> N[Marca como atendida]
    M -- Não --> O[Marca como não executada]
    O --> P{Justificativa preenchida?}
    P -- Não --> O1[Bloqueia: justificativa é obrigatória]
    O1 --> O
    P -- Sim --> Q[(Status: não executada, com justificativa)]
    N --> R[(Status: atendida)]
    N --> S[(Histórico: quem atendeu e quando)]
    Q --> U[(Histórico de não execução: quem registrou, quando e por quê)]
    R --> T[Pais veem o status e a justificativa quando houver]
    Q --> T
    H --> T
```

Categorias: alimentação, leite materno, medicação, higiene, sono e outros (RF15).
A suspensão vale por horário. Uma necessidade com horário dentro da ausência fica suspensa e não volta a pendente quando a ausência termina, então não gera alerta de atraso. Se a ausência for registrada depois, as necessidades já pendentes com horário dentro do período também ficam suspensas. Os horários depois do fim da ausência seguem o fluxo normal.

Status visíveis aos pais: pendente, atendida e não executada (RF14). O cuidador marca a necessidade como atendida ou não executada; não existe status "executada".

## 6. Necessidade de medicação (RF16)

```mermaid
flowchart TD
    A([Categoria: medicação]) --> B[Pais informam nome do medicamento e dose]
    B --> C{Receita anexada?}
    C -- Não --> D[Bloqueia o envio: receita é obrigatória]
    D --> C
    C -- Sim --> E[Segue para a definição de recorrência na seção 5]

    F([Cuidador vai executar a medicação]) --> G{Esse horário já foi atendido?}
    G -- Sim --> H[Bloqueia: cada horário só é atendido uma vez]
    G -- Não --> I[Cuidador prossegue e registra o resultado na seção 5]
```

## 7. Necessidade recorrente (RF17)

```mermaid
flowchart TD
    A([Pais criam necessidade recorrente]) --> B[Define a regra, ex.: mamadeira às 10h, segunda a sexta]
    B --> C{Informou data final?}
    C -- Sim --> D[Recorrência vale até a data final]
    C -- Não --> E[Recorrência sem data final]
    D --> F[(Recorrência ativa)]
    E --> F
    F --> G[Gera necessidades nos dias e horários da regra]
    F --> H{Pais querem mudar a recorrência?}
    H -- Pausar --> I[(Recorrência pausada: não gera necessidades)]
    I -->|retomar| F
    H -- Editar --> J[Altera a regra]
    J --> F
    H -- Cancelar --> K[(Recorrência cancelada)]
```

## 8. Alerta de horário (RF20)

O sistema reavalia a necessidade antes de cada aviso. A antecedência do primeiro aviso e a frequência de repetição ainda não foram definidas.

```mermaid
flowchart TD
    A([Verificação de horário]) --> D{Qual é o status atual?}
    D -- Atendida --> E([Encerrada: sem alerta])
    D -- Não executada --> E
    D -- Pendente --> B{Criança em período de ausência?}
    B -- Sim --> C([Suspensa: sem alerta e sem pendência])
    B -- Não --> F{Já passou do horário previsto?}
    F -- Sim --> G[Avisa o cuidador do atraso]
    F -- Não --> H{O horário está próximo?}
    H -- Sim --> I[Avisa o cuidador da proximidade do horário]
    H -- Não --> J([Sem aviso nesta verificação])
```

## 9. Ocorrência (RF21)

```mermaid
flowchart TD
    A([Cuidador observa um fato: queda, febre, mordida...]) --> B[Registra a ocorrência]
    B --> C[(Ocorrência salva)]
    C --> D[Notifica os pais da criança no momento do registro]
    C --> E[Aparece na linha do tempo do dia - RF11]
```

## 10. Aviso de ausência (RF22)

```mermaid
flowchart TD
    A([Pais avisam a ausência]) --> B[Informam o motivo: doença e o período]
    B --> C{Querem anexar atestado?}
    C -- Sim --> D[Anexam o atestado]
    C -- Não --> E
    D --> E[(Ausência registrada com período)]
    E --> F[Necessidades com horário dentro do período ficam suspensas, inclusive as que já estavam pendentes]
    F --> G[Sem alertas e sem pendências para o cuidador]
    E --> H{Período terminou?}
    H -- Sim --> I[Necessidades com horário depois do fim seguem normalmente]
    H -- Não --> F
    I --> J[Horários que caíram na ausência continuam suspensos e não geram atraso]
```

O atestado é opcional: a ausência é registrada com ou sem ele.

## 11. Matriz de cobertura

| Requisito | Diagrama |
| --- | --- |
| RF01, RF02 | 2 (inclui aprovação de cadastro pelo coordenador) |
| RF03, RF04 | 3 |
| RF05 | 2 e 3 |
| RF06 | 3 e 5 |
| RF07 a RF10 | 4 |
| RF11 | 4 |
| RF12, RF13, RF14, RF15, RF18, RF19 | 5 |
| RF16 | 6 |
| RF17 | 7 |
| RF20 | 8 |
| RF21 | 9 |
| RF22 | 5, 8 e 10 |

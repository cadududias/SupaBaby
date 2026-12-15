# SupaBaby: Requisitos Funcionais

Sistema de gestão de creche para crianças de 0 a 3 anos (Berçário I, Berçário II e Maternal I).

Este documento lista apenas os requisitos funcionais aprovados. Ele não descreve implementação, arquitetura nem requisitos não funcionais.

## Atores

| Ator | Descrição |
| --- | --- |
| Pais | Responsáveis pela criança. Cadastram as crianças, enviam necessidades e acompanham a rotina. |
| Funcionários | Equipe da creche (professoras, auxiliares, berçaristas). Executam as necessidades e registram a rotina. |
| Coordenação | Gestão pedagógica e operacional da creche. |
| Administrador | Responsável pelos cadastros de funcionários, turmas e permissões. |

## 1. Acesso e perfis

**RF01 – Login de pais e funcionários**
O sistema deve permitir que pais e funcionários acessem o sistema com login próprio.

**RF02 – Perfis de acesso**
O sistema deve ter os perfis Pai/Responsável, Funcionário, Coordenação e Administrador, cada um com permissões diferentes.
- Os pais acessam apenas os dados das próprias crianças.
- Os funcionários acessam apenas os dados das crianças das turmas às quais estão atribuídos.

## 2. Cadastro

**RF03 – Cadastro de crianças pelos pais**
Os pais devem poder cadastrar as próprias crianças.

**RF04 – Ficha de saúde da criança**
Na ficha da criança, os pais devem poder registrar alergias, restrições alimentares, condições de saúde, tipo sanguíneo, plano de saúde e pediatra.

**RF05 – Cadastro de funcionários**
O administrador deve poder cadastrar funcionários informando o cargo (professora, auxiliar, berçarista, nutricionista, coordenação) e atribuí-los a turmas.

**RF06 – Cadastro de turmas**
O administrador deve poder criar turmas por faixa etária (Berçário I, Berçário II, Maternal I) e enturmar as crianças.

## 3. Rotina diária (agenda digital)

**RF07 – Registro de alimentação**
Os funcionários devem poder registrar a alimentação da criança:
- o que foi oferecido;
- quanto foi aceito (tudo, metade, recusou);
- o horário;
- a quantidade da mamadeira, em ml.

**RF08 – Registro de sono**
Os funcionários devem poder registrar o sono da criança, com horário de início, horário de fim e qualidade.

**RF09 – Registro de troca de fralda**
Os funcionários devem poder registrar cada troca de fralda, com horário e tipo (xixi ou cocô) e observação sobre a consistência.

**RF10 – Registro de humor e atividades**
Os funcionários devem poder registrar o humor da criança e as atividades realizadas no dia.

**RF11 – Linha do tempo para os pais**
Os pais devem poder ver a linha do tempo do dia da criança, em tempo real ou como resumo no fim do dia, com os registros dos RF07 a RF10.

**RF12 – Orientações sobre leite materno**
Os pais devem poder enviar orientações sobre o leite materno: quantidade armazenada, validade e horário de oferta.

## 4. Necessidades

**RF13 – Envio de necessidades pelos pais**
Os pais devem poder enviar necessidades das crianças para a creche.

**RF14 – Execução de necessidades pelos funcionários**
Os funcionários devem poder ver as necessidades das crianças das suas turmas e marcá-las como executadas.

**RF15 – Acompanhamento pelos pais**
Os pais devem poder ver quais necessidades foram atendidas.

**RF16 – Categoria, prioridade e horário**
Cada necessidade deve ter categoria (alimentação, medicação, higiene, sono, outros), prioridade e horário previsto.

**RF17 – Necessidades recorrentes**
Os pais devem poder criar necessidades recorrentes. Exemplo: "mamadeira às 10h, de segunda a sexta".

**RF18 – Necessidade não executada**
O funcionário deve poder marcar uma necessidade como "não executada". Nesse caso, a justificativa é obrigatória.

**RF19 – Histórico de execução**
O sistema deve guardar quem executou cada necessidade e quando, para fins de auditoria.

**RF20 – Alerta de horário**
O sistema deve avisar o funcionário quando uma necessidade estiver próxima do horário previsto ou atrasada.

## 5. Saúde e medicação

**RF21 – Autorização de medicação**
Os pais devem poder enviar a autorização de medicação com nome do medicamento, dose, horário, período de uso e anexo da receita.

**RF22 – Registro de administração de medicação**
O funcionário deve registrar cada administração de medicamento autorizado.
- O sistema não deve permitir registrar a mesma dose duas vezes no mesmo horário.

**RF23 – Registro de ocorrências**
Os funcionários devem poder registrar ocorrências (por exemplo: queda, febre, mordida).
- Os pais da criança devem ser notificados no momento do registro.

**RF24 – Aviso de ausência**
Os pais devem poder informar a ausência da criança por doença, com o motivo e o anexo do atestado.

## Rastreabilidade

Numeração usada na lista de sugestões que originou este documento:

| Este documento | Lista de sugestões |
| --- | --- |
| RF01 | Requisito original (login) e RF41 |
| RF02 | RF41 |
| RF03 | Requisito original (pais criam crianças) |
| RF04 | RF06 |
| RF05 | RF09 |
| RF06 | RF10 |
| RF07 a RF12 | RF12 a RF17 |
| RF13 a RF15 | Requisitos originais (necessidades) |
| RF16 a RF20 | RF18 a RF22 |
| RF21 a RF23 | RF23 a RF25 |
| RF24 | RF27 |

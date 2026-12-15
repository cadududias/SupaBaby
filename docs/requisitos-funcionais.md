# SupaBaby: Requisitos Funcionais

Sistema de gestão de creche para crianças de 0 a 3 anos (Berçário I, Berçário II e Maternal I).

Este documento lista apenas os requisitos funcionais aprovados. Ele não descreve implementação, arquitetura nem requisitos não funcionais.

## Perfis

| Perfil | Descrição |
| --- | --- |
| Pais | Responsáveis pela criança. Cadastram as crianças, enviam necessidades e acompanham a rotina. |
| Cuidador | Equipe que atende as crianças nas turmas. Executa as necessidades e registra a rotina. |
| Coordenador | Gestão da creche. Cadastra cuidadores e turmas, enturma as crianças e acompanha todas as turmas. |

## 1. Acesso e perfis

**RF01 – Login**
O sistema deve permitir que pais, cuidadores e coordenadores acessem o sistema com login próprio.
- A tela de login deve ter um botão para os pais pedirem cadastro.
- O coordenador controla o acesso: os pais só entram depois que o coordenador aprova o cadastro.
- O coordenador deve ser avisado a cada novo pedido de cadastro e pode aprovar ou recusar.
- Quem tem cadastro pendente ou recusado não acessa o sistema e vê uma mensagem explicando a situação.
- Os pais com cadastro recusado podem pedir cadastro de novo.

**RF02 – Perfis de acesso**
O sistema deve ter os perfis Pais, Cuidador e Coordenador, cada um com permissões diferentes.
- Os pais acessam apenas os dados das próprias crianças.
- O cuidador acessa apenas os dados das crianças das turmas às quais está atribuído.
- O coordenador acessa os dados de todas as turmas.

## 2. Cadastro

**RF03 – Cadastro de crianças pelos pais**
Os pais devem poder cadastrar as próprias crianças.

**RF04 – Ficha de saúde da criança**
Na ficha da criança, os pais devem poder registrar alergias, restrições alimentares, condições de saúde, tipo sanguíneo, plano de saúde e pediatra.

**RF05 – Cadastro de cuidadores**
O coordenador deve poder cadastrar cuidadores e atribuí-los a turmas já criadas (RF06).
- O cadastro do cuidador é aprovado automaticamente e permite acesso imediato ao sistema. Até receber uma turma, o cuidador não tem acesso aos dados de nenhuma criança (RF02).

**RF06 – Cadastro de turmas e enturmação**
O coordenador deve poder criar turmas por faixa etária (Berçário I, Berçário II, Maternal I) e enturmar as crianças.
- O coordenador deve ser avisado a cada criança cadastrada pelos pais.
- O coordenador deve ver a lista de crianças ainda sem turma.
- Os pais só podem enviar necessidades depois que a criança estiver enturmada.

## 3. Rotina diária (agenda digital)

**RF07 – Registro de alimentação**
Os cuidadores devem poder registrar a alimentação da criança:
- o que foi oferecido;
- quanto foi aceito (tudo, metade, recusou);
- o horário;
- a quantidade da mamadeira, em ml.

**RF08 – Registro de sono**
Os cuidadores devem poder registrar o sono da criança, com horário de início, horário de fim e qualidade.

**RF09 – Registro de troca de fralda**
Os cuidadores devem poder registrar cada troca de fralda, com horário e tipo (xixi ou cocô) e observação sobre a consistência.

**RF10 – Registro de humor e atividades**
Os cuidadores devem poder registrar o humor da criança e as atividades realizadas no dia.

**RF11 – Linha do tempo para os pais**
Os pais devem poder ver a linha do tempo do dia da criança, em tempo real ou como resumo no fim do dia, com todos os registros do dia:
- a rotina (RF07 a RF10);
- as necessidades e o status de cada uma (RF12 a RF18);
- as ocorrências (RF21).

## 4. Necessidades

**RF12 – Envio de necessidades pelos pais**
Os pais devem poder enviar necessidades das crianças para a creche.

**RF13 – Execução de necessidades pelos cuidadores**
Os cuidadores devem poder ver as necessidades das crianças das suas turmas e marcá-las como atendidas.

**RF14 – Acompanhamento pelos pais**
Os pais devem poder ver o status de cada necessidade (pendente, atendida ou não executada) e, quando houver, a justificativa.

**RF15 – Categoria, prioridade e horário**
Cada necessidade deve ter categoria, prioridade e horário previsto.
- Categorias: alimentação, leite materno, medicação, higiene, sono, outros.

**RF16 – Necessidade de medicação**
Uma necessidade da categoria "medicação" deve informar o nome do medicamento e a dose, com a receita anexada.
- Cada horário previsto só pode ser executado uma vez.

**RF17 – Necessidades recorrentes**
Os pais devem poder criar necessidades recorrentes. Exemplo: "mamadeira às 10h, de segunda a sexta".
- A recorrência pode ter data final, que é opcional.
- Os pais podem pausar, editar ou cancelar a recorrência.

**RF18 – Necessidade não executada**
O cuidador deve poder marcar uma necessidade como "não executada". Nesse caso, a justificativa é obrigatória.

**RF19 – Histórico de execução**
O sistema deve guardar quem executou cada necessidade e quando, para fins de auditoria.
- Para uma necessidade não executada, o sistema deve guardar separadamente quem registrou a não execução, quando e a justificativa (RF18).

**RF20 – Alerta de horário**
O sistema deve avisar o cuidador quando uma necessidade pendente estiver próxima do horário previsto ou atrasada.
- Antes de cada aviso, o sistema deve verificar o status atual e se a criança está em período de ausência (RF22).
- O aviso de atraso só pode ser enviado depois que o horário previsto passar.

## 5. Saúde e ausências

**RF21 – Registro de ocorrências**
Os cuidadores devem poder registrar ocorrências (por exemplo: queda, febre, mordida).
- Os pais da criança devem ser notificados no momento do registro.

**RF22 – Aviso de ausência**
Os pais devem poder informar o motivo e o período da ausência da criança por doença. O anexo do atestado é opcional.
- As necessidades com horário dentro do período da ausência ficam suspensas e não geram alertas nem pendências, inclusive as que já estavam pendentes quando a ausência foi registrada.
- Quando o período termina, só as necessidades com horário depois do fim seguem normalmente. As que caíram dentro da ausência continuam suspensas e não geram alerta de atraso.

# SupaBaby · Protótipo infantil

Abra [index.html](index.html) no navegador depois de baixar a pasta completa. O protótipo funciona offline e começa na agenda da Alice com o perfil de Joana Lima.

![Agenda da Alice no protótipo infantil](previa.png)

Use o avatar no topo para trocar de perfil. No celular, **Mais** abre o restante do menu. Em **Sair**, é possível testar o login ou pedir cadastro.

Mudar de perfil preserva os registros confirmados na mesma aba. **Recarregar a página reinicia a demonstração.**

## Roteiro de teste

1. Com **Joana Lima**, abra uma refeição, consulte a ficha de saúde e envie uma necessidade para hoje. Use **Repetir semanalmente** para testar vários horários e a aba **Recorrências** para editar, pausar, retomar ou cancelar.
2. Mude pelo avatar para **Ana Souza**. Localize a necessidade, marque como atendida ou justifique a não execução. Registre uma refeição, sono, troca ou atividade. Registre uma ocorrência.
3. Entre como **Caio Lima**, também responsável pela Alice. Consulte o sino, a agenda e o histórico da necessidade. Use **Marcos Oliveira** para ver uma família diferente.
4. Com **Marcos**, veja as necessidades suspensas do Theo e selecione Lara para conferir o bloqueio de envio enquanto ela aguarda turma.
5. Com **Helena Prado**, atribua uma turma à Lara. Crie outra turma, cadastre um cuidador ou atribua turmas à Carla. Volte a Marcos para enviar uma necessidade da Lara.
6. Em **Sair**, peça cadastro com um nome e e-mail fictícios. Use **Explorar perfis de teste** para voltar à Helena e decidir o pedido. Se aprovar, entre com a nova conta, cadastre uma criança e verifique o aviso da coordenação.

A senha simulada é `demo` para todos os e-mails, inclusive os novos. Exemplos de login são `joana@supababy.test`, `ana@supababy.test` e `coordenacao@supababy.test`. Rafael começa com pedido pendente, Bruno com pedido recusado e Carla sem turma.

## Limites da simulação

- A página só usa arquivos locais de HTML, CSS, JavaScript, SVG e fontes. Não há instalação, servidor, acesso à internet, autenticação real, banco, armazenamento persistente ou envio de notificações externas.
- Use somente dados fictícios. O seletor de perfil serve para demonstração. Receitas e atestados exibem apenas o nome do arquivo escolhido. O conteúdo não é lido nem enviado.
- O dia inicial segue São Paulo. O relógio de teste começa às 12h50 e avança enquanto a página estiver aberta. Os alertas aparecem na interface com até 15 minutos de antecedência e só indicam atraso depois do horário. A antecedência foi escolhida para a demonstração.
- A agenda gera os horários recorrentes ao consultar uma data. Pausar, editar ou cancelar preserva registros anteriores e resultados já confirmados. Os avisos de ausência suspendem os horários desde o início, inclusive, até o fim, exclusive. A situação **Suspensa** é visível para a família. O cuidador pode registrar o retorno antecipado na própria necessidade.
- A separação entre perfis e a prevenção de duplicidade simulam a experiência em uma aba. Não demonstram segurança, concorrência ou sincronização entre dispositivos.

## Referências

Os fluxos seguem os [requisitos RF01 a RF22](../docs/requisitos-funcionais.md), os [fluxogramas](../docs/02-jornada-e-fluxo.md) e o [modelo de dados](../docs/03-modelo-de-dados.md). Os exemplos foram adaptados de [dados.sql](../db/dados.sql). Nenhum SQL é executado.

A identidade visual segue a proposta Bom dia, com o sol sorridente e as cores coral e amarelo. A fonte local [Nunito](assets/LICENSE) usa a licença SIL Open Font License.

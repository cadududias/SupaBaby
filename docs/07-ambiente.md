# SupaBaby em desenvolvimento

## 1. Confira as ferramentas

Instale o Git e o **Node.js 22 ou mais recente**, com npm. A opção
`--env-file` existe desde o Node 20.6, mas a versão do cliente Supabase
fixada pelo projeto exige Node 22. Confira no terminal.

```sh
git --version
node --version
npm --version
```

## 2. Baixe o código

```sh
git clone https://github.com/gabrielakihiro-dev/SupaBaby.git
cd SupaBaby
npm install
```

Use `npm install` sem nome de pacote. Enquanto a PR do Doc 1 estiver em
revisão, use `git switch doc-1/banco-e-infra` para acessar os arquivos abaixo.
Depois do merge, basta a `main`.

Na primeira configuração, copie `.env.example` para `.env.local` na raiz.
No PowerShell, use `Copy-Item .env.example .env.local`. No Bash, use
`cp .env.example .env.local`. Preserve o arquivo existente se já estiver preenchido.

## 3. Escolha o projeto Supabase

Use um **projeto próprio de desenvolvimento** para começar do zero, testar
permissões e criar dados fictícios. No painel do Supabase, crie um projeto
vazio e guarde a senha do banco em um gerenciador de senhas.

O **projeto do time** já tem a base compartilhada. Use-o para conferir a
integração com a equipe. Pule a instalação do banco nesse caso. Repetir
`schema.sql` ou `dados.sql` no projeto do time causa conflitos.

## 4. Preencha o arquivo local

Copie a URL em **Connect** e procure as chaves em **Project Settings → API Keys**.
Todos os valores precisam pertencer ao mesmo projeto.

| Variável em `.env.local` | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL, que começa com `https://`. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública do projeto, publishable ou anon. O app e os testes com login usam essa chave. |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave administrativa secret ou service_role. Serve para criar logins no servidor e no script da T02. Ela ignora as políticas de acesso. |
| `SENHA_USUARIOS_TESTE` | Acrescente esta linha ao arquivo local de quem roda os scripts. Escolha uma senha exclusiva para os nove usuários fictícios do seu projeto. |

Nunca dê o prefixo `NEXT_PUBLIC_` à chave administrativa ou às senhas.
Use `git status --short` e confira que os arquivos locais não aparecem.
Reinicie o servidor depois de mudar as variáveis.

## 5. Prepare o banco vazio

Abra o **SQL Editor** do seu projeto. Para cada arquivo SQL, cole o conteúdo
inteiro em uma consulta nova e clique em **Run**. Siga a ordem.

1. Rode [db/schema.sql](../db/schema.sql) uma vez. Ele cria as tabelas, as funções e as permissões.
2. No terminal, na raiz do repositório, rode o script duas vezes.

   ```sh
   node --env-file=.env.local scripts/criar-usuarios-teste.mjs
   node --env-file=.env.local scripts/criar-usuarios-teste.mjs
   ```

   A primeira execução cria nove logins em **Authentication → Users**.
   A segunda mostra nove linhas com “já existe”. O script preserva as senhas dos logins existentes.
3. Rode [db/dados.sql](../db/dados.sql) uma vez. Confira que
   `select count(*) from public.usuarios;` devolve 9. Os exemplos de rotina
   usam o horário de São Paulo. Se rodar antes das 11h, alguns horários serão futuros.
4. Rode [db/storage.sql](../db/storage.sql). No Storage, confira o bucket
   privado `anexos`, com limite de 5 MB para PDF, JPEG e PNG.
5. Ative **pg_cron** em **Database → Extensions** e rode
   [db/agendamentos.sql](../db/agendamentos.sql). Confira com
   `select jobname, schedule, active from cron.job;`. Procure
   `gerar-recorrencias` às 03:05 UTC e `alertas-de-horario` a cada minuto.
6. Rode [db/realtime.sql](../db/realtime.sql). A publicação `supabase_realtime`
   deve emitir somente `INSERT`. A configuração vale para todas as tabelas da
   publicação. Se a mudança afetar outras tabelas ou schemas, o script para
   antes de alterar a configuração.

Se o seu projeto de desenvolvimento já usa a versão anterior da PR, reaplique
apenas [db/agendamentos.sql](../db/agendamentos.sql) e [db/realtime.sql](../db/realtime.sql).
Mantenha a carga inicial e os usuários existentes.

## 6. Confira o resultado

**Banco.** Rode [testes/banco/cenarios.sql](../testes/banco/cenarios.sql)
inteiro. São sete cenários. Cada um emite um aviso `ok` e desfaz suas alterações
com `rollback`. Se o editor ocultar os avisos, confira se a execução terminou
sem erros. Uma falha interrompe a execução com `FALHOU` e o motivo.

**Anexos.** Use um PDF fictício de até 5 MB. Troque o caminho no comando.
Marcos deve enviar e baixar o arquivo do Theo. Joana deve fazer o mesmo
na pasta da Alice. Depois, o Storage deve bloquear o download e o envio de
Joana na pasta do Theo. Uma sessão inválida faz o teste falhar. Cada execução
bem-sucedida deixa duas cópias do PDF no bucket.

```sh
node --env-file=.env.local scripts/testar-storage.mjs caminho/teste.pdf
```

**Alertas.** Execute o bloco de teste comentado no fim de
[db/agendamentos.sql](../db/agendamentos.sql), sem os delimitadores
`/*` e `*/`. O teste cria quatro horários da Alice dentro da janela do
agendador. Ana deve receber um aviso de proximidade e um de atraso. Os dois
horários cobertos por ausências ficam sem aviso. O teste confere também se
a segunda chamada de cada função devolve zero e desfaz os dados com `rollback`.

**Realtime.** Confira a publicação no SQL Editor. Somente `pubinsert` deve ser
verdadeiro. O Realtime [não aplica o RLS aos eventos de exclusão](https://supabase.com/docs/guides/realtime/postgres-changes#receive-old-records),
que podem expor o ID do aviso a outros usuários.

```sql
select pubinsert, pubupdate, pubdelete, pubtruncate
from pg_publication where pubname = 'supabase_realtime';
```

Abra dois terminais, um para cada comando.

```sh
node --env-file=.env.local scripts/ouvir-notificacoes.mjs joana@supababy.test
node --env-file=.env.local scripts/ouvir-notificacoes.mjs marcos@supababy.test
```

Espere as duas mensagens “Ouvindo”. No SQL Editor do seu projeto de
desenvolvimento, execute o exemplo de `insert` comentado no fim de
[db/realtime.sql](../db/realtime.sql). Ele grava uma ocorrência da Alice.
Só Joana deve receber esse evento entre os dois terminais. Encerre com Ctrl+C.

Se os logins já tiverem senhas individuais, os testes de Storage e Realtime
aceitam um segundo arquivo local com uma linha por conta no formato
`email=senha`. Acrescente `--env-file=.env.supababy.local` logo depois de
`--env-file=.env.local`. A senha individual prevalece para a respectiva conta.
Mantenha ambos os arquivos fora do Git.

## 7. Inicie o app

```sh
npm run dev
```

Abra [localhost:3000](http://localhost:3000) ou a porta indicada pelo
terminal. A página inicial deve carregar sem erro. Ctrl+C encerra o servidor.

## 8. Resolva problemas comuns

| Sintoma | O que conferir |
|---|---|
| Variável ausente | Confira o nome e o valor em `.env.local`. Rode o comando na raiz com `--env-file=.env.local`. |
| Erro ao listar usuários | Confira a chave administrativa e a URL. A chave pública não autoriza a criação de contas. |
| `dados.sql` pede usuários | Confira os nove e-mails em **Authentication → Users**. Rode o script da T02 para criar os ausentes e depois execute a carga de dados. |
| Schema `cron` ausente | Ative `pg_cron` nesse projeto e rode novamente apenas `db/agendamentos.sql`. |
| Login inválido nos testes | Confira a senha usada na criação da conta. Mudar a variável local não redefine senhas no Auth. |

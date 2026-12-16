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

Se as contas tiverem senhas individuais, os scripts de anexos e Realtime
aceitam um segundo arquivo local com uma linha por conta no formato
`email=senha`. Acrescente `--env-file=.env.supababy.local` logo depois de
`--env-file=.env.local`. A senha individual prevalece para a respectiva conta.
Mantenha ambos os arquivos fora do Git.

## 5. Prepare o banco vazio

Abra o **SQL Editor** do seu projeto. Para cada arquivo SQL, cole o conteúdo
inteiro em uma consulta nova e clique em **Run**. Siga a ordem.

1. Rode [db/schema.sql](../db/schema.sql) uma vez. Em seguida, rode
   [db/seguranca.sql](../db/seguranca.sql). Mantenha `supababy_privado` fora
   dos schemas expostos na Data API. As duas RPCs de cadastro continuam em
   `public` com os mesmos argumentos.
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
   privado `anexos`, com limite de 5 MB para PDF, JPEG e PNG. Envie os dois
   PDFs fictícios com a sessão de Marcos. O script também confere o download
   e pode ser repetido sem substituir os arquivos.

   ```sh
   node --env-file=.env.local scripts/preparar-anexos-exemplo.mjs
   ```
5. Ative **pg_cron** em **Database → Extensions** e rode
   [db/agendamentos.sql](../db/agendamentos.sql). Confira com
   `select jobname, schedule, active from cron.job;`. Procure
   `gerar-recorrencias` às 03:05 UTC e `alertas-de-horario` a cada minuto.
6. Rode [db/realtime.sql](../db/realtime.sql). A publicação `supabase_realtime`
   deve emitir somente `INSERT`. A configuração vale para todas as tabelas da
   publicação. Se a mudança afetar outras tabelas ou schemas, o script para
   antes de alterar a configuração.

### Atualizar um projeto de desenvolvimento da versão anterior

Preserve os usuários e a carga inicial. Não repita `schema.sql` nem `dados.sql`.

1. Se a carga ainda usa os caminhos antigos do Theo, execute o comando do passo 4
   e depois [db/corrigir-anexos-exemplo.sql](../db/corrigir-anexos-exemplo.sql).
   A correção exige os dois PDFs no bucket, preserva os horários e interrompe a
   atualização se a receita antiga já tiver desfechos. Use somente com a carga fictícia.
2. Rode [db/seguranca.sql](../db/seguranca.sql),
   [db/agendamentos.sql](../db/agendamentos.sql) e [db/realtime.sql](../db/realtime.sql).
   As políticas de Storage já existentes acompanham a mudança de schema das funções.

No plano Free, o painel pode indicar que a proteção contra senhas vazadas está
desativada. [O recurso exige o plano Pro ou superior](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## 6. Confira o resultado

**Testes locais.** Rode `npm test` na raiz. O Node descobre os arquivos
de teste automaticamente. Os casos de Storage simulam as respostas do SDK.

**Banco.** No SQL Editor, execute [testes/banco/cenarios.sql](../testes/banco/cenarios.sql)
e [testes/banco/seguranca.sql](../testes/banco/seguranca.sql) em consultas separadas.
O primeiro cobre sete cenários. O segundo verifica as permissões e a aprovação
do cadastro. Ambos desfazem as gravações com `rollback`. Se o editor ocultar os
avisos `ok`, confira se a execução terminou sem erros.

**Anexos.** Use um PDF fictício de até 5 MB. Troque o caminho no comando.
Marcos deve enviar e baixar o arquivo do Theo. Joana deve fazer o mesmo
na pasta da Alice. Depois, o Storage deve bloquear o download e o envio de
Joana na pasta do Theo. Uma sessão inválida faz o teste falhar. Cada execução
bem-sucedida deixa duas cópias do PDF no bucket.

```sh
node --env-file=.env.local scripts/testar-storage.mjs scripts/exemplos/receita-exemplo.pdf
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

Espere as duas mensagens “Ouvindo”. No SQL Editor do projeto de desenvolvimento,
execute o bloco comentado no fim de [db/realtime.sql](../db/realtime.sql).
Ele grava duas ocorrências de teste. Confira se voltaram duas linhas e compare
o campo `ocorrencia_id` com cada terminal. Joana deve receber somente a ocorrência
da Alice e Marcos somente a do Theo. O campo `aviso` identifica a notificação.
Encerre os dois terminais com Ctrl+C.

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

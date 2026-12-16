# SupaBaby

Agenda digital de creche para crianças de 0 a 3 anos: rotina do dia, necessidades enviadas pelos pais, medicação com receita, ausências e ocorrências.

- Stack: Next.js 16 (App Router) e Supabase (Postgres com RLS, Auth, Storage e Realtime).
- Documentos do produto: [docs/](docs/). Comece pelos [requisitos](docs/requisitos-funcionais.md) e pelo [contrato de rotas](docs/05-rotas.md).
- Protótipo navegável, sem servidor: [prototipo/](prototipo/README.md).

## Quem faz o quê

O trabalho está dividido em três frentes que rodam ao mesmo tempo, sem mexer nos mesmos arquivos:

| Doc | Pessoa | Frente |
|---|---|---|
| [Doc 1](docs/tarefas/Doc%201.md) | Eduardo | Banco e infraestrutura (Supabase) |
| [Doc 2](docs/tarefas/Doc%202.md) | Gabriel | Regras de negócio e API |
| [Doc 3](docs/tarefas/Doc%203.md) | Grégori | Telas |

O quadro de tasks e os combinados entre as frentes estão em [docs/06-tasks.md](docs/06-tasks.md).

## Rodar

```bash
npm install
cp .env.example .env.local   # preencha com o seu projeto Supabase
npm run dev
```

- `npm install` sem nome de pacote: as dependências estão fixadas no `package-lock.json`.
- `npm test` roda os testes de `testes/`.
- `npm run build` gera a versão de produção.

O passo a passo completo do ambiente chega com o Doc 1 em `docs/07-ambiente.md`.

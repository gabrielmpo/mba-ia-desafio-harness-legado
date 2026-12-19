# Balcão

Central de chamados. Clientes abrem chamados, uma IA faz a triagem (categoria e prioridade) em segundo plano, atendentes assumem, respondem e resolvem, e o admin acompanha as estatísticas.

- `api/`: API em Express + Prisma e o worker de triagem.
- `web/`: front em React + Vite.
- `blackbox/`: testes caixa-preta da API.
- `scripts/`: subida, derrubada e gates.

A IA roda em modo fake por padrão (`AI_MODE=fake`) e não precisa de chave.

## Como rodar

Pré-requisitos: Linux ou macOS, Docker, Git e Node.js LTS.

Na raiz do clone:

```bash
./scripts/up.sh
./scripts/down.sh
./scripts/gates.sh
```

`./scripts/up.sh` sobe API, worker e front, migra o banco, carrega a seed e ativa o hook de pre-commit. Rodar de novo, sem derrubar, funciona. Duas worktrees sobem ao mesmo tempo.

A subida informa:

- URL da API
- URL do front
- banco e container
- pasta de anexos daquela cópia

`./scripts/down.sh` derruba só o que aquela cópia subiu. `./scripts/gates.sh` roda G1 a G12.

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| admin | `admin@balcao.dev` | `Admin@123` |
| atendente | `agente@balcao.dev` | `Agente@123` |
| cliente | `cliente@balcao.dev` | `Cliente@123` |

## Gates

Um único comando, `./scripts/gates.sh`, roda todas as verificações, não para na primeira falha e imprime uma linha por violação (`G4 api/src/http/app.ts`). Sai diferente de zero se qualquer regra falhar.

| ID | Invariante | Ferramenta |
|---|---|---|
| G1 | Zero erro de tipo em `api/` e em `web/` | TypeScript (`tsc --noEmit`) |
| G2 | Lint sem erro e sem warning; variável/import sem uso e `any` | ESLint |
| G3 | Testes unitários `api/src/**/*.test.ts` passam | Vitest |
| G4 | `api/src/http/` não importa `@prisma/client` nem `api/src/repositories/` | dependency-cruiser |
| G5 | `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/` | ESLint |
| G6 | `api/src/services/` não importa `express`, `multer` nem `api/src/http/`, inclusive `import type` | dependency-cruiser |
| G7 | `openai` só em `api/src/integrations/` | dependency-cruiser |
| G8 | `web/` não importa arquivos de `api/`, inclusive `import type` | dependency-cruiser |
| G9 | Sem import circular em `api/src/` nem em `web/src/` | dependency-cruiser |
| G10 | Sem arquivo, export ou dependência sem uso em `api/` e `web/` | knip |
| G11 | `new PrismaClient` só em `api/src/repositories/prisma.ts` | ESLint |
| G12 | Sem `localhost:4000`, `localhost:5173` ou `/tmp/balcao` em `api/src/` e `web/src/` | ESLint |

**G11.** O worker de triagem e outros pontos da API instanciavam o Prisma por conta própria. A regra concentra `new PrismaClient` em `api/src/repositories/prisma.ts`.

**G12.** Portas e pastas fixas (`localhost:4000`, `localhost:5173`, `/tmp/balcao`) quebravam a segunda worktree. A regra barra essas strings no código de `api/src/` e `web/src/`.

Exemplos de violação (os arquivos ficam em `docs/gates-exemplos/`):

G11 — aplicar, conferir a falha e reverter:

```bash
cp docs/gates-exemplos/G11/prisma-fora-de-repositories.ts api/src/services/prisma-fora-de-repositories.ts
./scripts/gates.sh
rm api/src/services/prisma-fora-de-repositories.ts
```

A lista final deve trazer `G11 api/src/services/prisma-fora-de-repositories.ts`.

G12 — aplicar, conferir a falha e reverter:

```bash
cp docs/gates-exemplos/G12/porta-hardcoded.ts web/src/porta-hardcoded.ts
./scripts/gates.sh
rm web/src/porta-hardcoded.ts
```

A lista final deve trazer `G12 web/src/porta-hardcoded.ts`.

O kit `kit-gates/` testa G1 a G10: `bash kit-gates/verificar.sh . "./scripts/gates.sh"`.

O hook em `.githooks/pre-commit` roda tipos (G1) e lint (G2) antes de cada commit. `./scripts/up.sh` ativa o hook.

## Decisões

**Isolamento das cópias.** Cada worktree ganha um slug a partir do caminho absoluto. Portas livres são escolhidas na primeira subida e gravadas em `.balcao-runtime/`. O Postgres sobe com `docker compose -p balcao-<slug>` e porta própria. Os anexos ficam em `.balcao-runtime/uploads` daquela cópia. O front lê `VITE_API_URL` da API da mesma cópia, e o CORS aponta para o front dela. `./scripts/down.sh` encerra só os processos, as portas e o compose daquela cópia. A seed usa upsert e busca por título, então a segunda subida não duplica contas nem chamados.

**Violações pré-existentes.** As rotas HTTP passaram a chamar serviços; o Prisma ficou nos repositórios. `process.env` e `import.meta.env` foram para `api/src/config/` e `web/src/config/`. Serviços deixaram de importar Express. Tipos compartilhados com o front foram copiados para `web/src/types/`, sem importar `api/`. Arquivo e dependências sem uso saíram. `new PrismaClient` ficou em `api/src/repositories/prisma.ts`. Endereços hardcoded saíram do código. A suíte caixa-preta do repositório base continua sendo o contrato: rotas, corpos, status e códigos de erro da API.

**Documentação para agentes.** O `CLAUDE.md` antigo citava comando e pastas que não existem. Ele agora só aponta para `AGENTS.md`, o índice com no máximo 60 linhas: como subir, derrubar e rodar os gates, as contas da seed, as regras de camada e onde está o detalhe.

## Registro de incidentes

[docs/incidentes.md](docs/incidentes.md)

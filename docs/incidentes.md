# Registro de incidentes

Cada entrada descreve um erro real deste trabalho, a mudança no harness que impede a repetição e o hash do commit dessa mudança.

## Incidente 1 — segunda subida e segunda worktree

**O que aconteceu.** A segunda subida, sem derrubar a primeira, quebrava na seed com `Unique constraint failed`. A segunda worktree colidia nas portas fixas `5432`, `4000` e `5173`, no CORS fixo e em `/tmp/balcao/uploads`.

**Mudança no harness.** `scripts/up.sh` e `scripts/down.sh` isolam cada cópia; `docker-compose.yml` passou a aceitar porta parametrizada; `api/prisma/seed.ts` ficou idempotente.

**Commit.** `272f3af`

## Incidente 2 — dependency-cruiser sem arestas e G8 com falso positivo

**O que aconteceu.** O `dependency-cruiser` com `extraExtensionsToScan: ['.ts']` retornava 0 dependências. A regex `(^|/)api/` da G8 dava falso positivo em `web/src/api/`.

**Mudança no harness.** `.dependency-cruiser.cjs` e `.dependency-cruiser-web.cjs` (G8 com `^api/`), tsconfigs dedicados `tsconfig.depcruise-api.json` e `tsconfig.depcruise-web.json`, e o orquestrador `scripts/gates.sh`.

**Commit.** `4751c34`

## Incidente 3 — knip escondia export usado só pelo teste

**O que aconteceu.** O plugin Vitest do `knip` tratava arquivos `*.test.ts` como consumidores de produção e escondia exports usados só pelo próprio teste. O caso `G10-c-export-sem-uso` falhava.

**Mudança no harness.** `knip.json` desliga o plugin Vitest e mantém os testes fora do grafo de produção.

**Commit.** `4751c34`

## Incidente 4 — CLAUDE.md legado mentia para o agente

**O que aconteceu.** O `CLAUDE.md` legado induzia o agente ao erro: citava comando inexistente (`npm run migrate`), pastas inexistentes (`api/src/controllers/`, `api/tests/`), uso de `any`, `axios` e `kill -9` em conflito de porta.

**Mudança no harness.** O `CLAUDE.md` passou a apontar para o `AGENTS.md` enxuto (no máximo 60 linhas), com comandos e caminhos reais verificados.

**Commit.** `93377a7`

# AGENTS.md

Índice para agentes. O detalhe está em `README.md`, `docs/incidentes.md`, `docs/gates-exemplos/README.md` e `kit-gates/README.md`.

## Ambiente

- Subir: `./scripts/up.sh`. Sobe API, worker e front, migra o banco, carrega a seed e ativa o hook. Informa URL da API, URL do front, banco/container e pasta de anexos.
- Rodar de novo sem derrubar é válido. Duas worktrees sobem juntas, cada uma com portas, banco e anexos próprios.
- Derrubar: `./scripts/down.sh`
- Gates: `./scripts/gates.sh`
- O hook de pre-commit roda tipos e lint; `./scripts/up.sh` o ativa via `core.hooksPath`.
- IA em modo fake por padrão. Não use portas fixas nem `/tmp/balcao`.

## Contas da seed

| Papel | E-mail | Senha |
|---|---|---|
| admin | `admin@balcao.dev` | `Admin@123` |
| atendente | `agente@balcao.dev` | `Agente@123` |
| cliente | `cliente@balcao.dev` | `Cliente@123` |

## Camadas e invariantes

- G1: zero erro de tipo em `api/` e `web/`.
- G2: lint sem erro e sem warning; barra variável/import sem uso e `any`.
- G3: testes unitários `api/src/**/*.test.ts` passam.
- G4: `api/src/http/` não importa `@prisma/client` nem `api/src/repositories/`.
- G5: `process.env` só em `api/src/config/`; `import.meta.env` só em `web/src/config/`.
- G6: `api/src/services/` não importa `express`, `multer` nem `api/src/http/`, inclusive `import type`.
- G7: `openai` só em `api/src/integrations/`.
- G8: `web/` não importa arquivos de `api/`, inclusive `import type`.
- G9: sem import circular em `api/src/` nem em `web/src/`.
- G10: sem arquivo, export ou dependência sem uso em `api/` e `web/`.
- G11: `new PrismaClient` só em `api/src/repositories/prisma.ts`.
- G12: sem `localhost:4000`, `localhost:5173` ou `/tmp/balcao` em `api/src/` e `web/src/`.
- Os gates rodam todas as verificações e listam uma linha por violação (`G4 api/src/http/app.ts`).
- O código não aceita `eslint-disable`, `@ts-ignore`, `@ts-expect-error` nem `@ts-nocheck`.
- Pastas fixas: `api/src/config`, `api/src/domain`, `api/src/http`, `api/src/services`, `api/src/repositories`, `api/src/integrations`, `api/src/main.ts`, `api/src/jobs/triage-worker.ts`, `web/src`, `web/src/main.tsx`.

## Onde está o detalhe

- Humanos e como rodar: `README.md`
- Incidentes do harness: `docs/incidentes.md`
- Exemplos de violação G11 e G12: `docs/gates-exemplos/README.md`
- Kit que testa os gates: `kit-gates/README.md`

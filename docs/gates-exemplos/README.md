# Exemplos de violação das regras próprias

Estes arquivos ficam fora de `api/src/` e `web/src/` para não acender os gates no dia a dia.

## G11 — `new PrismaClient` fora de `api/src/repositories/prisma.ts`

Motivação: o worker de triagem instancia o Prisma por conta própria. A regra impede novas instâncias espalhadas pela API.

```bash
cp docs/gates-exemplos/G11/prisma-fora-de-repositories.ts api/src/services/prisma-fora-de-repositories.ts
./scripts/gates.sh
rm api/src/services/prisma-fora-de-repositories.ts
```

A lista final deve trazer `G11 api/src/services/prisma-fora-de-repositories.ts`.

## G12 — endereço local hardcoded

Motivação: portas e pastas fixas (`localhost:4000`, `localhost:5173`, `/tmp/balcao`) quebram a segunda worktree. A regra barra essas strings em `api/src/` e `web/src/`.

```bash
cp docs/gates-exemplos/G12/porta-hardcoded.ts web/src/porta-hardcoded.ts
./scripts/gates.sh
rm web/src/porta-hardcoded.ts
```

A lista final deve trazer `G12 web/src/porta-hardcoded.ts`.

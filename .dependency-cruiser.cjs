/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'g4-http-nao-importa-prisma',
      comment: 'G4: nada em api/src/http importa @prisma/client',
      severity: 'error',
      from: { path: '^api/src/http/' },
      to: { path: '(^|/)node_modules/@prisma/client|(^|/)@prisma/client' },
    },
    {
      name: 'g4-http-nao-importa-repositorio',
      comment: 'G4: nada em api/src/http importa api/src/repositories',
      severity: 'error',
      from: { path: '^api/src/http/' },
      to: { path: '^api/src/repositories/' },
    },
    {
      name: 'g6-servico-nao-importa-express-multer',
      comment: 'G6: nada em api/src/services importa express ou multer, inclusive import type',
      severity: 'error',
      from: { path: '^api/src/services/' },
      to: {
        path: '(^|/)node_modules/(express|multer|@types/express|@types/multer)(/|$)|(^|/)(express|multer)$',
      },
    },
    {
      name: 'g6-servico-nao-importa-http',
      comment: 'G6: nada em api/src/services importa api/src/http, inclusive import type',
      severity: 'error',
      from: { path: '^api/src/services/' },
      to: { path: '^api/src/http/' },
    },
    {
      name: 'g7-openai-so-em-integrations',
      comment: 'G7: openai só pode ser importado em api/src/integrations',
      severity: 'error',
      from: { path: '^(api|web)/src/', pathNot: '^api/src/integrations/' },
      to: { path: '(^|/)node_modules/openai(/|$)|(^|/)openai$' },
    },
    {
      name: 'g9-sem-ciclo-api',
      comment: 'G9: nenhum import circular em api/src',
      severity: 'error',
      from: { path: '^api/src/' },
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.depcruise-api.json',
    },
    combinedDependencies: true,
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
}

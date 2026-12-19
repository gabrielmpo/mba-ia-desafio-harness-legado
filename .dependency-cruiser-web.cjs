/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'g8-front-nao-importa-api',
      comment: 'G8: nada em web importa arquivos de api, inclusive import type',
      severity: 'error',
      from: { path: '^web/' },
      to: { path: '^api/' },
    },
    {
      name: 'g7-openai-so-em-integrations',
      comment: 'G7: openai só pode ser importado em api/src/integrations',
      severity: 'error',
      from: { path: '^web/' },
      to: { path: '(^|/)node_modules/openai(/|$)|(^|/)openai$' },
    },
    {
      name: 'g9-sem-ciclo-web',
      comment: 'G9: nenhum import circular em web/src',
      severity: 'error',
      from: { path: '^web/src/' },
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.depcruise-web.json',
    },
    combinedDependencies: true,
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
}

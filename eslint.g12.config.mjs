import tseslint from 'typescript-eslint'
import globals from 'globals'

const hardcoded = 'localhost:4000|localhost:5173|\\/tmp\\/balcao'

export default [
  {
    files: ['api/src/**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
      },
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=/${hardcoded}/]`,
          message: 'G12: endereço local hardcoded (localhost:4000, localhost:5173 ou /tmp/balcao).',
        },
        {
          selector: `TemplateElement[value.raw=/${hardcoded}/]`,
          message: 'G12: endereço local hardcoded (localhost:4000, localhost:5173 ou /tmp/balcao).',
        },
      ],
    },
  },
  {
    files: ['web/src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        ecmaVersion: 2022,
        sourceType: 'module',
        ecmaFeatures: { jsx: true },
      },
      globals: {
        ...globals.browser,
      },
    },
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `Literal[value=/${hardcoded}/]`,
          message: 'G12: endereço local hardcoded (localhost:4000, localhost:5173 ou /tmp/balcao).',
        },
        {
          selector: `TemplateElement[value.raw=/${hardcoded}/]`,
          message: 'G12: endereço local hardcoded (localhost:4000, localhost:5173 ou /tmp/balcao).',
        },
      ],
    },
  },
]

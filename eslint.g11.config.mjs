import tseslint from 'typescript-eslint'
import globals from 'globals'

export default [
  {
    files: ['api/src/**/*.ts'],
    ignores: ['api/src/repositories/prisma.ts'],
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
          selector: "NewExpression[callee.name='PrismaClient']",
          message: 'G11: new PrismaClient só é permitido em api/src/repositories/prisma.ts.',
        },
        {
          selector: "NewExpression[callee.property.name='PrismaClient']",
          message: 'G11: new PrismaClient só é permitido em api/src/repositories/prisma.ts.',
        },
      ],
    },
  },
]

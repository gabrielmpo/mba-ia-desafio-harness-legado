import tseslint from 'typescript-eslint'
import globals from 'globals'

export default [
  {
    files: ['api/src/**/*.ts'],
    ignores: ['api/src/config/**'],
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
      'no-restricted-properties': [
        'error',
        {
          object: 'process',
          property: 'env',
          message: 'G5: process.env só pode ser usado em api/src/config/.',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='process'][property.name='env']",
          message: 'G5: process.env só pode ser usado em api/src/config/.',
        },
        {
          selector: "MemberExpression[object.name='process'][computed=true][property.value='env']",
          message: 'G5: process.env só pode ser usado em api/src/config/.',
        },
      ],
    },
  },
  {
    files: ['web/src/**/*.{ts,tsx}'],
    ignores: ['web/src/config/**'],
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
          selector:
            "MemberExpression[object.type='MetaProperty'][object.meta.name='import'][object.property.name='meta'][property.name='env']",
          message: 'G5: import.meta.env só pode ser usado em web/src/config/.',
        },
      ],
    },
  },
]

import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

// Catch per-field sizing even in a dialog or conditional form the sample plan
// doesn't open. The browser check also verifies the resulting CSS cascade.
const control = 'JSXOpeningElement[name.name=/^(button|input|select|textarea|summary|NumericField)$/] > JSXAttribute'
const controlMessage = 'Use the shared control styles in src/styles/controls.css for sizing and corners.'

export default defineConfig([
  // Ignore build output, the committed docs bundle, Claude worktrees/scratch,
  // and the audit-only engine extract (a byte snapshot, not linted source).
  globalIgnores([
    'dist',
    'docs/assets',
    '.claude/**',
    'REFERENCE_ENGINE_CODE.js',
    'audit-*.local/**',
  ]),
  {
    files: ['**/*.{js,jsx}'],
    ignores: ['vite.config.js', 'server/**/*.mjs'],
    extends: [
      js.configs.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      'react-hooks': reactHooks,
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-restricted-syntax': ['error',
        {
          selector: control + String.raw`[name.name="className"] > Literal[value=/(^|\s)(rounded(\s|-|$)|(py?|h|min-h)-[0-9])/]`,
          message: controlMessage,
        },
        {
          selector: control + '[name.name="style"] > JSXExpressionContainer > ObjectExpression > Property[key.name=/^(height|minHeight|padding|paddingBlock|borderRadius)$/] > Literal.value',
          message: controlMessage,
        },
      ],
      'no-unused-vars': [
        'error',
        {
          varsIgnorePattern: '^[A-Z_]',
          argsIgnorePattern: '^_',
          caughtErrors: 'none',
        },
      ],
    },
  },
  {
    files: ['vite.config.js', 'server/**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.node,
      sourceType: 'module',
    },
    rules: {
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          caughtErrors: 'none',
        },
      ],
    },
  },
])

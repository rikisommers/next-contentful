import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import globals from 'globals';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores(['.next/**', '.next-*/**', 'node_modules/**', 'next-env.d.ts', 'coverage/**', 'playwright-report/**', 'storybook-static/**', 'examples/*/dist/**']),
  {
    // Catch undefined identifiers (e.g. a missing import) in JavaScript; TypeScript checks its own files.
    files: ['**/*.{js,jsx,mjs}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { 'no-undef': 'error' },
  },
  {
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      'prefer-const': 'error',
      'no-var': 'error',
      'react/no-unescaped-entities': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // The codebase is JavaScript with JSDoc; requires/any are tolerated until files are migrated.
      // React Compiler-oriented rules: advisory until the affected components are refactored.
      'react-hooks/purity': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'warn',
      'react-hooks/immutability': 'warn',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    // The component library depends only on lit, so it can move to its own package: no app code,
    // no framework, nothing from elements/site. The app hands it what it needs (setSoundPlayer, CSS variables).
    files: ['elements/components/**'],
    // The browser specs and their server config run in Node with Playwright and Vite, not in the library.
    ignores: ['elements/components/test/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '^(?!lit(/|$)|@lit/reactive-element$|\\./)', message: 'elements/components imports only lit (and @lit/reactive-element, its base) and its own files (./).' },
          ],
        },
      ],
    },
  },
  {
    // Command-line scripts print their results.
    files: ['.claude/skills/**/scripts/**', 'contentful/**'],
    rules: { 'no-console': 'off' },
  },
]);

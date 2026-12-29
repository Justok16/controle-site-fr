import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'exemples/', 'web/'] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node, ...globals.browser },
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-var': 'error',
      'prefer-const': 'error',
    },
  },
  {
    // Scripts des pages du site : chargés après controle.js, qui définit ControleSiteFr.
    files: ['site/scripts/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
];

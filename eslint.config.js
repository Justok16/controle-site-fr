import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'exemples/', 'web/controle.js'] },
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
    files: ['web/*.js'],
    ignores: ['web/construire.js', 'web/entree.js', 'web/fs-navigateur.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.browser, ControleSiteFr: 'readonly' } },
  },
];

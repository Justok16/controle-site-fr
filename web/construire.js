// Fabrique web/controle.js : l'outil complet, pour le navigateur.
import { build } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url));
await build({
  entryPoints: [path.join(ici, 'entree.js')],
  outfile: path.join(ici, 'controle.js'),
  bundle: true,
  format: 'iife',
  globalName: 'ControleSiteFr',
  platform: 'browser',
  target: 'es2019',
  minify: true,
  alias: { 'node:fs': path.join(ici, 'fs-navigateur.js'), 'node:path': 'path-browserify', fs: path.join(ici, 'fs-navigateur.js'), path: 'path-browserify' },
  external: ['dictionary-fr', 'nspell'], // orthographe : seulement en ligne de commande
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
});

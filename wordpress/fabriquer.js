// Fabrique l'extension WordPress à partir des mêmes règles et du même rapport que le site : npm run web la pose dans web/wordpress/.
// Pour l'avoir en dossier : node wordpress/fabriquer.js <dossier>
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';
import { compacter } from '../site/compacter.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const ailleurs = (...p) => path.join(ici, '..', ...p);
export const NOM = 'controle-site-fr';
const POLICES = ['bricolage.woff2', 'atkinson-lisse.woff2', 'mono.woff2', 'cursive.woff2'];
const LICENCES_POLICES = ['bricolage-OFL.txt', 'atkinson-OFL.txt', 'cursive-OFL.txt'];

/** Les versions annoncées dans readme.txt : la plus ancienne acceptée, la dernière essayée, et celle de PHP. */
export function versionsDeWordPress() {
  const fiche = fs.readFileSync(path.join(ici, 'readme.txt'), 'utf8');
  const lire = (nom) => new RegExp(`^${nom}: ([\\d.]+)`, 'm').exec(fiche)[1];
  return { depuis: lire('Requires at least'), essaye: lire('Tested up to'), php: lire('Requires PHP') };
}
export const versionDeLExtension = () => /^ \* Version:\s+(\S+)/m.exec(fs.readFileSync(path.join(ici, `${NOM}.php`), 'utf8'))[1];

/** Le contenu d'un bloc { … } qui commence à cette position, accolades comprises. */
function fermer(css, debut) {
  let profondeur = 0;
  for (let i = css.indexOf('{', debut); i < css.length; i++) {
    if (css[i] === '{') profondeur++;
    else if (css[i] === '}' && --profondeur === 0) return i + 1;
  }
  throw new Error('Feuille de style : accolade jamais refermée.');
}
function sansBloc(css, motif) {
  let reste = css;
  for (let m = motif.exec(reste); m; m = motif.exec(reste)) reste = reste.slice(0, m.index) + reste.slice(fermer(reste, m.index));
  return reste;
}

/** La feuille de style du site, pour une bulle (shadow root) posée dans une administration toujours claire : ni <html>, ni <body>, ni mode sombre. */
export function styleDeLExtension(css, ajouts) {
  const texte = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const polices = [...texte.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]).filter((f) => !f.includes('atkinson-europe'));
  const reste = [/@font-face\s*\{/, /@media \(prefers-color-scheme: dark\)\s*\{/, /@view-transition\s*\{/, /@media \(prefers-reduced-motion: no-preference\) \{ html/, /^html\s*\{/m].reduce(sansBloc, texte);
  const bulle = reste.replace(/^:root\b/gm, ':host').replace(/color-scheme: light dark/, 'color-scheme: light').replace(/^( *)body\b/gm, '$1.extension').replace(/\{ body \{/g, '{ .extension {');
  return { polices: polices.join('\n'), bulle: compacter(`${bulle}\n${ajouts}`) };
}

/** Une archive .zip, toujours la même pour les mêmes fichiers. fichiers : [[nom, octets]…]. */
export function archiver(fichiers) {
  const DATE = ((2026 - 1980) << 25) | (1 << 21) | (1 << 16); // le 1er janvier 2026 à minuit, pour tous
  const entier = (valeur, taille) => { const b = Buffer.alloc(taille); b.writeUIntLE(valeur >>> 0, 0, taille); return b; };
  const corps = [];
  const index = [];
  let position = 0;
  for (const [nom, octets] of fichiers) {
    const serre = zlib.deflateRawSync(octets, { level: 9 });
    const commun = Buffer.concat([entier(20, 2), entier(0x0800, 2), entier(8, 2), entier(DATE, 4), entier(zlib.crc32(octets), 4), entier(serre.length, 4), entier(octets.length, 4), entier(Buffer.byteLength(nom), 2), entier(0, 2)]);
    const entete = Buffer.concat([entier(0x04034b50, 4), commun, Buffer.from(nom)]);
    corps.push(entete, serre);
    index.push(Buffer.concat([entier(0x02014b50, 4), entier(20, 2), commun, entier(0, 2), entier(0, 2), entier(0, 2), entier(0, 4), entier(position, 4), Buffer.from(nom)]));
    position += entete.length + serre.length;
  }
  const table = Buffer.concat(index);
  return Buffer.concat([...corps, table, entier(0x06054b50, 4), entier(0, 4), entier(fichiers.length, 2), entier(fichiers.length, 2), entier(table.length, 4), entier(position, 4), entier(0, 2)]);
}

/** Les licences des bibliothèques réunies dans le script : l'annuaire de WordPress les demande toutes, et elles le méritent. */
function licences(entrees) {
  const paquets = [...new Set(entrees.map((e) => /node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(e)?.[1]).filter(Boolean))].sort();
  const fiches = paquets.map((p) => {
    const dossier = ailleurs('node_modules', p);
    const { version, license } = JSON.parse(fs.readFileSync(path.join(dossier, 'package.json'), 'utf8'));
    const fichier = fs.readdirSync(dossier).find((f) => /^licen[cs]e/i.test(f));
    return `${p} ${version} (${license})\n${'-'.repeat(60)}\n${fichier ? fs.readFileSync(path.join(dossier, fichier), 'utf8').trim() : `License: ${license}`}`;
  });
  return [`controle-site-fr (MIT)\n${'-'.repeat(60)}\n${fs.readFileSync(ailleurs('LICENSE'), 'utf8').trim()}`, ...fiches,
    `Fonts, folder "polices" (SIL Open Font License 1.1)\n${'-'.repeat(60)}\nSee the OFL files next to the fonts.`].join('\n\n\n').replace(/\r\n/g, '\n') + '\n';
}

/** Tous les fichiers de l'extension : [[chemin, octets]…], rangés. */
export async function fichiersDeLExtension() {
  const { outputFiles, metafile } = await build({
    entryPoints: [NOM, 'editeur'].map((nom) => ({ in: path.join(ici, 'source', nom === NOM ? 'extension.js' : 'editeur.js'), out: nom })), outdir: ici, bundle: true, write: false, metafile: true, absWorkingDir: ailleurs(), format: 'iife', platform: 'browser', target: 'es2020', charset: 'utf8',
    minify: false, // l'annuaire de WordPress demande un code lisible
    alias: { 'node:fs': ailleurs('site/scripts/fs-navigateur.js'), 'node:path': 'path-browserify', fs: ailleurs('site/scripts/fs-navigateur.js'), path: 'path-browserify' },
    external: ['dictionary-fr', 'nspell'],
    banner: { js: '/* controle-site-fr: built with esbuild from https://github.com/Justok16/controle-site-fr (folders wordpress/source, src, serveur, site/scripts). Licences: licences.txt */' },
    define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  });
  const { polices, bulle } = styleDeLExtension(fs.readFileSync(ailleurs('site/style.css'), 'utf8'), fs.readFileSync(path.join(ici, 'source/extension.css'), 'utf8'));
  const texte = (f) => fs.readFileSync(path.join(ici, f), 'utf8').replace(/\r\n/g, '\n');
  const fichiers = [
    [`${NOM}.php`, texte(`${NOM}.php`)],
    ['readme.txt', texte('readme.txt')],
    ['licences.txt', licences(Object.keys(metafile.inputs))],
    ...outputFiles.map((f) => [path.basename(f.path), Buffer.from(f.contents)]),
    [`${NOM}.css`, bulle],
    ['ecran.css', `${polices}\n${texte('source/ecran.css')}`],
    ['editeur.css', `${polices.split('\n').find((f) => f.includes('cursive.woff2'))}\n${texte('source/editeur.css')}`],
    ...[...POLICES, ...LICENCES_POLICES].map((f) => [`polices/${f}`, fs.readFileSync(ailleurs('site/public/polices', f))]),
  ];
  return fichiers.map(([nom, contenu]) => [nom, Buffer.from(contenu)]).sort(([a], [b]) => (a < b ? -1 : 1));
}

export async function fabriquerExtension(sortie) {
  const fichiers = await fichiersDeLExtension();
  fs.mkdirSync(sortie, { recursive: true });
  const archive = archiver(fichiers.map(([nom, octets]) => [`${NOM}/${nom}`, octets]));
  fs.writeFileSync(path.join(sortie, `${NOM}.zip`), archive);
  return { version: versionDeLExtension(), taille: archive.length, wordpress: versionsDeWordPress() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dossier = path.resolve(process.argv[2] || 'controle-site-fr');
  for (const [nom, octets] of await fichiersDeLExtension()) {
    fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
    fs.writeFileSync(path.join(dossier, nom), octets);
  }
  console.log(`Extension WordPress ${versionDeLExtension()} écrite dans ${dossier}`);
}

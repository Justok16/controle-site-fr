// Fabrique le site public dans web/ : npm run web
// Une seule source pour l'en-tête, le menu, le pied de page, le nombre de règles, la version, le plan du site et llms.txt.
import { build } from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CATALOGUE } from '../src/catalogue.js';
import { EXPLICATIONS } from './explications.js';
import { EN_LIGNE, EXPLICATIONS_EN_LIGNE } from './regles-en-ligne.js';
import { corrigerHtml } from '../src/corriger.js';
import { gabarit, avecSommaire, sommaire, enClair, nombre, motifExact, SITE } from './gabarit.js';
import { SERVICE, adressePublique } from '../src/adresse.js';
import { compacter } from './compacter.js';
import { fabriquerExtension } from '../wordpress/fabriquer.js';
import { RECETTE, recette } from '../wordpress/demo.js';
import { fichierEntetes, fichierRenvois } from './entetes.js';
import { csv } from './dynamiques/etude.js';
import { DONNEES, donneesRetractation } from './dynamiques/withdrawal-button.js';
import { llms, llmsComplet } from './llms.js';
import { FIL, fil } from './nouveautes.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const chemin = (...p) => path.join(ici, ...p);
const lister = (dossier, base = '') => fs.readdirSync(path.join(dossier, base), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lister(dossier, path.posix.join(base, e.name)) : [path.posix.join(base, e.name)]));

export function infosDuProjet() {
  const etude = JSON.parse(fs.readFileSync(chemin('etude.json'), 'utf8'));
  const { version } = JSON.parse(fs.readFileSync(chemin('../package.json'), 'utf8'));
  const regles = { ...CATALOGUE, ...EN_LIGNE };
  // Oubli courant quand on ajoute une règle : le dire ici, en clair, plutôt que de laisser une page échouer plus loin.
  const muettes = [...Object.keys(CATALOGUE).filter((id) => !EXPLICATIONS[id]), ...Object.keys(EN_LIGNE).filter((id) => !EXPLICATIONS_EN_LIGNE[id])];
  if (muettes.length) throw new Error(`Règle sans explication : ${muettes.join(', ')}. L'ajouter dans site/explications.js : pourquoi elle compte, comment corriger, et un exemple avant/après s'il aide.`);
  const compteFamille = (f) => Object.keys(regles).filter((id) => id.startsWith(`${f}/`)).length;
  const part = (n, total) => Math.round((100 * n) / total);
  const { mentions, telephone, images, analyses, ecartes, alertes, sitesParRegle } = etude;
  // Comptés dans le projet lui-même : un outil ajouté au serveur MCP, un test écrit, et toutes les pages suivent.
  const outilsMcp = [...fs.readFileSync(chemin('../serveur/mcp.js'), 'utf8').matchAll(/registerTool\('(\w+)'/g)].map((m) => m[1]);
  const tests = fs.readdirSync(chemin('../test')).filter((f) => f.endsWith('.test.js')).reduce((n, f) => n + fs.readFileSync(chemin('../test', f), 'utf8').split(/^test\(/m).length - 1, 0);
  const enLettres = { 7: ['sept', 'seven'], 8: ['huit', 'eight'], 9: ['neuf', 'nine'], 10: ['dix', 'ten'] }[outilsMcp.length] || [outilsMcp.length, outilsMcp.length];
  const chiffres = {
    analyses: nombre(analyses), partAlerte: part(analyses - alertes.sansAlerte, analyses), partSansMentions: part(mentions.sansTrace, analyses), partIncompletes: part(mentions.incompletes, mentions.pagesLues), partArticle6: part(mentions.citentArticle6, mentions.citentLaLoi), partSansDirecteur: part(mentions.sansDirecteur, mentions.pagesLues), partSansNumero: part(mentions.sansNumero, mentions.pagesLues), partTelephone: part(telephone.nonCliquable, telephone.avecNumero), partSansAlt: part(images.sitesConcernes, analyses), partAltVide: part(sitesParRegle['images/alt-vide-dans-lien'], analyses), partTraceurs: part(sitesParRegle['vie-privee/traceur-sans-consentement'], analyses), partEspace: part(sitesParRegle['typo/espace-insecable'], analyses), partPonctuation: part(sitesParRegle['typo/espace-avant-ponctuation'], analyses), formulairesSansLien: sitesParRegle['formulaires/donnees-personnelles'], nbCasino: ecartes.casino, brouillons: sitesParRegle['brouillon/texte-oublie'],
  };
  return { ...chiffres, site: SITE, service: SERVICE, outilsMcp, nbOutilsMcp: enLettres[0], nbToolsMcp: enLettres[1], nbTests: Math.floor(tests / 10) * 10, etude, version, regles, explications: { ...EXPLICATIONS, ...EXPLICATIONS_EN_LIGNE }, nbRegles: Object.keys(CATALOGUE).length, nbEnLigne: Object.keys(EN_LIGNE).length, nbControles: Object.keys(regles).length, compteFamille };
}

/** Page écrite en HTML : un bloc <!--meta {…} --> puis le contenu. Les {{valeurs}} viennent du projet. */
function pageStatique(fichier, communes) {
  // Les milliers s'écrivent « 1 076 » en français et « 1,076 » en anglais.
  const infos = fichier.startsWith('en/') ? { ...communes, analyses: nombre(communes.etude.analyses, 'en') } : communes;
  const brut = fs.readFileSync(chemin('pages', fichier), 'utf8').replace(/\r\n/g, '\n');
  const [, meta, contenu] = /^<!--meta\n([\s\S]*?)\n-->\n([\s\S]*)$/.exec(brut);
  const m = JSON.parse(remplacer(meta, infos));
  const langue = fichier.startsWith('en/') ? 'en' : 'fr';
  let corps = remplacer(contenu, infos);
  if (m.gabarit !== 'libre') {
    const { html, titres } = avecSommaire(corps);
    const dates = m.sansIndex ? '' : `<p class="dates">${langue === 'fr' ? `Mis à jour le ${enClair(m.modifie)}, par` : `Updated ${enClair(m.modifie, 'en')} by`} <a href="https://dig16.fr/">DIG16</a>.</p>`;
    corps = `<div class="cadre feuille article">
${sommaire(titres, langue)}
<article class="article-corps">
${dates}
${html}
${m.sansIndex || langue !== 'fr' ? '' : appel(fichier)}
</article>
</div>`;
  }
  return { chemin: fichier, langue, ...m, corps };
}

const remplacer = (texte, infos) => texte.replace(/\{\{(\w+)\}\}/g, (tout, cle) => (cle in infos ? infos[cle] : tout));

const appel = (fichier) => `<aside class="appel" aria-label="Relire votre site"><h2>Et sur votre site ?</h2><p>Donnez son adresse : l’outil relit toutes ses pages en une minute, liens et mentions légales compris.</p><form action="${'../'.repeat(fichier.split('/').length - 1) || './'}" method="get"><label for="appel-url">Adresse du site à relire</label><div class="rang"><input type="text" id="appel-url" name="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr"><button type="submit">Relire le site</button></div></form></aside>`;

/** Styles « style="…" » interdits par la politique de sécurité : les largeurs deviennent des classes. */
function sansStyleEnLigne(html, classes) {
  return html
    .replace(/<i data-l="(\d+)"><\/i>/g, (_, l) => {
      classes.add(Number(l));
      return `<i class="l${l}"></i>`;
    });
}

/** Les adresses publiques n'ont pas de « .html » : une page écrite « guides.html » dans les sources est servie à « /guides ». */
const PAGE_CITEE = new RegExp(`(${motifExact(SITE)})([\\w/-]+\\.html)`, 'g');
export const adressesPropres = (texte) => texte
  .replace(PAGE_CITEE, (_, site, page) => adressePublique(page))
  .replace(/(<a\s[^>]*?href=")(?![a-z]+:|\/\/)([^"#?]*?)([\w-]+)\.html(?=["#?])/g, (_, debut, dossier, page) => debut + (page === 'index' ? dossier || './' : dossier + page));

/** « e-mail », « doit-il », « article 1-1 » et « 39 % » ne se coupent pas en fin de ligne (« doit- / il »). Le code et les listes à choix restent tels quels. */
export const motsEntiers = (html) => html.replace(/<(script|title|pre|option|textarea)\b[\s\S]*?<\/\1>|<[^>]+>|(?<=\d) %|(?<=\b(?:articles?|artículos?) [LR]?\.? ?)\d+(?:-\d+)+|\be-mails?\b|(?<![\p{L}-])\p{L}+(?:-t)?-(?:ils?|elles?|on|vous|nous|je|tu)(?![\p{L}-])/giu, (m) => (m[0] === '<' ? m : m === ' %' ? '\u00a0%' : `<span class="uni">${m}</span>`));

export async function construire(sortie = chemin('../web')) {
  fs.rmSync(sortie, { recursive: true, force: true });
  fs.cpSync(chemin('public'), sortie, { recursive: true });
  // Les captures du README servent aussi à qui présente l'outil : une seule source.
  for (const [nom, capture] of [['accueil', 'version-en-ligne'], ['rapport', 'rapport-en-ligne'], ['commande', 'demo']]) fs.copyFileSync(chemin('../docs', `${capture}.png`), path.join(sortie, 'medias', `${nom}.png`));
  fs.writeFileSync(path.join(sortie, 'robots.txt'), remplacer(fs.readFileSync(chemin('public/robots.txt'), 'utf8'), { site: SITE }));
  fs.writeFileSync(path.join(sortie, '_headers'), fichierEntetes());
  fs.writeFileSync(path.join(sortie, '_redirects'), fichierRenvois());
  const infos = infosDuProjet();

  // L'extension WordPress, et le site d'essai qui l'ouvre dans un vrai WordPress.
  const extension = await fabriquerExtension(path.join(sortie, 'wordpress'));
  infos.extension = { ...extension, ko: Math.round(extension.taille / 1000) };
  fs.writeFileSync(path.join(sortie, 'wordpress', RECETTE), JSON.stringify(recette()));

  // Scripts : l'outil complet pour le navigateur, puis les petits scripts de page.
  await build({
    entryPoints: [chemin('scripts/entree.js')], outfile: path.join(sortie, 'controle.js'), bundle: true, format: 'iife', globalName: 'ControleSiteFr', platform: 'browser', target: 'es2019', minify: true,
    alias: { 'node:fs': chemin('scripts/fs-navigateur.js'), 'node:path': 'path-browserify', fs: chemin('scripts/fs-navigateur.js'), path: 'path-browserify' },
    external: ['dictionary-fr', 'nspell'], // orthographe : seulement en ligne de commande
    define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  });
  const petits = fs.readdirSync(chemin('scripts')).filter((f) => f.endsWith('.js') && !['entree.js', 'fs-navigateur.js'].includes(f));
  await build({ entryPoints: petits.map((f) => chemin('scripts', f)), outdir: sortie, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', minify: true, logLevel: 'warning' });

  // Pages.
  const pages = lister(chemin('pages')).filter((f) => f.endsWith('.html')).map((f) => pageStatique(f, infos));
  for (const f of lister(chemin('dynamiques')).filter((x) => x.endsWith('.js') && x !== 'epreuve.js')) {
    const { default: fabrique } = await import(pathToFileURL(chemin('dynamiques', f)).href);
    const page = fabrique(infos);
    pages.push({ ...page, corps: remplacer(page.corps, infos) });
  }
  pages.sort((a, b) => a.chemin.localeCompare(b.chemin));

  const classes = new Set();
  const corps = new Map(pages.map((p) => [p.chemin, { ...p, corps: sansStyleEnLigne(p.corps, classes), bandeau: p.bandeau && sansStyleEnLigne(p.bandeau, classes) }]));
  const css = compacter(`${fs.readFileSync(chemin('style.css'), 'utf8')}\n${[...classes].sort((a, b) => a - b).map((l) => `.barres .l${l}{width:${l}%}`).join('\n')}`);
  fs.writeFileSync(path.join(sortie, 'style.css'), css);
  const empreinte = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(sortie, f))).digest('hex').slice(0, 10);
  infos.empreintes = Object.fromEntries(['style.css', 'controle.js', ...petits].map((f) => [f, empreinte(f)]));

  for (const page of corps.values()) {
    const cible = path.join(sortie, page.chemin);
    fs.mkdirSync(path.dirname(cible), { recursive: true });
    const html = motsEntiers(adressesPropres(gabarit(page, infos)));
    fs.writeFileSync(cible, page.langue === 'fr' ? corrigerHtml(html).html.replace(/(<template\b[^>]*>)([\s\S]*?)(?=<\/template>)/g, (_, balise, dedans) => balise + corrigerHtml(dedans).html) : html);
  }

  // Plan du site, llms.txt, chiffres de l'étude : fabriqués, donc jamais en retard.
  const publiques = pages.filter((p) => !p.sansIndex);
  const url = (p) => adressePublique(p.chemin);
  fs.writeFileSync(path.join(sortie, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${publiques.map((p) => `<url><loc>${url(p)}</loc><lastmod>${p.modifie}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(sortie, FIL), fil(SITE, adressePublique));
  fs.writeFileSync(path.join(sortie, 'etude-sites-artisans.csv'), `\ufeff${csv(infos.etude)}`); // BOM : Excel lit alors les accents
  fs.writeFileSync(path.join(sortie, 'en', DONNEES), `${JSON.stringify(donneesRetractation(), null, 2)}\n`);
  fs.writeFileSync(path.join(sortie, 'llms.txt'), adressesPropres(llms(publiques, infos)));
  fs.writeFileSync(path.join(sortie, 'llms-full.txt'), adressesPropres(llmsComplet(publiques, infos)));
  return { pages: publiques.map((p) => ({ chemin: p.chemin, url: url(p), titre: p.titre, h1: p.h1Partage || p.h1, publie: p.publie })), sortie, infos };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { pages, sortie } = await construire();
  console.log(`${pages.length} pages écrites dans ${path.relative(process.cwd(), sortie) || '.'}/`);
}

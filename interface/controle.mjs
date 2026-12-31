// Relit web/ comme un visiteur : npm run web && npm test --prefix interface
// Chaque page est ouverte sur ordinateur et sur téléphone, en clair et en sombre, avec et sans animations.
// Un défaut d'accessibilité (axe-core), un débordement, une erreur de script ou une faute de HTML (Nu Html Checker du W3C) arrête la publication.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENTETES } from '../site/entetes.js';

const requerir = createRequire(import.meta.url);
const { chromium } = requerir('playwright');
const AXE = requerir('axe-core').source;
const VNU = requerir('vnu-jar');
const racine = fileURLToPath(new URL('../', import.meta.url));
const web = path.join(racine, 'web');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', json: 'application/json' };
const ECRANS = [
  { nom: 'ordinateur, clair', viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
  { nom: 'ordinateur, sombre', viewport: { width: 1280, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce' },
  { nom: 'téléphone, clair', viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  { nom: 'petit téléphone, sombre', viewport: { width: 320, height: 640 }, colorScheme: 'dark', reducedMotion: 'reduce', hasTouch: true },
];

// Les mêmes en-têtes de sécurité qu'en ligne : un script que la politique bloquerait est vu ici.
const serveur = http.createServer((q, r) => {
  let fichier = path.join(web, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (fichier.endsWith(path.sep)) fichier += 'index.html';
  if (!path.extname(fichier)) fichier += '.html'; // « /guides » est servi par guides.html, comme en ligne
  for (const [nom, valeur] of Object.entries(ENTETES)) r.setHeader(nom, valeur);
  if (!fichier.startsWith(web) || !fs.existsSync(fichier)) { r.statusCode = 404; r.end(); return; }
  r.setHeader('content-type', TYPES[fichier.split('.').pop()] || 'application/octet-stream');
  r.end(fs.readFileSync(fichier));
});
await new Promise((pret) => serveur.listen(0, '127.0.0.1', pret));
const base = `http://localhost:${serveur.address().port}/`;

const defauts = [];
const pages = fs.readdirSync(web, { recursive: true }).map((f) => String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.html') && !/^google\w+\.html$/.test(f));

/** Le test d'accessibilité, avec un petit site d'essai à la place du moteur : une page fautive, une page propre, puis les liens, qu'il n'attend pas. */
async function essayerAccessibilite(onglet, verifier) {
  const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Essai</title></head><body><h1>Essai</h1>${corps}</body></html>`;
  const evenements = [
    { type: 'depart', url: 'https://essai.test/', limite: 25 },
    { type: 'page', url: 'https://essai.test/', html: page('<a href="/contact"><img src="logo.png" alt=""></a><h4>Suite</h4><p>Texte , mal ponctué.</p>'), connues: 2 },
    { type: 'page', url: 'https://essai.test/contact', html: page('<p>Bonjour.</p>').replace('Essai<', 'Contact<'), connues: 2 },
    { type: 'liens', verifies: 0, total: 40 },
  ];
  await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
  await onglet.fill('#url', 'essai.test');
  await onglet.click('#lancer');
  await onglet.waitForSelector('#resultat .recommencer');
  await verifier('rapport d’accessibilité');
  const vu = await onglet.evaluate(() => ({ titre: document.querySelector('#resultat h2').textContent, constats: document.querySelectorAll('#resultat .constat').length, main: document.querySelectorAll('#resultat .a-la-main li').length, criteres: (document.querySelector('#resultat').textContent.match(/RGAA, critère/g) || []).length, article: Boolean(document.querySelector('.article').offsetParent) }));
  if (!/obstacle/.test(vu.titre) || vu.constats !== 2 || vu.criteres !== 2 || vu.main !== 8 || vu.article) defauts.push(`rapport d’accessibilité : inattendu, ${JSON.stringify(vu)}`);
  await onglet.unroute('**/api/site?*');
}

async function relire(navigateur, ecran) {
  const contexte = await navigateur.newContext({ ...ecran, bypassCSP: false });
  const onglet = await contexte.newPage();
  let ou = '';
  onglet.on('pageerror', (e) => defauts.push(`${ou} : erreur de script, ${e.message}`));
  onglet.on('console', (m) => { if (m.type() === 'error') defauts.push(`${ou} : console, ${m.text().slice(0, 200)}`); });
  const verifier = async (quoi) => {
    ou = `${quoi} (${ecran.nom})`;
    // Une couleur mesurée au milieu d'un fondu est fausse : on attend la fin des animations.
    await onglet.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } } });
    const { violations, largeur } = await onglet.evaluate(async (axe) => {
      if (!window.axe) (0, eval)(axe);
      const r = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
      return { largeur: document.documentElement.scrollWidth - document.documentElement.clientWidth, violations: r.violations.map((v) => `${v.id} : ${v.nodes.length} fois, ${v.nodes[0].target.join(' ')}`) };
    }, AXE);
    for (const v of violations) defauts.push(`${ou} : accessibilité, ${v}`);
    if (largeur > 0) defauts.push(`${ou} : déborde de ${largeur} pixels`);
  };
  for (const page of pages) {
    ou = `${page} (${ecran.nom})`;
    await onglet.goto(base + page.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''), { waitUntil: 'load' });
    await verifier(page);
    if (page === 'tester-accessibilite-site.html') await essayerAccessibilite(onglet, verifier);
    if (page !== 'index.html') continue;
    // Le rapport d'exemple : la partie la plus riche du site, fabriquée par le vrai outil.
    await onglet.click('#exemple');
    await onglet.waitForSelector('#resultat .constats');
    await verifier('rapport d’exemple');
    // Un rapport occupe la page : l'accueil replié, la première correction à moins de deux écrans, l'alerte la plus urgente en tête.
    const vu = await onglet.evaluate(() => ({
      accueil: [...document.querySelectorAll('.partie')].filter((p) => p.offsetParent).length,
      ecrans: (document.querySelector('.constat').getBoundingClientRect().top + scrollY) / innerHeight,
      premiere: document.querySelector('.constat h3').textContent,
    }));
    if (vu.accueil) defauts.push(`${ou} : l’accueil n’est pas replié sous le rapport`);
    if (vu.ecrans > 2.2) defauts.push(`${ou} : la première correction est à ${vu.ecrans.toFixed(1)} écrans`);
    if (!vu.premiere.startsWith('robots.txt')) defauts.push(`${ou} : l’alerte la plus urgente n’est pas en tête (${vu.premiere})`);
    await onglet.click('.recommencer button');
    if (await onglet.evaluate(() => document.activeElement?.id) !== 'url') defauts.push(`${ou} : « Relire un autre site » ne ramène pas à l’adresse`);
    const plier = onglet.locator('.voir-planche');
    if (await plier.isVisible()) { await plier.click(); if (await onglet.locator('.planche li:visible').count() !== await onglet.locator('.planche li').count()) defauts.push(`${ou} : « Voir les pages » n’en montre pas toutes`); }
  }
  await contexte.close();
}

/** Le validateur du W3C, sur cet ordinateur : le service en ligne est arrêté depuis le 20 décembre 2026. */
const valider = () => new Promise((fini) => {
  execFile('java', ['-jar', VNU.vnuJar || VNU, '--format', 'json', '--errors-only', '--skip-non-html', '--stdout', web], { maxBuffer: 1e8 }, (erreur, sortie) => {
    if (erreur && !sortie) { defauts.push(`validateur HTML : ${erreur.message}`); fini(); return; }
    for (const m of JSON.parse(sortie).messages) if (!/google\w+\.html$/.test(m.url)) defauts.push(`${m.url.replace(/^.*\/web\//, '')}:${m.lastLine} : HTML, ${m.message}`);
    fini();
  });
});

const navigateur = await chromium.launch();
await Promise.all([valider(), ...ECRANS.map((e) => relire(navigateur, e))]);
await navigateur.close();
serveur.close();
for (const d of defauts) console.log(`✗ ${d}`);
console.log(`${pages.length} pages sur ${ECRANS.length} écrans : ${defauts.length} défaut(s).`);
process.exitCode = defauts.length ? 1 : 0;

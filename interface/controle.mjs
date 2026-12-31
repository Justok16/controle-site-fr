// Relit web/ comme un visiteur : npm run web && npm test --prefix interface
// Chaque page est ouverte sur ordinateur et sur téléphone, en clair et en sombre, avec et sans animations.
// Un défaut d'accessibilité (axe-core), un débordement, une erreur de script ou une faute de HTML (Nu Html Checker du W3C) arrête la publication.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { entetesDe } from '../site/entetes.js';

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
  const chemin = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let fichier = path.join(web, chemin);
  if (fichier.endsWith(path.sep)) fichier += 'index.html';
  if (!path.extname(fichier)) fichier += '.html'; // « /guides » est servi par guides.html, comme en ligne
  for (const [nom, valeur] of Object.entries(entetesDe(chemin))) r.setHeader(nom, valeur);
  if (!fichier.startsWith(web) || !fs.existsSync(fichier)) { r.statusCode = 404; r.end(); return; }
  r.setHeader('content-type', TYPES[fichier.split('.').pop()] || 'application/octet-stream');
  r.end(fs.readFileSync(fichier));
});
await new Promise((pret) => serveur.listen(0, '127.0.0.1', pret));
const base = `http://localhost:${serveur.address().port}/`;

const defauts = [];
const pages = fs.readdirSync(web, { recursive: true }).map((f) => String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.html') && !/^(google\w+|feuille)\.html$/.test(f));

/** Le test d'accessibilité, avec un petit site d'essai à la place du moteur : une page fautive, une page propre, puis les liens, qu'il n'attend pas. */
async function essayerAccessibilite(onglet, verifier) {
  const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Essai</title></head><body><h1>Essai</h1>${corps}</body></html>`;
  const evenements = [
    { type: 'depart', url: 'https://essai.test/', limite: 25 },
    { type: 'page', url: 'https://essai.test/', html: page('<a href="/contact"><img src="logo.png" alt=""></a><h4>Suite</h4><p>Texte , mal ponctué.</p><p>Une page courte, mais assez longue pour être montrée dans le rapport.</p>'), connues: 2 },
    { type: 'page', url: 'https://essai.test/contact', html: page('<p>Bonjour.</p>').replace('Essai<', 'Contact<'), connues: 2 },
    { type: 'liens', verifies: 0, total: 40 },
  ];
  await onglet.route('https://essai.test/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"/>' }));
  await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
  await onglet.fill('#url', 'essai.test');
  await onglet.click('#lancer');
  await onglet.waitForSelector('#resultat .recommencer');
  await onglet.locator('.copie').scrollIntoViewIfNeeded();
  await onglet.waitForSelector('.copie.prete', { timeout: 15000 });
  await verifier('rapport d’accessibilité');
  const vu = await onglet.evaluate(() => ({ titre: document.querySelector('#resultat h2').textContent, constats: document.querySelectorAll('#resultat .constat').length, main: document.querySelectorAll('#resultat .a-la-main li').length, criteres: (document.querySelector('#resultat').textContent.match(/RGAA, critère/g) || []).length, article: Boolean(document.querySelector('.article').offsetParent) }));
  if (!/obstacle/.test(vu.titre) || vu.constats !== 2 || vu.criteres !== 2 || vu.main !== 8 || vu.article) defauts.push(`rapport d’accessibilité : inattendu, ${JSON.stringify(vu)}`);
  await onglet.unroute('**/api/site?*');
}

/** Les contrôles, repliés sur une ligne : un lien vers l'un d'eux l'ouvre, une recherche aussi, et tout reste lisible déplié. */
async function essayerRegles(onglet, verifier, ou) {
  await onglet.evaluate(() => { location.hash = 'imagesfichier-absent'; });
  await onglet.waitForFunction(() => document.querySelector('#imagesfichier-absent .pli').open, null, { timeout: 5000 }).catch(() => defauts.push(`${ou} : le lien vers une règle ne l’ouvre pas`));
  await onglet.fill('#filtre', ou.startsWith('en/') ? 'security headers' : 'hsts');
  const vues = await onglet.evaluate(() => [...document.querySelectorAll('.regle:not([hidden])')].map((r) => r.querySelector('.pli').open));
  if (!vues.length || vues.length > 3 || vues.includes(false)) defauts.push(`${ou} : la recherche n’ouvre pas sa réponse (${vues.length} règles)`);
  await onglet.fill('#filtre', '');
  await onglet.evaluate(() => { for (const d of document.querySelectorAll('.pli')) d.open = true; });
  await verifier('règles dépliées');
}

/** La page corrigée du rapport d'exemple : elle s'affiche, on passe d'une faute à l'autre, chacune mène à sa correction. */
async function essayerCopie(onglet, verifier, ou) {
  const copie = onglet.locator('.copie');
  await copie.scrollIntoViewIfNeeded();
  await onglet.waitForSelector('.copie.prete', { timeout: 15000 });
  await verifier('page corrigée');
  const etat = () => onglet.evaluate(() => ({
    ici: document.querySelector('.copie-ici').textContent,
    note: document.querySelector('.copie-notes .actif .main').textContent,
    notes: document.querySelectorAll('.copie-notes li').length,
    traits: document.querySelector('.copie iframe').contentDocument.documentElement.lastElementChild.shadowRoot.querySelectorAll('.pastille').length,
    scripts: document.querySelector('.copie iframe').contentDocument.scripts.length,
  }));
  const debut = await etat();
  if (debut.notes < 6 || debut.traits !== debut.notes || debut.scripts || !debut.ici.startsWith('1 sur')) defauts.push(`${ou} : page corrigée inattendue, ${JSON.stringify(debut)}`);
  await onglet.click('.copie-pas button:last-child');
  const suite = await etat();
  if (!suite.ici.startsWith('2 sur') || suite.note === debut.note) defauts.push(`${ou} : « Suivante » ne montre pas la faute d’après, ${JSON.stringify(suite)}`);
  await onglet.locator('.copie-notes .actif .lien').click();
  const mene = await onglet.evaluate(() => document.activeElement?.closest('.constat')?.id);
  if (mene !== 'constat-imagesfichier-absent') defauts.push(`${ou} : « Comment corriger » mène à ${mene}`);
  const taille = onglet.locator('.copie-tailles button').last();
  if (await taille.isVisible()) {
    await taille.click();
    const large = await onglet.evaluate(() => document.querySelector('.copie iframe').contentWindow.innerWidth);
    if (large !== 390) defauts.push(`${ou} : la taille « Téléphone » mesure ${large} pixels`);
    await onglet.locator('.copie-tailles button').first().click();
  }
  // Une autre page, choisie sur la planche, prend la place de l'accueil.
  await onglet.locator('.planche .feuillet').nth(1).click();
  await onglet.waitForFunction(() => document.querySelector('.copie').hidden || (document.querySelector('.copie.prete') && !/accueil/.test(document.querySelector('.copie h3').textContent)), null, { timeout: 15000 });
  if (await copie.isHidden()) defauts.push(`${ou} : la deuxième page ne s’affiche pas`);
  await onglet.locator('.choix-en-cours button').click();
}

async function relire(navigateur, ecran) {
  const contexte = await navigateur.newContext({ ...ecran, bypassCSP: false });
  const onglet = await contexte.newPage();
  let ou = '';
  onglet.on('pageerror', (e) => defauts.push(`${ou} : erreur de script, ${e.message}`));
  onglet.on('console', (m) => { if (m.type() === 'error') defauts.push(`${ou} : console, ${m.text().slice(0, 200)}`); });
  const verifier = async (quoi) => {
    ou = `${quoi} (${ecran.nom})`;
    await onglet.mouse.move(0, 0);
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
    if (/(regles|rules)\.html$/.test(page)) await essayerRegles(onglet, verifier, ou);
    if (page === 'tester-accessibilite-site.html') await essayerAccessibilite(onglet, verifier);
    if (page !== 'index.html') continue;
    // Le rapport d'exemple : la partie la plus riche du site, fabriquée par le vrai outil.
    await onglet.click('#exemple');
    await onglet.waitForSelector('#resultat .constats');
    await verifier('rapport d’exemple');
    await essayerCopie(onglet, verifier, `page corrigée (${ecran.nom})`);
    // Un rapport occupe la page : l'accueil replié, la page corrigée dès le premier écran, ou presque, l'alerte la plus urgente en tête.
    const vu = await onglet.evaluate(() => ({
      accueil: [...document.querySelectorAll('.partie')].filter((p) => p.offsetParent).length,
      copie: (document.querySelector('.copie').getBoundingClientRect().top + scrollY) / innerHeight,
      ecrans: (document.querySelector('.constat').getBoundingClientRect().top + scrollY) / innerHeight,
      premiere: document.querySelector('.constat h3').textContent,
    }));
    if (vu.accueil) defauts.push(`${ou} : l’accueil n’est pas replié sous le rapport`);
    if (vu.copie > 1.75) defauts.push(`${ou} : la page corrigée commence à ${vu.copie.toFixed(1)} écrans`);
    if (vu.ecrans > 3.5) defauts.push(`${ou} : la première correction est à ${vu.ecrans.toFixed(1)} écrans`);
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

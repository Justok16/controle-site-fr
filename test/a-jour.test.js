// Ce que les textes affirment sur l'outil doit rester vrai : nombre de règles, de tests, d'outils pour assistants IA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SITE, SERVICE, adressePublique } from '../src/adresse.js';
import { CATALOGUE } from '../src/index.js';
import { EN_LIGNE } from '../site/regles-en-ligne.js';
import { infosDuProjet } from '../site/construire.js';
import { motifExact } from '../site/gabarit.js';
import { nombresAJour } from '../scripts/doc-regles.js';

const lire = (chemin) => fs.readFileSync(new URL(`../${chemin}`, import.meta.url), 'utf8');

test('à jour : le nombre de règles et de tests annoncé dans les README est le vrai', () => {
  const infos = infosDuProjet();
  const total = Object.keys(CATALOGUE).length;
  assert.equal(infos.nbControles, total + Object.keys(EN_LIGNE).length);
  for (const fichier of ['README.md', 'README.en.md', 'docs/regles.md']) {
    const texte = lire(fichier);
    for (const [phrase, nombre] of texte.matchAll(/\b(\d+) (?:règles|rules)\b/g)) assert.equal(Number(nombre), total, `${fichier} : « ${phrase} », il y en a ${total}`);
    for (const [phrase, nombre] of texte.matchAll(/(?:Plus de|More than) (\d+) (?:automated )?tests/g)) assert.equal(Number(nombre), infos.nbTests, `${fichier} : « ${phrase} », écrire ${infos.nbTests}`);
  }
});

test('à jour : « npm run docs » remet au vrai les nombres des README, et ne touche à rien d’autre', () => {
  const vieux = 'Liste les 9 règles. All 9 rules. Plus de 10 tests automatiques, More than 10 automated tests, 1 076 sites, 24 languages.';
  assert.equal(nombresAJour(vieux, { nbRegles: 72, nbTests: 210 }), 'Liste les 72 règles. All 72 rules. Plus de 210 tests automatiques, More than 210 automated tests, 1 076 sites, 24 languages.');
  for (const fichier of ['README.md', 'README.en.md']) assert.equal(nombresAJour(lire(fichier), infosDuProjet()), lire(fichier), 'lancer : npm run docs');
});

test('à jour : chaque outil du serveur MCP est cité dans les README et dans la page des assistants', () => {
  const { outilsMcp } = infosDuProjet();
  assert.ok(outilsMcp.length >= 7);
  for (const fichier of ['README.md', 'README.en.md', 'site/pages/assistants-ia.html']) {
    const texte = lire(fichier);
    for (const outil of outilsMcp) assert.ok(texte.includes(outil), `${fichier} ne cite pas ${outil}`);
  }
});

test('à jour : la version est la même dans package.json, server.json et le journal', () => {
  const { version } = JSON.parse(lire('package.json'));
  assert.equal(JSON.parse(lire('server.json')).version, version);
  assert.match(lire('CHANGELOG.md'), new RegExp(`^## ${motifExact(version)} `, 'm'));
});

test('à jour : la version de Node.js demandée est la même partout, et acceptée par chaque composant', () => {
  const { engines } = JSON.parse(lire('package.json'));
  const mini = Number(/^>=(\d+)$/.exec(engines.node)[1]);
  assert.match(lire('README.md'), new RegExp(`${mini} ou plus récent`));
  assert.match(lire('README.en.md'), new RegExp(`${mini} or later`));
  assert.match(lire('site/pages/en/index.html'), new RegExp(`Node.js ${mini} or later`));
  assert.match(lire('.github/workflows/ci.yml'), new RegExp(`node: \\[${mini},`));
  // Yarn refuse d'installer un outil dont un composant demande une version plus récente que la nôtre.
  for (const [nom, paquet] of Object.entries(JSON.parse(lire('package-lock.json')).packages)) {
    if (!nom || paquet.dev || paquet.optional || !paquet.engines?.node) continue;
    assert.ok(Number(/(\d+)/.exec(paquet.engines.node)[1]) <= mini, `${nom} ${paquet.version} demande Node ${paquet.engines.node}`);
  }
});

test('à jour : la version en ligne n’a qu’une adresse, celle de src/adresse.js', () => {
  const connues = new RegExp(`https://(?:controle-site-fr\\.vercel\\.app|${motifExact(new URL(SITE).host)})/[^\\s"')<>\`]*`, 'g');
  for (const fichier of ['README.md', 'README.en.md', 'package.json', 'server.json', '.github/ISSUE_TEMPLATE/config.yml', 'site/pages/assistants-ia.html', 'site/pages/en/index.html']) {
    for (const [adresse] of lire(fichier).matchAll(connues)) assert.ok(adresse === `${SERVICE}mcp` || (adresse.startsWith(SITE) && !/\/mcp$|\.html/.test(adresse)), `${fichier} : ${adresse}`);
  }
});

test('à jour : les exemples d’action GitHub citent la version actuelle', () => {
  const { version } = JSON.parse(lire('package.json'));
  for (const fichier of ['README.md', 'README.en.md', 'site/pages/en/index.html']) {
    const cites = [...lire(fichier).matchAll(/Justok16\/controle-site-fr@([\w.]+\w)/g)];
    assert.ok(cites.length, fichier);
    for (const [, cite] of cites) assert.equal(cite, `v${version}`, fichier);
  }
});

test('à jour : l’ancienne adresse renvoie chaque page à la nouvelle, sans toucher au moteur', () => {
  const { redirects } = JSON.parse(lire('vercel.json'));
  const aller = (chemin) => {
    for (const { source, destination } of redirects) {
      const m = new RegExp(`^${source}$`).exec(chemin);
      if (m) return destination.replace('$1', m[1]);
    }
    return null;
  };
  for (const page of ['guides.html', 'en/rules.html', 'etude-sites-artisans.html']) assert.equal(aller(`/${page}`), adressePublique(page));
  assert.equal(aller('/'), SITE);
  assert.equal(aller('/en/'), `${SITE}en/`);
  assert.equal(aller('/apercus/index.png'), `${SITE}apercus/index.png`);
  for (const reste of ['/mcp', '/api/site', '/api/mcp', '/google360237d9edfa9282.html', '/28e3d5a18c004ed9b507f2ebdeb7fc45.txt']) assert.equal(aller(reste), null, reste);
});

// Ce que les textes affirment sur l'outil doit rester vrai : nombre de règles, de tests, d'outils pour assistants IA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATALOGUE } from '../src/index.js';
import { EN_LIGNE } from '../site/regles-en-ligne.js';
import { infosDuProjet } from '../site/construire.js';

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
  assert.match(lire('CHANGELOG.md'), new RegExp(`^## ${version.replace(/\./g, '\\.')} `, 'm'));
});

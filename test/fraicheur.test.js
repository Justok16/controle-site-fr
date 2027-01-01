// Contrôle mensuel des sources : ce qui a changé est signalé, ce qui est illisible n'accuse personne.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lireAnnuaire, lireMots } from '../scripts/fraicheur.mjs';

const page = (corps, status = 200) => async () => new Response(corps, { status });
const source = { source: 'https://exemple.fr/', temoins: ['Méthode de connexion', 'Pas de connexion'] };
const long = 'x '.repeat(1000);

test('sources officielles : mot présent, mot disparu, page supprimée, page illisible', async () => {
  assert.equal((await lireMots(source, page(`<p>Méthode de&nbsp;<b>connexion</b> : pas de connexion</p>${long}`))).etat, 'juste');
  const change = await lireMots(source, page(`<p>Méthode de connexion</p>${long}`));
  assert.deepEqual([change.etat, change.detail], ['changee', 'ne contient plus « Pas de connexion »']);
  assert.equal((await lireMots(source, page('', 404))).etat, 'disparue');
  assert.equal((await lireMots(source, page('', 403))).etat, 'illisible');
  assert.equal((await lireMots(source, page('<p>Activez JavaScript</p>'))).etat, 'illisible');
});

test('sources officielles : une vieille page qui n’écrit pas ses accents en UTF-8 se lit quand même', async () => {
  const octets = Buffer.from(`<html><meta charset="ISO-8859-1"><p>bis zu fünfzigtausend Euro</p>${long}`, 'latin1');
  assert.equal((await lireMots({ source: 'https://exemple.fr/', temoins: ['bis zu fünfzigtausend Euro'] }, page(octets))).etat, 'juste');
});

test('sources officielles : chaque page du site qui en dépend existe et cite la source', () => {
  const { liste } = JSON.parse(fs.readFileSync(new URL('../site/sources.json', import.meta.url), 'utf8'));
  const lire = (page) => fs.readFileSync(new URL(page.includes('/') ? `../${page}` : `../site/pages/${page}`, import.meta.url), 'utf8');
  for (const s of liste) assert.ok(lire(s.page).includes(s.source), s.nom);
});

test('annuaire MCP : fiche à jour, en retard, retirée, absente, annuaire en panne', async () => {
  const fiche = { name: 'io.github.exemple/outil', version: '1.1.0' };
  const reponse = (version, status) => page(JSON.stringify({ server: { version }, _meta: { 'io.modelcontextprotocol.registry/official': { status } } }));
  assert.equal(await lireAnnuaire(fiche, reponse('1.1.0', 'active')), '');
  assert.match(await lireAnnuaire(fiche, reponse('1.0.0', 'active')), /version 1\.0\.0, dépôt en 1\.1\.0/);
  assert.match(await lireAnnuaire(fiche, reponse('1.1.0', 'deprecated')), /deprecated/);
  assert.match(await lireAnnuaire(fiche, page('', 404)), /absente/);
  assert.equal(await lireAnnuaire(fiche, page('', 503)), '');
});

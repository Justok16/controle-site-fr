// Une vidéo montre un site : cent personnes le demandent au même moment. Il n'est lu qu'une fois, et chacune reçoit son rapport.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerPartage } from '../serveur/partage.js';
import { cleDAdresse } from '../serveur/service.js';
import service from '../api/site.js';

const FIN = { type: 'fin', interrompu: false };
const attendre = (ms = 5) => new Promise((ok) => setTimeout(ok, ms));
function lecteur(evenements = [{ type: 'depart' }, { type: 'page', html: 'a' }, FIN]) {
  const compte = { lectures: 0, arrets: 0 };
  const lancer = async (envoyer, signal) => {
    compte.lectures++;
    signal.addEventListener('abort', () => { compte.arrets++; });
    for (const e of evenements) { await attendre(); if (signal.aborted) return; await envoyer(e); }
  };
  return { compte, lancer };
}
const suivreTout = async (suivre, lancer, options) => { const recus = []; await suivre('durand.fr', lancer, (e, age) => { recus.push([e.type, age]); }, options); return recus; };

test('cent demandes du même site au même moment : une seule lecture, tout le monde reçoit tout', async () => {
  const suivre = creerPartage();
  const { compte, lancer } = lecteur();
  const recits = await Promise.all(Array.from({ length: 100 }, () => suivreTout(suivre, lancer)));
  assert.equal(compte.lectures, 1);
  for (const r of recits) assert.deepEqual(r, [['depart', 0], ['page', 0], ['fin', 0]]);
});

test('une lecture finie resservie dit son âge ; « frais » ou trois minutes passées en font une neuve', async () => {
  let heure = 1_000_000;
  const suivre = creerPartage({ maintenant: () => heure });
  const { compte, lancer } = lecteur();
  await suivreTout(suivre, lancer);
  heure += 90_000;
  assert.deepEqual((await suivreTout(suivre, lancer))[0], ['depart', 90]);
  assert.equal(compte.lectures, 1);
  assert.deepEqual((await suivreTout(suivre, lancer, { frais: true }))[0], ['depart', 0]);
  assert.equal(compte.lectures, 2);
  heure += 181_000;
  assert.deepEqual((await suivreTout(suivre, lancer))[0], ['depart', 0]);
  assert.equal(compte.lectures, 3);
});

test('une personne part : les autres gardent la lecture ; la dernière partie, elle s’arrête', async () => {
  const suivre = creerPartage();
  const { compte, lancer } = lecteur([{ type: 'depart' }, ...Array.from({ length: 8 }, () => ({ type: 'page', html: '' })), FIN]);
  const pressee = new AbortController();
  const une = suivreTout(suivre, lancer, { signal: pressee.signal });
  const autre = suivreTout(suivre, lancer);
  await attendre(12);
  pressee.abort();
  await une;
  assert.equal((await autre).at(-1)[0], 'fin');
  assert.equal(compte.arrets, 0);
  const seule = new AbortController();
  const fin = suivreTout(suivre, lancer, { signal: seule.signal, frais: true });
  await attendre(12);
  seule.abort();
  await fin;
  assert.deepEqual(compte, { lectures: 2, arrets: 1 });
});

test('un échec ou une lecture coupée ne se garde pas, et la limite ne compte que les vraies lectures', async () => {
  const suivre = creerPartage();
  await assert.rejects(suivreTout(suivre, async () => { throw new Error('Site introuvable'); }), /introuvable/);
  const coupee = lecteur([{ type: 'depart' }, { type: 'fin', interrompu: true }]);
  await suivreTout(suivre, coupee.lancer);
  await suivreTout(suivre, coupee.lancer);
  assert.equal(coupee.compte.lectures, 2);
  let demandes = 0;
  const permis = () => { demandes++; if (demandes > 1) throw new Error('trop'); };
  const bonne = lecteur();
  for (let i = 0; i < 6; i++) await suivreTout(suivre, bonne.lancer, { permis });
  assert.equal(demandes, 1);
  await assert.rejects(suivreTout(suivre, bonne.lancer, { permis, frais: true }), /trop/);
});

test('la mémoire reste petite : les lectures les plus anciennes partent d’abord', async () => {
  const suivre = creerPartage({ places: 2 });
  const { compte, lancer } = lecteur([FIN]);
  for (const cle of ['a', 'b', 'c', 'c', 'a']) await suivre(cle, lancer, () => {});
  assert.equal(compte.lectures, 4, 'a, b, c, puis a de nouveau');
});

test('« Durand.fr » et « https://durand.fr/ » sont la même adresse ; http et https, non', () => {
  assert.equal(cleDAdresse('Durand.fr'), cleDAdresse('https://durand.fr/'));
  assert.notEqual(cleDAdresse('http://durand.fr'), cleDAdresse('https://durand.fr'));
  assert.notEqual(cleDAdresse('durand.fr/a'), cleDAdresse('durand.fr/b'));
});

test('le service : une adresse refusée reste une erreur claire, en JSON', async () => {
  const res = { entetes: {}, on() {}, once() {}, setHeader(n, v) { this.entetes[n] = v; }, status(c) { this.code = c; return this; }, write() { return true; }, end(t) { this.corps = t; return this; } };
  await service({ method: 'GET', url: '/api/site?url=http%3A%2F%2F127.0.0.1%2F' }, res);
  assert.equal(res.code, 422);
  assert.match(JSON.parse(res.corps).erreur, /^Adresse refusée/);
  assert.match(res.entetes['content-type'], /json/);
});

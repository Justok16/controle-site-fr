// La copie corrigée du rapport : retrouver chaque faute dans la page, choisir celles que l'on montre, et ne rien laisser s'exécuter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import { parse } from 'node-html-parser';
import { corrigerTexte } from '../src/corriger.js';
import { CATALOGUE, controlerHtml } from '../src/index.js';
import { EN_LIGNE } from '../site/regles-en-ligne.js';
import { ENTETES, FEUILLE, entetesDe, fichierEntetes } from '../site/entetes.js';
import { ANNOTATIONS } from '../site/scripts/communs/annotations.js';
import { choisirMarques } from '../site/scripts/communs/copie.js';
import { motFautif } from '../site/scripts/communs/passage.js';
import { REPERE, reperer } from '../site/scripts/communs/reperer.js';

const ERREURS = fs.readFileSync(new URL('../exemples/site-avec-erreurs/index.html', import.meta.url), 'utf8');

test('copie : chaque faute retrouve sa balise, et rien d’autre ne change dans la page', () => {
  const html = '<!doctype html><html lang="fr"><head><title>Devis!</title></head><body>\n<h1>Bonjour <em>à tous!</em></h1>\n<!-- <p>Devis!</p> -->\n<script>if (a < b) alert("Devis!")</script>\n<p>L&rsquo;atelier\n  ouvre <b>lundi</b>!</p><img\n  src="a.jpg">\n</body></html>';
  const fautes = [
    { ligne: 2, extrait: 'à tous!' }, { ligne: 5, extrait: 'L’atelier ouvre' }, { ligne: 6, extrait: '<img src="a.jpg">' },
    { ligne: 1, extrait: 'Devis!' }, { ligne: 99, extrait: 'rien' }, { ligne: 2, extrait: 'à tous!' },
  ];
  const { html: annote, reperes } = reperer(html, fautes);
  const page = parse(annote, { comment: true });
  const balise = (i) => page.querySelector(`[${REPERE}="${reperes[i].numero}"]`)?.tagName;
  assert.deepEqual([0, 1, 2].map(balise), ['EM', 'P', 'IMG']);
  assert.deepEqual([reperes[0].texte, reperes[2].texte], ['à tous!', ''], 'un texte se souligne, une balise s’entoure');
  assert.deepEqual([reperes[3], reperes[4]], [null, null], 'le titre de l’onglet ne se voit pas dans la page');
  assert.equal(reperes[5].numero, reperes[0].numero, 'deux fautes dans la même balise : un seul repère');
  assert.equal(annote.replace(new RegExp(` ${REPERE}="\\d+"`, 'g'), ''), html);
});

test('copie : une vraie page en faute, relue par l’outil, garde presque toutes ses fautes en place', () => {
  const problemes = controlerHtml(ERREURS);
  const situees = problemes.filter((p) => p.ligne && p.extrait);
  const { html, reperes } = reperer(ERREURS, situees);
  assert.equal(html.replace(new RegExp(` ${REPERE}="\\d+"`, 'g'), ''), ERREURS);
  assert.ok(reperes.filter(Boolean).length > situees.length * 0.8, `${reperes.filter(Boolean).length} sur ${situees.length}`);
});

test('copie : une page énorme ou mal écrite ne bloque pas le navigateur', () => {
  const longue = `<body>${'<div><p>Bonjour!\n'.repeat(20000)}`;
  const debut = Date.now();
  const { reperes } = reperer(longue, Array.from({ length: 400 }, (_, i) => ({ ligne: i * 40 + 1, extrait: 'Bonjour!' })));
  assert.ok(reperes.every(Boolean));
  for (const cassee of ['<p "', '<', '<a href="x', '<!-- ', '<script>', '</p></p>', '']) reperer(cassee, [{ ligne: 1, extrait: 'x' }]);
  assert.ok(Date.now() - debut < 4000);
});

test('copie : seul le mot fautif est souligné', () => {
  const mot = (texte, regle = 'typo/x') => { const m = motFautif(regle, texte, corrigerTexte); return m && texte.slice(m.debut, m.debut + m.longueur); };
  assert.equal(mot('Bonjour et bienvenue!'), 'bienvenue!');
  assert.equal(mot('Il a dit "oui" hier'), '"oui"');
  assert.equal(mot('Appelez le 05 45 00 00 00 demain', 'telephone/non-cliquable'), '05 45 00 00 00');
});

test('copie : les fautes les plus graves d’abord, sans répéter vingt fois la même, numérotées de haut en bas', () => {
  const fautes = [...Array.from({ length: 40 }, () => ({ regle: 'typo/a', niveau: 'info' })), ...Array.from({ length: 30 }, (_, i) => ({ regle: `images/${i % 6}`, niveau: 'alerte' }))];
  const places = fautes.map((_, i) => ({ numero: i, x: 10, y: 5000 - i * 20 }));
  const marques = choisirMarques(fautes, places);
  assert.equal(marques.length, 24);
  assert.ok(marques.every((m) => m.niveau === 'alerte'));
  assert.deepEqual(marques.map((m) => m.numero), marques.map((_, i) => i + 1));
  assert.ok(marques.every((m, i) => !i || m.place.y >= marques[i - 1].place.y));
  assert.equal(choisirMarques(fautes.slice(0, 40), places.slice(0, 40)).length, 12, 'peu de fautes différentes : on montre aussi les répétées');
  assert.equal(choisirMarques(fautes.slice(0, 5), [null, null, places[2], null, { ...places[2] }]).length, 1, 'une faute invisible, ou déjà montrée au même endroit, ne compte pas');
});

test('copie : chaque annotation correspond à une vraie règle, et tient dans la marge', () => {
  for (const [regle, mot] of Object.entries(ANNOTATIONS)) {
    assert.ok(CATALOGUE[regle] || EN_LIGNE[regle], regle);
    assert.ok(mot.length <= 26, `${regle} : « ${mot} »`);
    assert.equal(corrigerTexte(mot).replace(/[\u00a0\u202f]/g, ' '), mot.replace(/[\u00a0\u202f]/g, ' '), regle);
  }
});

test('feuille : le site relu ne peut rien exécuter, et seul notre site peut l’encadrer', () => {
  const regles = Object.fromEntries(entetesDe(FEUILLE)['Content-Security-Policy'].split('; ').map((r) => [r.split(' ')[0], r.split(' ').slice(1).join(' ')]));
  assert.equal(regles['default-src'], "'none'");
  for (const interdit of ['script-src', 'connect-src', 'frame-src', 'object-src']) assert.ok(!(interdit in regles), interdit);
  assert.deepEqual([regles['form-action'], regles['frame-ancestors']], ["'none'", "'self'"]);
  assert.equal(entetesDe('/feuille.html'), entetesDe(FEUILLE));
  assert.equal(entetesDe('/regles'), ENTETES);
  // Deux politiques de sécurité s'additionneraient : celle de toutes les pages est retirée d'abord.
  const bloc = fichierEntetes().split('\n\n').find((b) => b.startsWith(`${FEUILLE}\n`));
  assert.ok(bloc.indexOf('! Content-Security-Policy') > 0 && bloc.indexOf('! Content-Security-Policy') < bloc.indexOf("default-src 'none'"));
  const cadre = fs.readFileSync(new URL('../site/scripts/communs/copie.js', import.meta.url), 'utf8');
  assert.match(cadre, /setAttribute\('sandbox', 'allow-same-origin'\)/);
  assert.doesNotMatch(cadre, /'[^']*allow-scripts[^']*'\)/);
});

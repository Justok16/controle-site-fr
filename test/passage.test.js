// Le passage fautif montré dans le rapport du site : avant, faute, après, puis la correction proposée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corrigerTexte } from '../src/corriger.js';
import { comparer, insecables, passage, proposition, raccourcir } from '../site/scripts/communs/passage.js';
import { relirePageEnLigne, regrouper, verdict } from '../site/scripts/communs/relire-adresse.js';

const page = '<!doctype html>\n<body>\n  <img src="escalier.jpg">\n<a\n  class="x"\n  href="tarifs.html">Nos tarifs</a>\n';

test('passage : la ligne, coupée autour de la faute', () => {
  assert.deepEqual(passage(page, 3, 'escalier.jpg'), { avant: '<img src="', faute: 'escalier.jpg', apres: '">' });
  assert.deepEqual(passage(page, 4, 'tarifs.html'), { avant: '<a class="x" href="', faute: 'tarifs.html', apres: '">Nos tarifs</a>' });
});

test('passage : page compressée, extrait coupé, espaces insécables, fautes introuvables', () => {
  const longue = `<p>${'a'.repeat(500)}</p><img src="b.jpg">${'c'.repeat(500)}`;
  const p = passage(longue, 1, 'b.jpg');
  assert.ok(p.avant.startsWith('…') && p.apres.endsWith('…') && p.avant.length < 60);
  assert.equal(passage('<p>Prix\u00a0: 10 €</p>', 1, '…Prix : 10 €…').faute, 'Prix\u00a0: 10 €');
  for (const [source, ligne, extrait] of [[page, 3, 'absent.jpg'], [page, 99, 'escalier.jpg'], ['', 1, 'x.jpg'], [page, 3, undefined], [page, undefined, 'escalier.jpg']]) assert.equal(passage(source, ligne, extrait), null);
});

test('correction proposée : typographie et téléphone', () => {
  const typo = proposition('typo/espace-insecable', 'Devis gratuit !', corrigerTexte);
  assert.equal(typo.propose.avant + typo.propose.faute + typo.propose.apres, corrigerTexte('Devis gratuit !'));
  assert.match(typo.ecrit.faute, /t !/);
  assert.equal(proposition('typo/espace-insecable', 'rien à changer', corrigerTexte), null);
  assert.equal(comparer('a', 'a'), null);
  assert.equal(proposition('telephone/non-cliquable', 'Tél. 05 45 00 00 00', corrigerTexte).propose.faute, '<a href="tel:+33545000000">05 45 00 00 00</a>');
  assert.equal(proposition('telephone/non-cliquable', '+33 5 45 00 00 00', corrigerTexte).propose.faute, '<a href="tel:+33545000000">+33 5 45 00 00 00</a>');
  assert.equal(proposition('images/alt-absent', 'a.jpg', corrigerTexte), null);
  assert.deepEqual(insecables('a\u00a0!').map((m) => m.insecable), [false, true, false]);
  assert.equal(raccourcir('x'.repeat(200)).length, 72);
});

test('page en ligne : mentions absentes, sur la même page, illisibles', async () => {
  const moteur = { controlerTexte: () => ({ problemes: [] }), controlerMentions: (a, m) => [{ regle: m === null ? 'legal/mentions-legales' : 'legal/hebergeur-absent', niveau: 'avertissement', fichier: 'x' }], robotsBloqueTout: () => 0, parleDeMentions: (_, url) => !url.includes('ailleurs') };
  const relire = (lien, lirePage) => relirePageEnLigne('https://a.fr/', lirePage || (async (url) => ({ url, html: '<p>', robots: null })), { ...moteur, lienMentions: () => lien }, async () => { throw new Error('panne'); });
  assert.equal((await relire(null)).problemes[0].regle, 'legal/mentions-legales');
  assert.equal((await relire('https://a.fr/#mentions')).problemes[0].fichier, 'https://a.fr/');
  assert.equal((await relire('https://a.fr/mentions')).problemes[0].fichier, 'https://a.fr/mentions');
  const ailleurs = await relire('https://ailleurs.fr/');
  assert.equal(ailleurs.problemes.length, 0, 'une page qui n’est pas une page de mentions n’est pas jugée');
  assert.match(ailleurs.note, /mène à une page qui n’y ressemble pas : ailleurs\.fr/);
  const illisible = await relire('https://a.fr/mentions', async (url) => { if (url.endsWith('mentions')) throw new Error('Le site met trop de temps à répondre.'); return { url, html: '<p>', robots: 'x' }; });
  assert.match(illisible.note, /^Les liens de la page n’ont pas pu être vérifiés/);
  assert.match(illisible.note, /n’a pas pu être lue \(le site met trop de temps à répondre\)/);
  assert.deepEqual(illisible.total, { alerte: 0, avertissement: 0, info: 0 });
});

test('rapport : règles les plus graves d’abord, phrase juste', () => {
  const p = (regle, niveau) => ({ regle, niveau });
  assert.deepEqual(regrouper([p('a', 'info'), p('b', 'alerte'), p('c', 'info'), p('c', 'info')]).map((g) => g.regle), ['b', 'c', 'a']);
  // Un site interdit à Google passe avant dix images sans description.
  assert.deepEqual(regrouper([p('images/alt-absent', 'alerte'), p('images/alt-absent', 'alerte'), p('referencement/robots-bloque-tout', 'alerte')]).map((g) => g.regle), ['referencement/robots-bloque-tout', 'images/alt-absent']);
  assert.equal(verdict({ alerte: 1, avertissement: 0 }), '1\u00a0alerte à corriger avant la mise en ligne');
  assert.equal(verdict({ alerte: 2, avertissement: 0 }, true), '2\u00a0alertes à corriger sur ce site');
  assert.equal(verdict({ alerte: 0, avertissement: 3 }, true), 'Aucune alerte, 3\u00a0points à vérifier');
  assert.equal(verdict({ alerte: 0, avertissement: 0 }), 'Aucune alerte : le site peut être mis en ligne');
});

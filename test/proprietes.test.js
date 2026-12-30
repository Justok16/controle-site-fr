// Tests par propriétés (fuzzing) : des milliers d'entrées générées au hasard
// pour vérifier des garanties qui doivent tenir pour n'importe quelle page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as fc from 'fast-check';
import { controlerHtml, corrigerHtml, corrigerTexte, rapportJunit, rapportGitlab, rapportSarif, rapportMarkdown } from '../src/index.js';
import { siretValide, sirenValide } from '../src/regles/legal.js';
import { robotsBloqueTout } from '../src/regles/referencement.js';

const NIVEAUX = new Set(['alerte', 'avertissement', 'info']);
const RUNS = { numRuns: 300 };

// Fragments réalistes : balises, entités, ponctuation française, caractères piégés.
const morceau = fc.oneof(
  fc.string({ maxLength: 20 }),
  fc.constantFrom('<p>', '</p>', '<a href="x.html">', '</a>', '<img src="a.png">', '<h1>', '</h1>', '<h3>', '<br>', '<!-- note -->',
    '<script>var a = "x : y";</script>', '<pre>a : b</pre>', '<code>"x"</code>', '<button></button>', '<iframe src="v"></iframe>',
    '&nbsp;', '&amp;', '&lt;', '&#8239;', ' : ', ' ; ', '!', '?', '"', '« ', ' »', '...', '’', ' ', '\r\n', '\u0000', '<', '>', '&',
    'Lorem ipsum', 'SIRET 123 456 789 00011', '05 45 00 00 00', 'tel:', 'mailto:', '<input type="text">', 'id="a"', '<div id="a">'),
);
const fragment = fc.array(morceau, { maxLength: 40 }).map((m) => m.join(''));
const pageFr = fragment.map((corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>T</title></head><body>${corps}</body></html>`);
const html = fc.oneof(fragment, pageFr);

test('contrôle : ne plante jamais et renvoie des problèmes bien formés', () => {
  fc.assert(fc.property(html, (source) => {
    const problemes = controlerHtml(source, { fichier: 'page.html' });
    assert.ok(Array.isArray(problemes));
    for (const p of problemes) {
      assert.ok(NIVEAUX.has(p.niveau), p.niveau);
      assert.match(p.regle, /^[a-z]+\/[a-z0-9-]+$/);
      assert.equal(typeof p.message, 'string');
      if (p.ligne !== undefined && p.ligne !== null) assert.ok(Number.isInteger(p.ligne) && p.ligne >= 1);
    }
  }), RUNS);
});

test('correction : idempotente, ne touche ni aux balises ni au code', () => {
  fc.assert(fc.property(pageFr, (source) => {
    const une = corrigerHtml(source);
    const deux = corrigerHtml(une.html);
    assert.equal(deux.html, une.html, 'corriger deux fois ne change plus rien');
    assert.equal(deux.corrections, 0);
    const balises = (texte) => texte.match(/<[^<>]*>/g) || [];
    assert.deepEqual(balises(une.html), balises(source), 'balises et attributs intacts');
  }), RUNS);
});

test('rapport Markdown : chaque ligne du tableau garde ses cinq colonnes, avec des barres et des obliques partout', () => {
  const piege = fc.string({ unit: fc.constantFrom('|', '\\', '`', 'a', ' ', '<', '\n'), maxLength: 20 });
  fc.assert(fc.property(piege, piege, piege, piege, (fichier, message, extrait, aide) => {
    const problemes = [{ fichier, message, extrait, aide, ligne: 1, niveau: 'alerte', regle: 'liens/vide' }];
    const rapport = rapportMarkdown({ dossier: '.', pages: ['a.html'], problemes, total: { alerte: 1, avertissement: 0, info: 0 } });
    const ligne = rapport.split('\n').find((l) => l.startsWith('| 🔴'));
    // Comme GitHub : une barre oblique inverse protège le caractère suivant, une barre seule sépare deux colonnes.
    assert.equal(ligne.replace(/\\./gu, '').split('|').length, 7, ligne);
  }), { numRuns: 1000 });
});

test('correction du texte : idempotente et sans perte de lettres', () => {
  fc.assert(fc.property(fc.string({ maxLength: 60 }), (texte) => {
    const corrige = corrigerTexte(texte);
    assert.equal(corrigerTexte(corrige), corrige);
    const lettres = (t) => t.replace(/[^\p{L}\p{N}]/gu, '');
    assert.equal(lettres(corrige), lettres(texte));
  }), { numRuns: 1000 });
});

test('rapports : JSON, XML et Markdown restent valides quel que soit le contenu', () => {
  fc.assert(fc.property(html, (source) => {
    const problemes = controlerHtml(source, { fichier: 'page.html' });
    const resultat = { dossier: '.', pages: ['page.html'], problemes, total: { alerte: 0, avertissement: 0, info: 0 } };
    const xml = rapportJunit(resultat);
    // eslint-disable-next-line no-control-regex
    assert.doesNotMatch(xml, /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/, 'aucun caractère interdit en XML');
    assert.doesNotMatch(xml.replace(/<\/?[a-z?][^<>]*>/g, ' '), /[<>]/, 'aucun chevron non échappé');
    JSON.parse(JSON.stringify(rapportSarif(resultat)));
    const empreintes = rapportGitlab(resultat).map((p) => p.fingerprint);
    assert.equal(new Set(empreintes).size, empreintes.length);
    assert.equal(typeof rapportMarkdown(resultat), 'string');
  }), RUNS);
});

test('SIRET et SIREN : la clé de Luhn est vérifiée exactement', () => {
  const luhn = (chiffres) => [...chiffres].reverse().reduce((s, c, i) => { let n = Number(c) * (i % 2 ? 2 : 1); if (n > 9) n -= 9; return s + n; }, 0) % 10 === 0;
  fc.assert(fc.property(fc.stringMatching(/^[0-9]{9}$/), (siren) => assert.equal(sirenValide(siren), luhn(siren))), { numRuns: 2000 });
  fc.assert(fc.property(fc.stringMatching(/^[0-9]{14}$/), (siret) => {
    if (siret.startsWith('356000000')) return; // La Poste : règle particulière.
    assert.equal(siretValide(siret), luhn(siret));
  }), { numRuns: 2000 });
});

test('robots.txt : ne plante jamais, renvoie un numéro de ligne ou 0', () => {
  fc.assert(fc.property(fc.array(fc.oneof(fc.string({ maxLength: 15 }), fc.constantFrom('User-agent: *', 'Disallow: /', 'Allow: /', 'Disallow:', '# x', 'User-agent: Googlebot')), { maxLength: 12 }), (lignes) => {
    const r = robotsBloqueTout(lignes.join('\n'));
    assert.ok(Number.isInteger(r) && r >= 0 && r <= lignes.length);
  }), RUNS);
});

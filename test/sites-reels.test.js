// Fausses alertes trouvées le 29/12/2026 en contrôlant la page d'accueil de 1 167 vrais sites d'artisans français.
// Chaque cas est réduit au minimum et anonyme.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { controlerDossier, controlerHtml } from '../src/index.js';
import { decoder, estCache, nomAccessible } from '../src/nom.js';
import { cheminLocal } from '../src/chemins.js';
import { lirePage } from '../src/page.js';

const page = (corps, tete = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Titre</title><meta name="description" content="Description de la page.">${tete}</head><body><h1>Titre</h1>${corps}</body></html>`;
const regles = (corps, tete) => controlerHtml(page(corps, tete)).map((p) => p.regle);
const messages = (corps, tete) => controlerHtml(page(corps, tete)).map((p) => p.message);

test('une ancre mal encodée ne fait plus planter l’outil', () => {
  assert.deepEqual(regles('<a href="#100%">Nos garanties</a>'), ['liens/ancre-absente']);
  assert.deepEqual(regles('<a href="#100%">Nos garanties</a><p id="100%">Oui</p>'), []);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-'));
  fs.writeFileSync(path.join(dossier, 'index.html'), page('<a href="page.html#50%">Page</a>'));
  fs.writeFileSync(path.join(dossier, 'page.html'), page(''));
  assert.ok(controlerDossier(dossier).problemes.some((p) => p.regle === 'liens/ancre-absente'));
  assert.equal(decoder('caf%C3%A9'), 'café');
  assert.equal(decoder('100%'), '100%');
});

test('cookies : les bandeaux courants sont reconnus', () => {
  const ga = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>';
  for (const bandeau of [
    '<div id="cookie-notice" class="cookie-notice-hidden"></div>', // Cookie Notice
    '<div class="cky-consent-container"></div>', // CookieYes
    '<div id="cookie-law-info-bar"></div>', // CookieYes, ancienne version
    '<div id="moove_gdpr_cookie_info_bar"></div>', // Moove GDPR
    '<div id="cmplz-cookiebanner-container"></div>', // Complianz
    '<div id="mfn-gdpr"></div>', // thème Betheme
    '<div class="rgpd-banner"></div>',
    '<button class="accept-all-cookies">OK</button>',
    '<script src="/modules/eu_cookie_compliance/js/eu_cookie_compliance.min.js"></script>', // Drupal
    '<script src="https://assets.jimstatic.com/cookieControl.js"></script>', // Jimdo
    '<script src="/bundles/contaocookiebar/cookiebar.js"></script>', // Contao
  ]) {
    assert.ok(!regles(bandeau, ga).includes('vie-privee/traceur-sans-consentement'), bandeau);
  }
  // Ni une bibliothèque de lecture de cookies, ni un simple lien vers la politique de cookies ne sont un bandeau.
  for (const autre of ['<script src="/js/jquery.cookie.js"></script>', '<a href="/politique-de-cookies">Cookies</a>', '']) {
    assert.ok(regles(autre, ga).includes('vie-privee/traceur-sans-consentement'), autre);
  }
});

test('téléphone : numéros encodés acceptés, « +0 » et lien vide expliqués', () => {
  assert.deepEqual(regles('<a href="tel:05%2045%2000%2000%2001">Appeler</a><a href="tel://+33545000001">Appeler</a><a href="tel:05&nbsp;45&nbsp;00&nbsp;00&nbsp;01">Appeler</a>'), []);
  assert.match(messages('<a href="tel:+0545000001">Appeler</a>')[0], /indicatif/);
  assert.match(messages('<a href="tel:">Appeler</a>')[0], /sans numéro/);
  assert.deepEqual(regles('<a href="tel:06 48 00 00 01 - 06 33 00 00 02">Appeler</a>'), ['liens/telephone']);
});

test('téléphone : un numéro de fax n’a pas à être cliquable', () => {
  assert.deepEqual(regles('<p>Fax&nbsp;: 05 45 00 00 01</p><p><b>Télécopie&nbsp;:</b> 05.45.00.00.01</p>'), []);
  assert.deepEqual(regles('<p>Tél.&nbsp;: 05 45 00 00 01 - Fax&nbsp;: 05 45 00 00 02</p>'), ['telephone/non-cliquable']);
});

test('e-mail : plusieurs destinataires et partage sans destinataire (RFC 6068)', () => {
  assert.deepEqual(regles('<a href="mailto:a@durand.fr,b@durand.fr">Écrire</a><a href="mailto:?subject=Durand&amp;body=https://durand.fr">Partager</a>'), []);
  assert.deepEqual(regles('<a href="mailto:">Écrire</a>'), ['liens/courriel']);
  assert.deepEqual(regles('<a href="mailto:#">Écrire</a>'), ['liens/courriel']);
});

test('liens : ancres de script, boutons et liens cachés', () => {
  assert.deepEqual(regles('<a href="#elementor-action%3Aaction%3Dpopup%3Aopen">Menu</a><a href="#0">Haut</a><a href="#!">Menu</a><a href="#:~:text=devis">Devis</a><a href="#TOP">Haut</a>'), []);
  assert.deepEqual(regles('<a href="#" role="button">Menu</a><a href="#menu" aria-expanded="false">Menu</a>'), []);
  assert.deepEqual(regles('<a href="#haut" style="display: none;"><i></i></a><div hidden><a href="#"><i></i></a></div>'), []);
});

test('un lien ou un bouton nommé par son contenu a un nom, une image déjà signalée ne l’est pas deux fois', () => {
  assert.deepEqual(regles('<a href="https://site.fr"><svg aria-label="LinkedIn"></svg></a><button><span role="img" aria-label="Fermer"></span></button>'), []);
  assert.deepEqual(regles('<a href="https://site.fr" aria-label="Accueil"><img width="4" height="3" src="a.jpg" alt=""></a>'), []);
  assert.deepEqual(regles('<a href="https://site.fr"><img width="4" height="3" src="a.jpg" alt=""><img width="4" height="3" src="b.jpg" alt="Durand"></a>'), []);
  assert.deepEqual(regles('<a href="https://site.fr"><img width="4" height="3" src="a.jpg" alt=""></a>'), ['images/alt-vide-dans-lien']);
  assert.deepEqual(regles('<a href="https://site.fr"><img width="4" height="3" src="a.jpg"></a>'), ['images/alt-absent']);
  const lien = lirePage('<div aria-hidden="true"><a href="/"><i title=" Menu "></i></a></div>').un('a');
  assert.equal(nomAccessible(lien), 'Menu');
  assert.equal(estCache(lien), true);
});

test('images à chargement différé : pas « sans adresse », mais leur fichier est vérifié', () => {
  assert.deepEqual(regles('<img width="4" height="3" alt="Toit" data-src="https://site.fr/a.jpg"><img width="4" height="3" alt="Toit" srcset="https://site.fr/a.jpg 2x"><img width="4" height="3" alt="Toit" src="" onerror="charger(this)"><img src="" style="display:none">'), []);
  assert.deepEqual(regles('<img width="4" height="3" alt="Toit" src="">'), ['images/src-vide']);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-'));
  fs.writeFileSync(path.join(dossier, 'index.html'), page('<img width="4" height="3" alt="Toit" data-lazy-src="absente.jpg">'));
  assert.ok(controlerDossier(dossier).problemes.some((p) => p.regle === 'images/fichier-absent'));
});

test('en-tête : charset après un autre http-equiv, noms de balises en majuscules', () => {
  const html = '<html lang="fr"><head><meta http-equiv="X-UA-Compatible" content="IE=edge"><meta http-equiv="Content-Type" content="text/html; charset=utf-8"><meta name="Viewport" content="width=device-width"><title>Titre</title><meta name="Description" content="Description."></head><body><h1>Titre</h1></body></html>';
  assert.deepEqual(controlerHtml(html).map((p) => p.regle), []);
  assert.deepEqual(controlerHtml(html.replace('</head>', '<meta name="ROBOTS" content="noindex"></head>').replace('content="Description."', 'content=""')).map((p) => p.regle), []);
});

test('titre principal jamais refermé : message exact au lieu de « aucun titre »', () => {
  const html = (corps) => controlerHtml(`<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Titre</title><meta name="description" content="Description."></head><body>${corps}</body></html>`);
  assert.match(html('<div><h1>Menuiserie Durand<br></div><p>Bonjour</p>')[0].message, /jamais refermé/);
  assert.match(html('<!-- <h1>Ancien titre</h1> --><p>Bonjour</p>')[0].message, /Aucun titre principal/);
});

test('adresse canonique : répétée à l’identique, elle ne se contredit pas', () => {
  const c = (u) => `<link rel="canonical" href="${u}">`;
  assert.deepEqual(regles('', c('https://site.fr/') + c('https://site.fr')), []);
  assert.deepEqual(regles('', c('https://site.fr/') + c('https://site.fr/contact/')), ['referencement/canonique-multiple']);
});

test('textes : balise <?xml ?>, étiquettes de formulaire, codes et guillemets', () => {
  assert.deepEqual(regles('<p><?xml version="1.0" encoding="utf-8"?>Bonjour</p>'), []);
  assert.deepEqual(regles('<p>{gallery ids="129" order="ASC"}</p>'), []);
  assert.deepEqual(regles('<label for="n">Nom de l’entreprise *</label><input id="n" name="n">'), []);
  assert.deepEqual(regles('<p>Nom de l’entreprise</p>'), ['brouillon/texte-oublie']);
  assert.deepEqual(regles('<p>Votre code AB-XXXXXX est prêt.</p>'), []);
  assert.deepEqual(regles('<p>XXX à vérifier</p>'), ['brouillon/texte-oublie']);
  assert.deepEqual(regles('<p>Le label « RGE&nbsp;»</p>'), ['typo/espace-insecable']);
  assert.deepEqual(regles('<p>Le label «RGE&nbsp;»</p>'), ['typo/espace-apres-guillemet']);
});

test('formulaires : recherche reconnue par son champ ou son adresse, politique en anglais acceptée', () => {
  assert.deepEqual(regles('<form action="/fr/search"><input type="text" name="mot" title="Mot"></form><form method="post" action="/"><input name="s" title="Mot"></form>'), []);
  const contact = '<form method="post" action="/envoi"><input type="email" name="e" title="E-mail"></form>';
  assert.deepEqual(regles(contact), ['formulaires/donnees-personnelles']);
  assert.deepEqual(regles(`${contact}<a href="/privacy-policy/">Privacy</a>`), []);
});

test('chemins : un dossier voisin au nom proche n’est pas dans le site', () => {
  assert.equal(cheminLocal('../site2/a.jpg', 'index.html', '/tmp/site'), null);
  assert.equal(cheminLocal('a.jpg', 'index.html', '/tmp/site'), path.resolve('/tmp/site/a.jpg'));
});

/** Contrôle un petit site : accueil avec le pied de page donné, et page de mentions légales. */
const siteLegal = (mentions, { pied = '<a href="mentions-legales.html">Mentions légales</a>', langue = 'fr' } = {}) => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-legal-'));
  fs.writeFileSync(path.join(dossier, 'index.html'), page(pied));
  fs.writeFileSync(path.join(dossier, 'mentions-legales.html'), page(mentions).replace('lang="fr"', `lang="${langue}"`).replace('<h1>Titre</h1>', '<h1>Mentions légales</h1>'));
  return controlerDossier(dossier).problemes.map((p) => p.regle).filter((r) => r.startsWith('legal/'));
};
const COMPLET = '<p>Éditeur : Dupont, SIRET 732 829 320 00074. Tél. : 05 45 00 00 00. Hébergeur : OVH. Directeur de la publication : J. Dupont.</p>';

test('mentions légales : les formules courantes sont reconnues', () => {
  assert.deepEqual(siteLegal(COMPLET), []);
  for (const directeur of [
    'Nom du directeur de la rédaction/publication : J. Dupont', 'Directeur de rédaction et de publication : Dupont', 'Directeur/trice de publication : J. Dupont',
    'Direction de la publication : J. Dupont', 'Responsable rédaction et publication : J. Dupont', 'Directrice de publication : J. Dupont',
  ]) assert.deepEqual(siteLegal(COMPLET.replace('Directeur de la publication : J. Dupont', directeur)), [], directeur);
  for (const numero of ['R.C.S. Angoulême 732 829 320', 'immatriculée au Registre du Commerce et des Sociétés', 'N° d’immatriculation : 732829320', 'inscrit au répertoire des métiers', 'immatriculée à la CMA d’Angoulême sous le numéro 732 829 320'])
    assert.deepEqual(siteLegal(COMPLET.replace('SIRET 732 829 320 00074', numero)), [], numero);
  for (const telephone of ['0809 540 040', '+33 (0)5 45 00 00 00', '0033 5 45 00 00 00', '05.45.00.00.00', '05 / 45 / 00 / 00 / 00'.replace(/ /g, '')])
    assert.deepEqual(siteLegal(COMPLET.replace('05 45 00 00 00', telephone)), [], telephone);
  for (const hebergeur of ['<b>Héb</b>ergement : OVH', 'He\u0301bergeur : OVH', 'Le prestataire assurant le stockage direct et permanent est OVH'])
    assert.deepEqual(siteLegal(COMPLET.replace('Hébergeur : OVH', hebergeur)), [], hebergeur);
});

test('mentions légales : page déclarée en anglais par erreur, adresse encodée, autres intitulés', () => {
  assert.deepEqual(siteLegal(COMPLET, { langue: 'en-US' }), []);
  for (const pied of ['<a href="/mentions-l%C3%A9gales">Infos</a>', '<a href="mentions-legales.html">Mention l&eacute;gale</a>', '<a href="/legal">Voir</a>', '<a href="#">Informations légales</a>'])
    assert.ok(!siteLegal(COMPLET, { pied }).includes('legal/mentions-legales'), pied);
});

test('mentions légales : pas de numéro réclamé à une association loi 1901, qui n’est inscrite à aucun registre', () => {
  const sans = COMPLET.replace('SIRET 732 829 320 00074', '');
  assert.deepEqual(siteLegal(sans), ['legal/numero-absent']);
  for (const statut of ['Les Amis du Marais, association loi 1901', 'Association régie par la loi du 1er juillet 1901', 'Les Amis du Marais, RNA : W161001234'])
    assert.deepEqual(siteLegal(`<p>${statut}</p>${sans}`), [], statut);
});

test('mentions légales : un numéro écrit sans son nom, ou caché dans la TVA, n’est pas « absent »', () => {
  const avec = (n) => COMPLET.replace('SIRET 732 829 320 00074', n);
  assert.deepEqual(siteLegal(avec('SARL 73282932000074')), []);
  assert.deepEqual(siteLegal(avec('Durand -73282932000074 -')), []);
  assert.deepEqual(siteLegal(avec('SARL 732 829 320 00074')), []);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-tva-'));
  fs.writeFileSync(path.join(dossier, 'index.html'), page('<a href="mentions-legales.html">Mentions légales</a>'));
  fs.writeFileSync(path.join(dossier, 'mentions-legales.html'), page(avec('TVA : FR 44 732 829 320')).replace('<h1>Titre</h1>', '<h1>Mentions légales</h1>'));
  const tva = controlerDossier(dossier).problemes.filter((p) => p.regle.startsWith('legal/'));
  assert.deepEqual(tva.map((p) => [p.regle, p.niveau]), [['legal/numero-absent', 'info']]);
  assert.match(tva[0].message, /732829320.*numéro de TVA/);
  for (const faux of ['TVA : FR 45 732 829 320', 'réf. 73282932000075', 'IBAN FR76 3000 1007 9412 3456 7890 185'])
    assert.deepEqual(siteLegal(avec(faux)), ['legal/numero-absent'], faux);
});

test('mentions légales : ce qui manque vraiment est toujours signalé', () => {
  assert.deepEqual(siteLegal('<p>Toute publication ou reproduction est interdite.</p>').sort(), ['legal/directeur-publication-absent', 'legal/hebergeur-absent', 'legal/numero-absent', 'legal/telephone-absent']);
});

test('legal/article-perime : la ligne est celle qui cite la loi', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-legal-'));
  const mentions = page(`${COMPLET}\n<p>L’article 6 du RGPD.</p>\n<p>Selon l’article 6 de la loi n° 2004-575.</p>`);
  fs.writeFileSync(path.join(dossier, 'mentions-legales.html'), mentions);
  const p = controlerDossier(dossier).problemes.find((x) => x.regle === 'legal/article-perime');
  assert.equal(p.ligne, mentions.split('\n').findIndex((l) => l.includes('2004-575')) + 1);
});

test('legal/article-perime : l’article 6 de la LCEN a cédé la place à l’article 1-1', () => {
  for (const ancien of ['En vertu de l’article 6 de la loi n° 2004-575 du 21 juin 2004', 'Conformément aux articles 6-III et 19 de la loi n° 2004-575', 'loi pour la confiance dans l’économie numérique, article 6, III'])
    assert.deepEqual(siteLegal(`<p>${ancien}, voici l’éditeur.</p>${COMPLET}`), ['legal/article-perime'], ancien);
  for (const juste of ['En vertu de l’article 1-1 de la loi n° 2004-575 du 21 juin 2004', 'L’hébergeur est responsable selon l’article 6-I-2 de la loi n° 2004-575', 'article 6 du RGPD'])
    assert.deepEqual(siteLegal(`<p>${juste}, voici l’éditeur.</p>${COMPLET}`), [], juste);
});

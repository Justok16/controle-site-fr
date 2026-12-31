// Page « Vérifier ses mentions légales » : ce que le bilan affirme, et ce qu'il se garde d'affirmer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bilanMentions } from '../site/scripts/communs/bilan-mentions.js';
import { aCorriger, bilanEnTexte } from '../site/scripts/communs/points.js';
import { parleDeMentions } from '../site/scripts/communs/lien-mentions.js';
import { moteur } from '../serveur/moteur.js';

const accueil = '<!doctype html><html lang="fr"><body><h1>Durand</h1><a href="mentions-legales.html">Mentions légales</a></body></html>';
const legale = (texte) => `<!doctype html><html lang="fr"><body><h1>Mentions légales</h1><p>${texte}</p></body></html>`;
const COMPLET = 'Durand Menuiserie, SIRET 732 829 320 00074. Tél. 05 45 00 00 00. Directeur de la publication : Camille Durand. Hébergeur : OVH SAS.';
const bilan = (texte, suite = {}) => bilanMentions({ problemes: moteur.controlerMentions(accueil, legale(texte)), texte, ...suite });
const etats = (points) => Object.fromEntries(points.map((p) => [p.nom, p.etat]));
const DURAND = { numero: '73282932000074', trouvee: true, nom: 'DURAND MENUISERIE', active: true };
const OVH = { numero: '42476141900045', trouvee: true, nom: 'OVH', active: true };

test('mentions complètes : tout est en ordre', () => {
  const points = bilan(COMPLET, { entreprises: [DURAND] });
  assert.ok(points.every((p) => p.etat === 'bon'), JSON.stringify(points));
  assert.equal(aCorriger(points), 0);
  assert.match(bilanEnTexte('https://a.fr/', points), /- OK : Hébergeur/);
});

test('mentions presque vides : chaque oubli est nommé une fois', () => {
  const points = bilan('En vertu de l’article 6 de la loi n° 2004-575 du 21 juin 2004, bienvenue sur ce site.');
  assert.deepEqual(etats(points), { 'Directeur de la publication': 'avertissement', Téléphone: 'avertissement', 'Numéro d’inscription': 'avertissement', Hébergeur: 'avertissement', 'Article de loi': 'info' });
  assert.equal(aCorriger(points), 5);
});

test('le numéro de l’hébergeur ne passe pas pour celui du site', () => {
  const points = bilan(COMPLET, { entreprises: [OVH] });
  assert.equal(etats(points)['Numéro d’inscription'], 'avertissement');
  assert.equal(etats(bilan(COMPLET, { entreprises: [DURAND, OVH] }))['Numéro d’inscription'], 'bon');
  assert.equal(etats(bilan(COMPLET, { entreprises: [null, OVH] }))['Numéro d’inscription'], 'bon', 'annuaire muet : on ne conclut pas');
});

test('annuaire : entreprise fermée, inconnue ou silence', () => {
  assert.equal(aCorriger(bilan(COMPLET, { entreprises: [{ ...DURAND, active: false, fermee: '2025-01-31' }] })), 1);
  assert.equal(aCorriger(bilan(COMPLET, { entreprises: [{ numero: DURAND.numero, trouvee: false }] })), 0);
  assert.equal(etats(bilan(COMPLET, { entreprises: [null] }))['Annuaire des entreprises'], 'info');
});

test('numéro mal recopié et site personnel', () => {
  assert.equal(etats(bilan(COMPLET.replace('00074', '00075')))['Chiffres du numéro'], 'alerte');
  const points = bilanMentions({ problemes: [], texte: 'Hébergeur : OVH', professionnel: false });
  assert.deepEqual(points.map((p) => p.nom), ['Hébergeur', 'Article de loi']);
});

test('le lien « Mentions légales » peut mener à autre chose : la page est reconnue avant d’être jugée', () => {
  assert.ok(parleDeMentions('<p>x</p>', 'https://a.fr/mentions-legales'));
  assert.ok(parleDeMentions('<title>Mentions l&eacute;gales - Durand</title>', 'https://a.fr/page?id=4'));
  assert.ok(parleDeMentions('<h2>Mentions&nbsp;légales</h2>', 'https://a.fr/cgu'));
  assert.ok(parleDeMentions('<title>Durand, RGPD</title><p>Directeur de la publication : C. Durand</p>', 'https://a.fr/rgpd'), 'reconnue à son contenu');
  assert.ok(!parleDeMentions('<title>Direction de l’information légale et administrative</title><h1>Accueil</h1>', 'https://b.fr/') );
});

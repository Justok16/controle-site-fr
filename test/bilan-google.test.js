import assert from 'node:assert/strict';
import test from 'node:test';
import { lireRegles } from '../serveur/robots.js';
import { cacheeAGoogle, resumer } from '../site/scripts/communs/resumer.js';
import { enClair } from '../serveur/reseau.js';
import { ASSISTANTS, bilanGoogle, refusGoogle, verdictGoogle } from '../site/scripts/communs/bilan-google.js';

const TEXTE = 'Menuisier à Ruffec : escaliers, fenêtres et portes sur mesure. '.repeat(5);
const page = (chemin = '/', plus = {}) => ({ url: `https://www.a.fr${chemin}`, titre: 'Durand, menuisier à Ruffec', canonique: '', noindex: false, ...plus });
const bilan = ({ pages = [page(), page('/contact'), page('/tarifs')], html = '<p>Bonjour</p>', texte = TEXTE, fin = {}, fermee } = {}) => bilanGoogle({ pages, html, texte, fermee, fin: { robots: 'User-agent: *\nAllow: /', plan: 3, refusees: 0, bloque: false, ...fin } });
const etat = (points, nom) => points.find((p) => p.nom.startsWith(nom))?.etat;

test('bilan Google : un site ouvert n’a rien à corriger, et le bilan le dit point par point', () => {
  const points = bilan();
  assert.ok(points.every((p) => p.etat === 'bon'), JSON.stringify(points.filter((p) => p.etat !== 'bon')));
  assert.equal(verdictGoogle(points), 'Rien n’empêche Google de lire votre site');
  assert.match(points.find((p) => p.nom.startsWith('Consigne')).texte, /Aucune des 3 pages lues/);
  assert.equal(etat(bilan({ fin: { robots: null } }), 'Fichier robots.txt'), 'bon');
});

test('bilan Google : robots.txt se lit pour Googlebot, pas pour notre outil', () => {
  assert.equal(etat(bilan({ fin: { robots: 'User-agent: *\nDisallow: /' } }), 'Fichier robots.txt'), 'alerte');
  // Google a sa propre permission : le reste du monde est dehors, lui non.
  const google = bilan({ fin: { robots: 'User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /' } });
  assert.equal(etat(google, 'Fichier robots.txt'), 'bon');
  assert.equal(etat(google, 'Assistants IA'), 'info');
  assert.match(google[0].texte, /ChatGPT, Claude et Perplexity[\s\S]*leurs réponses/);
  const sansGoogle = bilan({ fin: { robots: 'User-agent: Googlebot\nDisallow: /' } });
  assert.equal(verdictGoogle(sansGoogle), 'Votre site est fermé à Google');
  assert.match(bilan({ fin: { robots: 'User-agent: PerplexityBot\nDisallow: /' } })[0].texte, /recherche de Perplexity\. [\s\S]*ses réponses/);
  assert.equal(lireRegles('User-agent: OAI-SearchBot\nDisallow: /', 'OAI-SearchBot').permis('https://a.fr/'), false);
  assert.equal(ASSISTANTS.length, 3);
  assert.match(bilan({ fin: { refusees: 5 } }).find((p) => p.nom === 'Fichier robots.txt').texte, /5\u00a0autres adresses/);
});

test('bilan Google : noindex, mot de passe, adresse d’origine et titre vide sont signalés', () => {
  assert.equal(etat(bilan({ pages: [page('/', { noindex: true })] }), 'Consigne'), 'alerte');
  assert.equal(etat(bilan({ fermee: true }), 'Consigne'), 'alerte');
  const cachee = bilan({ pages: [page(), page('/panier', { noindex: true })] });
  assert.equal(etat(cachee, 'Consigne'), 'info');
  assert.match(cachee.find((p) => p.nom.startsWith('Consigne')).texte, /Une autre page demande à rester hors de Google\u00a0: «\u00a0\/panier\u00a0»/);
  assert.equal(etat(bilan({ html: '<form><input type="password" name="p"></form>', texte: 'Bientôt disponible' }), 'Ouverture'), 'alerte');
  // Un espace client dans l'en-tête d'une vraie page n'est pas une porte fermée.
  assert.equal(etat(bilan({ html: '<input type="password">', texte: TEXTE.repeat(4) }), 'Ouverture'), 'bon');
  assert.equal(etat(bilan({ texte: '' }), 'Ouverture'), 'info');
  assert.equal(etat(bilan({ pages: [page('/', { canonique: 'https://ancien.fr/' })] }), 'Adresse'), 'avertissement');
  assert.equal(etat(bilan({ pages: [page('/', { canonique: 'https://a.fr/' })] }), 'Adresse'), 'bon');
  assert.equal(etat(bilan({ pages: [page('/', { canonique: 'https://www.a.fr/accueil' })] }), 'Adresse'), 'info');
  const toutes = ['/contact', '/tarifs', '/devis'].map((c) => page(c, { canonique: 'https://www.a.fr/' }));
  assert.match(bilan({ pages: [page(), ...toutes] }).find((p) => p.etat === 'avertissement').texte, /3 pages désignent l’accueil/);
  assert.equal(etat(bilan({ pages: [page('/', { titre: 'Accueil' })] }), 'Titre'), 'avertissement');
  // Le plus grave se lit d'abord.
  assert.deepEqual(bilan({ pages: [page('/', { titre: 'Accueil', noindex: true })], fin: { plan: null } }).slice(0, 3).map((p) => p.etat), ['alerte', 'avertissement', 'info']);
  const deux = bilan({ pages: [page('/', { titre: '', canonique: 'https://ancien.fr/' })] });
  assert.equal(verdictGoogle(deux), 'Google peut lire votre site, 2\u00a0points à corriger');
  assert.equal(etat(bilan({ pages: [page()], fin: { plan: null } }), 'Pages reliées'), 'info');
  assert.equal(etat(bilan({ fin: { plan: null } }), 'Plan'), 'info');
});

test('consigne robots : noindex et none cachent la page à Google, pas les consignes des autres', () => {
  for (const oui of ['noindex', 'NOINDEX, nofollow', 'none', 'googlebot: noindex', 'max-snippet:-1, noindex']) assert.equal(cacheeAGoogle(oui), true, oui);
  for (const non of ['', undefined, 'index, follow', 'max-image-preview:none', 'max-image-preview: none, index', 'bingbot: noindex']) assert.equal(cacheeAGoogle(non), false, String(non));
  assert.equal(resumer('<meta name="googlebot" content="none"><p>Bonjour</p>').noindex, true);
  assert.equal(resumer('<meta name="bingbot" content="noindex"><p>Bonjour</p>').noindex, false);
});

test('bilan Google : un site qui refuse la lecture dit ce que Google y trouve', () => {
  const refus = (code) => refusGoogle(enClair(Object.assign(new Error('refus'), { code })).message).join(' ');
  assert.match(refus(401), /mot de passe[\s\S]*Google s’arrête là aussi/);
  assert.match(refus(503), /indisponible[\s\S]*maintenance/);
  assert.match(refus(403), /erreur 403[\s\S]*Google est peut-être admis/);
  assert.match(refusGoogle('Site introuvable.').join(' '), /^Site introuvable\. Ouvrez votre site/);
});

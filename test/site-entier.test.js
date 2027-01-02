// La relecture d'un site entier, sans réseau : un faux site, un faux annuaire, un faux serveur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moteur } from '../serveur/moteur.js';
import { chercherEntreprise, estHebergeur, numerosDe } from '../serveur/annuaire.js';
import { cle, liensDe } from '../serveur/adresses.js';
import { autreNom, controlerHebergement } from '../serveur/hebergement.js';
import { vitesse } from '../serveur/parcours.js';
import { lireRegles } from '../serveur/robots.js';
import { tropSouvent } from '../serveur/service.js';
import { relireSite } from '../serveur/site.js';
import { EN_LIGNE } from '../site/regles-en-ligne.js';
import { CATALOGUE } from '../src/catalogue.js';
import { creerReleve, fusionner, nomDePage } from '../site/scripts/communs/relire-site.js';
import { enCsv, enTexte } from '../site/scripts/communs/liens-texte.js';
import { phraseEntreprise } from '../site/scripts/communs/entreprise.js';
import { estPageDeMentions } from '../site/scripts/communs/lien-mentions.js';

const BASE = 'https://www.menuiserie-durand.fr';
const MENU = '<nav><a href="/">Accueil</a> <a href="/tarifs">Tarifs</a> <a href="/blog/2024/article">Blog</a> <a href="/disparue">Atelier</a> <a href="/mentions-legales">Mentions légales</a></nav>';
const page = (titre, corps, tete = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titre}</title><meta name="description" content="Menuiserie sur mesure à Ruffec, en Charente : escaliers, portes et fenêtres en bois.">${tete}</head><body>${MENU}<h1>${titre}</h1>${corps}</body></html>`;
const PAGES = {
  '/': page('Menuiserie Durand', '<p>Escaliers en chêne.</p><img src="/photo.jpg" alt="Escalier"><a href="https://www.fournisseur.fr/fini">Notre fournisseur</a><a href="https://disparu.fr/">Notre partenaire</a><a href="https://www.facebook.com/sharer/sharer.php?u=x">Partager</a>'),
  '/tarifs': page('Tarifs', '<p>Lorem ipsum dolor sit amet.</p><script src="http://exemple-cdn.fr/a.js"></script>'),
  '/blog/2024/article': page('Tarifs', '<p>Un article.</p>'),
  '/mentions-legales': page('Mentions légales', '<p>Menuiserie Durand, SIRET 732 829 320 00074. Hébergeur : OVH SAS, SIRET 424 761 419 00045.</p>'),
  '/cachee': page('Page oubliée', '<p>Citée par le plan seulement.</p>'),
};
const PLAN = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${BASE}/</loc></url><url><loc>${BASE}/cachee</loc></url><url><loc>${BASE}/supprimee</loc></url></urlset>`;
const erreur = (code) => Object.assign(new Error(`Le site a répondu par une erreur (${code}).`), { code });

function fauxSite({ pages = PAGES, robots = null, plan = PLAN, entreprises = {}, tout404 = false } = {}) {
  const journal = [];
  const outils = {
    adresseSure: async (a) => new URL(/^https?:/.test(a) ? a : `https://${a}`),
    telecharger: async (url, { html = true } = {}) => {
      journal.push(url.pathname);
      if (!html) { if (url.pathname === '/sitemap.xml' && plan) return { texte: plan, url: url.href }; throw erreur(404); }
      const texte = pages[url.pathname];
      if (!texte || (tout404 && journal.filter((x) => x !== '/sitemap.xml').length > 1)) throw erreur(404);
      return { url: url.href, texte, entetes: {}, duree: 80 };
    },
    interroger: async (adresse) => {
      const url = new URL(adresse);
      if (url.hostname === 'disparu.fr') throw Object.assign(new Error('Site introuvable'), { inconnu: true });
      if (url.hostname === 'exemple-cdn.fr') return { code: 404, taille: 0 };
      if (url.hostname === 'www.fournisseur.fr') return { code: 410, taille: 0 };
      if (url.pathname === '/photo.jpg') return { code: tout404 ? 404 : 200, taille: 900_000 };
      return { code: pages[url.pathname] && !tout404 ? 200 : 404, taille: 0 };
    },
    lireRobots: async () => robots,
    controlerHebergement: async () => ({ constats: [], vus: ['Une page inexistante répond bien par une erreur 404'] }),
    chercherEntreprise: async (n) => entreprises[n] ?? { numero: n, trouvee: true, nom: n.startsWith('424') ? 'OVH' : 'MENUISERIE DURAND', active: true, etablissementFerme: null },
  };
  return { outils, journal };
}
async function relire(options, demande = 'www.menuiserie-durand.fr') {
  const { outils, journal } = fauxSite(options);
  const evenements = [];
  const releve = creerReleve(moteur);
  await relireSite(demande, async (e) => { evenements.push(e); releve.recevoir(e); }, { outils, ...options?.limites });
  return { evenements, journal, releve, rapport: () => releve.rapport(), constats: evenements.filter((e) => e.type === 'constat'), fin: evenements.at(-1) };
}

test('« index.html » et « / » sont la même page : lue une fois, comptée une fois, ses fautes aussi', async () => {
  const menu = '<nav><a href="/index.html">Accueil</a> <a href="/tarifs">Tarifs</a> <a href="/blog/index.php">Blog</a> <a href="/blog/">Le blog</a></nav>';
  const faite = (titre, corps) => page(titre, corps).replace(MENU, menu);
  const accueil = faite('Accueil', '<p>Lorem ipsum dolor sit amet.</p><a href="/perdue">Atelier</a>');
  const pages = { '/': accueil, '/index.html': accueil, '/tarifs': faite('Tarifs', '<p>Nos prix.</p>'), '/blog/': faite('Blog', '<p>Le chantier du mois.</p>'), '/blog/index.php': faite('Archives', '<p>Une autre page, malgré son nom.</p>') };
  const { evenements, fin, constats, rapport } = await relire({ pages, plan: null });
  assert.deepEqual(evenements.filter((e) => e.type === 'page').map((e) => new URL(e.url).pathname).sort(), ['/', '/blog/', '/blog/index.php', '/tarifs']);
  assert.deepEqual([fin.pages, fin.connues], [4, 5], 'quatre pages, et le lien cassé');
  assert.equal(constats.find((c) => c.adresse.endsWith('/perdue')).fois, 1);
  assert.equal(constats.some((c) => c.adresse?.endsWith('index.html')), false, 'le lien vers index.html marche');
  assert.equal(rapport().problemes.filter((p) => p.regle === 'brouillon/texte-oublie').length, 1);
  // Et si l'adresse donnée finit par index.html, l'accueil n'est pas lu deux fois non plus.
  const autre = await relire({ pages, plan: null }, 'www.menuiserie-durand.fr/index.html');
  assert.equal(autre.fin.pages, 4);
});

test('site entier : toutes les pages, trouvées par les liens et par le plan', async () => {
  const { evenements, fin, constats, rapport } = await relire();
  assert.equal(evenements[0].type, 'depart');
  assert.deepEqual(evenements.filter((e) => e.type === 'page').map((e) => new URL(e.url).pathname).sort(), ['/', '/blog/2024/article', '/cachee', '/mentions-legales', '/tarifs']);
  assert.deepEqual([fin.type, fin.pages, fin.complet, fin.interrompu, fin.bloque], ['fin', 5, true, false, false]);
  assert.deepEqual(constats.map((c) => [c.regle, c.code, c.externe]).sort(), [
    ['images/poids', undefined, false], ['liens/externe-injoignable', 0, true], ['liens/externe-introuvable', 404, true], ['liens/externe-introuvable', 410, true], ['liens/page-introuvable', 404, false], ['referencement/plan-page-introuvable', 404, false],
  ]);
  assert.match(constats.find((c) => c.code === 404 && c.externe).message, /^Fichier pris sur un autre site, disparu/);
  const casse = constats.find((c) => c.regle === 'liens/page-introuvable');
  assert.equal(casse.citations.length, 5, 'le menu est sur cinq pages');
  assert.equal(casse.citations[0].texte, 'Atelier');

  const r = rapport();
  assert.equal(r.problemes.filter((p) => p.regle === 'liens/page-introuvable').length, 1, 'une seule correction, cinq endroits');
  assert.equal(r.problemes.find((p) => p.regle === 'liens/page-introuvable').endroits.length, 5);
  assert.equal(r.problemes.find((p) => p.regle === 'page/titre-en-double').endroits.length, 2);
  assert.equal(r.problemes.find((p) => p.regle === 'en-ligne/description-en-double').endroits.length, 5);
  assert.match(r.problemes.find((p) => p.regle === 'brouillon/texte-oublie').fichier, /\/tarifs$/);
  assert.equal(r.problemes.find((p) => p.regle === 'en-ligne/contenu-mixte').extrait, 'http://exemple-cdn.fr/a.js');
  assert.ok(r.problemes.some((p) => p.regle.startsWith('legal/') && /mentions-legales$/.test(p.fichier)));
  assert.ok(r.problemes.every((p) => CATALOGUE[p.regle] || EN_LIGNE[p.regle]), 'chaque problème a sa fiche');
  assert.ok(r.vus.includes('SIRET de MENUISERIE DURAND : entreprise en activité'));
  assert.ok(!r.vus.some((v) => /OVH/.test(v)), 'l’hébergeur n’est pas l’entreprise du site');
  assert.match(r.note, /^5\u00a0pages relues, \d+\u00a0liens vérifiés, serveur contrôlé, en\u00a0\d+\u00a0s\.$/);
});

test('site entier : robots.txt respecté, pages et liens limités', async () => {
  const prive = await relire({ robots: 'User-agent: *\nDisallow: /tarifs\n' });
  assert.ok(!prive.journal.includes('/tarifs'));
  assert.equal(prive.fin.refusees, 1);
  const ferme = await relire({ robots: 'User-agent: *\nDisallow: /\n' });
  assert.equal(ferme.fin.bloque, true);
  assert.equal(ferme.fin.pages, 1);
  assert.equal(ferme.rapport().problemes.filter((p) => p.regle === 'referencement/robots-bloque-tout').length, 1);
  // Page « absent de Google » : aucun lien n'est ouvert, mais le plan et robots.txt sont là.
  const sansLiens = await relire({ limites: { liens: 0 } });
  assert.equal(sansLiens.constats.length, 0);
  assert.equal(sansLiens.fin.plan, 3);
  const court = await relire({ limites: { pages: 2, liens: 3 } });
  assert.deepEqual([court.fin.pages, court.fin.complet], [2, false]);
  assert.ok(court.fin.liens.verifies <= 3);
  assert.match(court.rapport().note, /2\u00a0pages relues sur \d+ trouvées/);
});

test('site entier : un site qui répond 404 aux robots n’est pas accusé', async () => {
  const beaucoup = { ...PAGES, '/': PAGES['/'].replace('</body>', `${Array.from({ length: 12 }, (_, i) => `<a href="/p${i}">p${i}</a>`).join('')}</body>`) };
  const { constats } = await relire({ tout404: true, pages: beaucoup });
  assert.deepEqual(constats.filter((c) => !c.externe), []);
});

test('site entier : accueil caché à Google, entreprise fermée, ancien local', async () => {
  const cache = await relire({ pages: { ...PAGES, '/': page('Menuiserie Durand', '<p>Bois.</p>', '<meta name="robots" content="noindex">') }, entreprises: { 73282932000074: { numero: '73282932000074', trouvee: true, nom: 'MENUISERIE DURAND', active: false, fermee: '2025-03-31' } } });
  const regles = new Map(cache.rapport().problemes.map((p) => [p.regle, p]));
  assert.equal(regles.get('en-ligne/accueil-noindex').niveau, 'alerte');
  assert.match(regles.get('en-ligne/entreprise-fermee').message, /fermée depuis le 31 mars 2025/);
  assert.match(regles.get('en-ligne/entreprise-fermee').fichier, /mentions-legales$/);
  const demenage = await relire({ entreprises: { 73282932000074: { numero: '73282932000074', trouvee: true, nom: 'MENUISERIE DURAND', active: true, etablissementFerme: '2024-06-01', siege: '73282932000082' } } });
  assert.match(demenage.rapport().problemes.find((p) => p.regle === 'en-ligne/entreprise-fermee').message, /ancien local .* 1er juin 2024/);
});

test('site entier : arrêt demandé, première page absente', async () => {
  const arret = new AbortController();
  const { outils } = fauxSite();
  const recus = [];
  await relireSite('www.menuiserie-durand.fr', async (e) => { recus.push(e.type); if (e.type === 'page') arret.abort(); }, { outils, signal: arret.signal });
  assert.equal(recus.at(-1), 'fin');
  assert.ok(recus.filter((t) => t === 'page').length <= 2);
  await assert.rejects(relireSite('www.menuiserie-durand.fr/rien', () => {}, { outils }), /erreur \(404\)/);
});

test('adresses : une même page n’a qu’une clé, les boutons de partage sont laissés', () => {
  assert.equal(cle('https://www.durand.fr/tarifs/?utm_source=x#prix'), cle('http://durand.fr/tarifs'));
  assert.notEqual(cle('https://durand.fr/?page_id=2'), cle('https://durand.fr/?page_id=3'));
  const liens = liensDe('<base href="/dossier/"><a href="a">A</a><a href="mailto:x@y.fr">M</a><a href="https://twitter.com/intent/tweet?x">T</a><a href="/doc.pdf">PDF</a>', `${BASE}/`);
  assert.deepEqual(liens.map((l) => [l.adresse, l.page]), [[`${BASE}/dossier/a`, true], [`${BASE}/doc.pdf`, false]]);
  assert.equal(nomDePage(`${BASE}/`), 'Accueil');
  assert.equal(nomDePage(`${BASE}/r%C3%A9alisations?p=2`), '/réalisations?p=2');
});

test('robots.txt : notre nom d’abord, règle la plus longue, jokers, plans', () => {
  const { permis, plans } = lireRegles('User-agent: *\nDisallow: /\n\nUser-agent: Controle-Site-FR\nDisallow: /prive/\nAllow: /prive/public\nDisallow: /*.pdf$ # documents\nSitemap: https://a.fr/plan.xml');
  const p = (c) => permis(`https://a.fr${c}`);
  assert.deepEqual([p('/'), p('/prive/x'), p('/prive/public/y'), p('/doc.pdf'), p('/doc.pdf?x=1')], [true, false, true, false, true]);
  assert.deepEqual(plans, ['https://a.fr/plan.xml']);
  assert.equal(lireRegles(null).permis('https://a.fr/x'), true);
  assert.equal(lireRegles('User-agent: a\nUser-agent: *\nDisallow: /x').permis('https://a.fr/x'), false);
  const debut = Date.now();
  lireRegles(`User-agent: *\nDisallow: /${'*a'.repeat(5000)}$`).permis(`https://a.fr/${'a'.repeat(5000)}`);
  assert.ok(Date.now() - debut < 500, 'un motif piégé ne bloque rien');
});

test('annuaire : numéros lus dans un texte, entreprise trouvée, fermée, inconnue, annuaire en panne', async () => {
  assert.deepEqual(numerosDe('SIRET : 732 829 320 00074, SIREN 732829320. RCS Angoulême 424 761 419. SIRET 732 829 320 00075'), ['73282932000074', '424761419']);
  assert.ok(estHebergeur('OVH') && !estHebergeur('MENUISERIE FREEMAN'));
  const repond = (corps, ok = true) => ({ appeler: async () => ({ ok, json: async () => corps }) });
  const fiche = { siren: '732829320', nom_raison_sociale: 'DURAND', etat_administratif: 'A', siege: { siret: '73282932000082', adresse: '1 RUE X' }, matching_etablissements: [{ siret: '73282932000074', etat_administratif: 'F', date_fermeture: '2024-06-01', adresse: '2 RUE Y' }] };
  assert.deepEqual(await chercherEntreprise('732 829 320 00074', repond({ results: [fiche] })), { numero: '73282932000074', trouvee: true, nom: 'DURAND', active: true, fermee: null, siege: '73282932000082', adresse: '2 RUE Y', etablissementFerme: '2024-06-01' });
  assert.deepEqual(await chercherEntreprise('732829320', repond({ results: [{ ...fiche, siren: '111111111' }] })), { numero: '732829320', trouvee: false });
  assert.equal(await chercherEntreprise('732829320', repond({}, false)), null);
  assert.equal(await chercherEntreprise('732829321', { appeler: () => assert.fail('un numéro faux ne part pas') }), null);
  assert.match(phraseEntreprise({ trouvee: true, nom: 'DURAND', active: true, etablissementFerme: '2024-06-01', siege: '73282932000082' }), /ancien local, fermé le 1er juin 2024\. SIRET du siège actuel : 732 829 320 00082\./);
  assert.match(phraseEntreprise({ trouvee: true, nom: 'DURAND', active: false, fermee: '2025-03-31' }), /entreprise fermée le 31 mars 2025/);
  assert.match(phraseEntreprise({ trouvee: false }), /ne connaît pas ce numéro/);
});

test('hébergement : https, www, page 404, certificat, PHP, en-têtes', async () => {
  const maintenant = Date.parse('2026-12-29T12:00:00Z');
  const outils = (reponses, fin = '2027-03-01T00:00:00Z') => ({
    adresseSure: async (a) => new URL(a),
    demander: async (url) => { const r = reponses(new URL(url)); if (r instanceof Error) throw r; return r; },
    certificat: async () => ({ debut: '2026-12-01T00:00:00Z', fin }),
  });
  const grande = `<html>${'x'.repeat(30_000)}`;
  const mauvais = await controlerHebergement({ url: `${BASE}/`, texte: grande, entetes: { 'x-powered-by': 'PHP/7.4.33' } }, { maintenant, outils: outils((u) => (u.hostname === 'menuiserie-durand.fr' ? Object.assign(new Error('x'), { inconnu: true }) : { code: 200 }), '2027-01-02T00:00:00Z') });
  assert.deepEqual(mauvais.constats.map((c) => c.regle).sort(), ['en-ligne/certificat-bientot-expire', 'en-ligne/compression', 'en-ligne/entetes-securite', 'en-ligne/fausse-404', 'en-ligne/http-sans-redirection', 'en-ligne/php-perime', 'en-ligne/www-sans-reponse']);
  assert.match(mauvais.constats.find((c) => c.regle === 'en-ligne/php-perime').message, /PHP 7\.4.*28 novembre 2022/);
  const bon = await controlerHebergement({ url: `${BASE}/`, texte: grande, entetes: { 'content-encoding': 'br', 'strict-transport-security': 'max-age=1', 'x-content-type-options': 'nosniff', 'content-security-policy': "frame-ancestors 'none'", 'x-powered-by': 'PHP/8.4.1' } }, { maintenant, outils: outils((u) => (u.protocol === 'http:' || u.hostname === 'menuiserie-durand.fr' ? { code: 301, suite: `${BASE}${u.pathname}` } : { code: u.pathname === '/' ? 200 : 404 })) });
  assert.deepEqual(bon.constats, []);
  assert.equal(bon.vus.length, 6);
  const http = await controlerHebergement({ url: 'http://www.vieux.fr/', texte: '', entetes: {} }, { maintenant, outils: outils(() => ({ code: 404 })) });
  assert.deepEqual(http.constats.map((c) => c.regle), ['en-ligne/https-absent']);
  // Une panne n'accuse personne.
  const panne = await controlerHebergement({ url: `${BASE}/`, texte: '', entetes: {} }, { maintenant, outils: { adresseSure: async (a) => new URL(a), demander: async () => { throw new Error('délai'); }, certificat: async () => null } });
  assert.deepEqual(panne.constats.map((c) => c.regle), ['en-ligne/entetes-securite']);
  assert.deepEqual([autreNom('www.a.fr'), autreNom('a.fr'), autreNom('boutique.a.fr'), autreNom('mon-asso.asso.fr')], ['a.fr', 'www.a.fr', null, 'www.mon-asso.asso.fr']);
  assert.equal(vitesse([100, 5000, 2000, 2100]).constats[0].regle, 'en-ligne/serveur-lent');
  assert.deepEqual(vitesse([5000]), { constats: [], vus: [] });
});

test('un même site n’est pas relu plus de quatre fois par minute', () => {
  const t = 1_000_000;
  for (let i = 0; i < 4; i++) assert.equal(tropSouvent('https://www.lent.fr/a', t + i), false);
  assert.equal(tropSouvent('lent.fr', t + 5), true);
  assert.equal(tropSouvent('autre.fr', t + 5), false);
  assert.equal(tropSouvent('lent.fr', t + 60_010), false);
});

test('rapport : endroits réunis, tableau sans formule cachée', () => {
  const p = { regle: 'a', niveau: 'alerte', message: 'm', extrait: 'x' };
  assert.equal(fusionner([{ ...p, fichier: '1', ligne: 3 }, { ...p, fichier: '2', ligne: 3 }, { ...p, fichier: '2', ligne: 3 }])[0].endroits.length, 2);
  const casses = [{ adresse: 'https://a.fr/x', code: 404, citations: [{ page: 'https://a.fr/', texte: '=HYPERLINK("http://mal")', ligne: 4 }] }, { adresse: 'https://b.fr/', code: 0, citations: [{ page: 'https://a.fr/', texte: '', ligne: 5 }] }];
  const csv = enCsv(casses);
  assert.ok(csv.startsWith('\ufeff"Lien cassé";"Erreur"'));
  assert.ok(csv.includes('"\'=HYPERLINK(""http://mal"")"'));
  assert.equal(csv.trim().split('\r\n').length, 3);
  assert.match(enTexte(casses), /^Erreur 404 : https:\/\/a\.fr\/x\n {2}- https:\/\/a\.fr\/ .*\n\nSite disparu : https:\/\/b\.fr\//);
});

test('mentions légales : la vraie page passe avant un guide ou un générateur qui en parle', () => {
  const lien = (...liens) => moteur.lienMentions(liens.map(([href, texte]) => `<a href="${href}">${texte}</a>`).join(' '), 'https://a.fr/');
  assert.equal(lien(['generateur-mentions-legales', 'Mentions légales'], ['mentions-legales', 'Mentions légales']), 'https://a.fr/mentions-legales');
  assert.equal(lien(['/blog/mentions-legales-obligatoires', 'Notre guide'], ['/fr/informations-legales.php', 'Infos']), 'https://a.fr/fr/informations-legales.php');
  assert.equal(lien(['/a-propos', 'Mentions légales']), 'https://a.fr/a-propos');
  assert.equal(lien(['/mentions-legales-et-confidentialite', 'Infos'], ['/contact', 'Contact']), 'https://a.fr/mentions-legales-et-confidentialite');
  assert.equal(lien(['/contact', 'Contact']), null);
  for (const oui of ['/mentions-legales', '/mentions-l%C3%A9gales/', '/legal', '/legal-notice.html', '/mentions_legales.php']) assert.ok(estPageDeMentions(decodeURIComponent(oui)), oui);
  for (const non of ['/generateur-mentions-legales', '/mentions-legales-obligatoires', '/paralegal', '/legal/cookies']) assert.ok(!estPageDeMentions(non), non);
});

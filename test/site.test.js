// Le site public se contrôle lui-même : il est construit dans un dossier temporaire, puis relu par l'outil.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';
import { CATALOGUE, controlerDossier } from '../src/index.js';
import { ancre, URL_DOC } from '../src/catalogue.js';
import { siretValide, sirenValide } from '../src/regles/legal.js';
import { construire, motsEntiers } from '../site/construire.js';
import { A_LA_MAIN, RGAA, VUS } from '../site/accessibilite.js';
import { EXPLICATIONS } from '../site/explications.js';
import { EN_LIGNE, EXPLICATIONS_EN_LIGNE } from '../site/regles-en-ligne.js';
import { FAMILLES } from '../site/familles.js';
import { enClair, SITE } from '../site/gabarit.js';
import { FIL, HUB, NOUVEAUTES } from '../site/nouveautes.js';
import { EXEMPLES } from '../site/dynamiques/exemples-mentions.js';
import { LIEUX, USAGES, MESSAGERIES, MESURES, SERVICES, TRANSFERTS, confidentialite, enHtml as politiqueEnHtml, enTexte as politiqueEnTexte, phraseHtml } from '../site/scripts/communs/confidentialite.js';
import { REGLES_AIDEES, remedes } from '../site/scripts/communs/remedes.js';
import { enHtml, mentions } from '../site/scripts/communs/mentions.js';
import { morceaux } from '../site/scripts/communs/texte.js';
import { empreinteCopie, empreinteImage, nomImage } from '../scripts/apercus.mjs';
import { COPIES } from '../site/vitrine.js';

const racine = fileURLToPath(new URL('../', import.meta.url));
const lire = (...p) => fs.readFileSync(path.join(racine, ...p), 'utf8');
let sortie, site;
const html = new Map();

before(async () => {
  sortie = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  site = await construire(sortie);
  for (const f of [...site.pages.map((p) => p.chemin), 'mentions-legales.html', '404.html']) html.set(f, fs.readFileSync(path.join(sortie, f), 'utf8'));
});
after(() => fs.rmSync(sortie, { recursive: true, force: true }));

test('site : la page « Presse » annonce les vrais films, et chaque fichier à télécharger existe', () => {
  const fiche = JSON.parse(fs.readFileSync(new URL('../site/film.json', import.meta.url), 'utf8'));
  for (const format of ['large', 'haut']) assert.equal(fs.statSync(path.join(sortie, 'medias', `controle-site-fr-${format}.mp4`)).size, fiche[format].octets, `film ${format} : relancer scripts/film.mjs`);
  const fichiers = [...fs.readFileSync(path.join(sortie, 'presse.html'), 'utf8').matchAll(/(?:href|src|poster)="(medias\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(fichiers.length > 8);
  for (const f of fichiers) assert.ok(fs.existsSync(path.join(sortie, f)), f);
});

test('site : une page et un dossier ne portent jamais le même nom', () => {
  // « /presse » doit ouvrir presse.html : un dossier presse/ à côté rendrait la réponse de l'hébergeur incertaine.
  for (const f of fs.readdirSync(sortie).filter((x) => x.endsWith('.html'))) assert.ok(!fs.existsSync(path.join(sortie, f.slice(0, -5))), f);
});

test('site : aucun problème selon notre propre outil', () => {
  const { problemes, pages } = controlerDossier(sortie, JSON.parse(fs.readFileSync(path.join(sortie, '.controle-site-fr.json'), 'utf8')));
  assert.ok(pages.length >= 17, `${pages.length} pages`);
  assert.deepEqual(problemes.map((p) => `${p.fichier}:${p.ligne} ${p.regle} ${p.extrait || ''}`), []);
});

test('site : preuves de propriété Google gardées sur l’accueil et à la racine', () => {
  assert.match(html.get('index.html'), /<meta name="google-site-verification" content="[\w-]{43}">/);
  assert.match(fs.readFileSync(path.join(sortie, 'google360237d9edfa9282.html'), 'utf8'), /^google-site-verification: google360237d9edfa9282\.html/);
});

test('site : titres et descriptions uniques, à la bonne longueur', () => {
  const titres = new Set(), descriptions = new Set();
  for (const { chemin } of site.pages) {
    const page = parse(html.get(chemin));
    const titre = page.querySelector('title').textContent;
    const description = page.querySelector('meta[name=description]').getAttribute('content');
    assert.ok(titre.length >= 15 && titre.length <= 65, `${chemin} : titre de ${titre.length} caractères`);
    assert.ok(description.length >= 70 && description.length <= 165, `${chemin} : description de ${description.length} caractères`);
    assert.equal(page.querySelectorAll('h1').length, 1, chemin);
    titres.add(titre);
    descriptions.add(description);
  }
  assert.equal(titres.size, site.pages.length);
  assert.equal(descriptions.size, site.pages.length);
});

test('site : chaque nouvelle page est annoncée, et le fil se lit', () => {
  const jours = NOUVEAUTES.map((n) => n.date);
  assert.deepEqual(jours, [...jours].sort().reverse(), 'les plus récentes d’abord');
  const plan = new Map([...fs.readFileSync(path.join(sortie, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)/g)].map(([, adresse, jour]) => [adresse, jour]));
  const annoncees = new Set(NOUVEAUTES.map((n) => n.page));
  // Avant le 30 décembre 2026, le site n'avait pas de fil : ces pages-là n'y sont pas toutes.
  for (const { chemin, publie } of site.pages) if (publie > '2026-12-30' && chemin !== 'nouveautes.html') assert.ok(annoncees.has(chemin), `${chemin} : ajoutez sa ligne dans site/nouveautes.js`);
  const fil = fs.readFileSync(path.join(sortie, FIL), 'utf8');
  const entrees = fil.split('<entry').slice(1);
  assert.equal(entrees.length, NOUVEAUTES.length);
  assert.equal(new Set(entrees.map((e) => /<id>([^<]+)/.exec(e)[1])).size, NOUVEAUTES.length, 'un identifiant par nouveauté');
  for (const [i, e] of entrees.entries()) {
    const adresse = /<link href="([^"]+)"/.exec(e)[1];
    assert.ok(plan.has(adresse), `${adresse} : absente du plan du site`);
    assert.ok(plan.get(adresse) >= NOUVEAUTES[i].date, `${adresse} : sa date de modification est plus ancienne que la nouveauté`);
  }
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|#160;)/.test(fil) && !/\{\{|undefined/.test(fil), 'fil bien formé');
  assert.ok(fil.includes(`<link rel="hub" href="${HUB}"/>`) && fil.includes(`<link rel="self" type="application/atom+xml" href="${SITE}${FIL}"/>`));
  assert.ok(fs.readFileSync(path.join(sortie, 'robots.txt'), 'utf8').includes(`Sitemap: ${SITE}${FIL}`), 'Google trouve le fil');
  assert.ok(html.get('index.html').includes(`type="application/atom+xml" title="Nouveautés" href="${SITE}${FIL}"`));
});

test('site : un nombre à milliers ne se coupe pas en fin de ligne', () => {
  for (const [f, code] of html) {
    const page = parse(code);
    if (page.querySelector('html').getAttribute('lang') !== 'fr') continue;
    for (const e of page.querySelectorAll('main pre, main code, main [data-controle], main .apercu')) e.remove();
    const coupables = page.querySelector('main').textContent.match(/(?<![\d\u00a0\u202f ])[1-9]\d{0,2}(?: \d{3})+(?! ?\d)[^.]{0,20}/g) || [];
    assert.deepEqual(coupables, [], f);
  }
});

test('site : aucun {{texte}} oublié, aucun script ni style en ligne (la politique de sécurité les bloque)', () => {
  for (const [f, code] of html) {
    assert.doesNotMatch(code, /\{\{\w+\}\}|undefined|\bNaN\b/, f);
    assert.doesNotMatch(code, /\sstyle="|<style|\son[a-z]+="/, f);
    for (const s of parse(code).querySelectorAll('script')) assert.ok(s.getAttribute('src') || s.getAttribute('type') === 'application/ld+json', f);
  }
});

test('site : nombres écrits à l’anglaise dans les pages anglaises', () => {
  for (const [f, code] of html) if (f.startsWith('en/')) assert.doesNotMatch(parse(code).querySelector('body').textContent, /\d[ \u00a0\u202f]\d{3}\b/, f);
});

test('site : données structurées valides, identités cohérentes', () => {
  for (const { chemin, url } of site.pages) {
    for (const [, json] of html.get(chemin).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotMatch(json, /&[a-z]+;|&#\d+;/, `${chemin} : entité HTML dans le JSON-LD (Google ne la décode pas)`);
    const graphe = parse(html.get(chemin)).querySelectorAll('script[type="application/ld+json"]').flatMap((s) => JSON.parse(s.textContent)['@graph']);
    assert.ok(graphe.length, chemin);
    for (const noeud of graphe) {
      assert.ok(noeud['@type'], chemin);
      if (noeud['@type'] === 'Article') assert.ok(noeud.headline && noeud.datePublished <= noeud.dateModified && noeud.mainEntityOfPage === url, chemin);
      if (noeud['@type'] === 'BreadcrumbList') assert.equal(noeud.itemListElement.at(-1).item, url);
    }
  }
});

test('site : plan du site, adresses canoniques et langues réciproques', () => {
  const plan = fs.readFileSync(path.join(sortie, 'sitemap.xml'), 'utf8');
  const langues = new Map();
  for (const { chemin, url } of site.pages) {
    assert.ok(plan.includes(`<loc>${url}</loc>`), chemin);
    const page = parse(html.get(chemin));
    assert.equal(page.querySelector('link[rel=canonical]').getAttribute('href'), url);
    langues.set(url, page.querySelectorAll('link[rel=alternate][hreflang]').map((l) => l.getAttribute('href')));
  }
  assert.equal((plan.match(/<loc>/g) || []).length, site.pages.length);
  for (const [url, autres] of langues) for (const a of autres) assert.ok(langues.get(a)?.includes(url), `${url} et ${a}`);
  assert.equal(langues.get(`${SITE}de/widerrufsbutton-pruefen`).length, 5, 'quatre langues, et celle par défaut');
});

test('site : une page parle une seule langue, et tout ce que l’on y touche existe', () => {
  const ETRANGERS = { es: /\b(?:the|and|your|und|der|nicht|les|vous|avec|pour|dans)\b/, de: /\b(?:the|your|and|para|los|usted|les|vous|avec|pour|dans)\b/ };
  for (const [langue, motif] of Object.entries(ETRANGERS)) {
    const pages = site.pages.filter((p) => p.chemin.startsWith(`${langue}/`));
    assert.ok(pages.length, langue);
    for (const { chemin } of pages) {
      const page = parse(html.get(chemin));
      assert.equal(page.querySelector('html').getAttribute('lang'), langue);
      for (const e of page.querySelectorAll('.langue.tiroir ul, pre, script')) e.remove();
      assert.doesNotMatch(page.querySelector('body').textContent, motif, chemin);
      const ids = new Set(page.querySelectorAll('[id]').map((e) => e.getAttribute('id')));
      for (const a of page.querySelectorAll('a[href^="#"]')) assert.ok(ids.has(a.getAttribute('href').slice(1)), `${chemin} : ${a.getAttribute('href')}`);
      for (const id of ['formulaire', 'url', 'lancer', 'resultat', 'annonce', 'demonstration', 'vers-renoncer', 'd-nom', 'd-commande', 'd-courriel', 'd-confirmer', 'd-accuse', { es: 'copiar', de: 'muster' }[langue]]) assert.ok(ids.has(id), `${chemin} : #${id} manque au script`);
    }
  }
});

test('site : « 1er janvier », pas « 1 janvier »', () => {
  assert.deepEqual([enClair('2027-01-01'), enClair('2027-01-11'), enClair('2027-01-01', 'en')], ['1er\u00a0janvier\u00a02027', '11\u00a0janvier\u00a02027', '1\u00a0January\u00a02027']);
  assert.deepEqual([enClair('2027-01-25', 'es'), enClair('2027-01-25', 'de')], ['25\u00a0de\u00a0enero\u00a0de\u00a02027', '25.\u00a0Januar\u00a02027']);
});

test('site : une image de partage à jour par page (sinon : node scripts/apercus.mjs)', () => {
  const empreintes = JSON.parse(lire('site', 'apercus.json'));
  for (const page of site.pages) {
    const image = path.join(sortie, 'apercus', `${nomImage(page.chemin)}.png`);
    assert.ok(fs.existsSync(image), image);
    assert.ok(parse(html.get(page.chemin)).querySelector('meta[property="og:image"]').getAttribute('content').endsWith(`/apercus/${nomImage(page.chemin)}.png`));
    assert.equal(empreintes[page.chemin], empreinteImage(page), page.chemin);
  }
  // L'accueil montre une photo du vrai rapport : elle suit le code qui la dessine.
  assert.equal(empreintes.copie, empreinteCopie(), 'photo du rapport en retard');
  for (const { fichier } of COPIES) assert.ok(fs.existsSync(path.join(sortie, 'apercus', fichier)), fichier);
});

test('règles : chacune est expliquée, rangée dans une famille, et a son ancre sur le site', () => {
  assert.equal(URL_DOC, `${SITE}regles`);
  assert.deepEqual(Object.keys(EXPLICATIONS).sort(), Object.keys(CATALOGUE).sort());
  assert.deepEqual(Object.keys(EXPLICATIONS_EN_LIGNE).sort(), Object.keys(EN_LIGNE).sort());
  const toutes = [...Object.keys(CATALOGUE), ...Object.keys(EN_LIGNE)];
  for (const fichier of ['regles.html', 'en/rules.html']) {
    const ids = new Set(parse(html.get(fichier)).querySelectorAll('[id]').map((e) => e.getAttribute('id')));
    for (const id of toutes) assert.ok(ids.has(ancre(id)), `${fichier}#${ancre(id)}`);
  }
  const familles = new Set(FAMILLES.map((f) => f.id));
  for (const id of toutes) assert.ok(familles.has(id.split('/')[0]), id);
});

test('nombre de règles : le même partout', () => {
  const n = Object.keys(CATALOGUE).length;
  for (const f of ['README.md', 'README.en.md']) for (const [tout, x] of lire(f).matchAll(/(\d+) (?:règles|rules)\b/g)) assert.equal(Number(x), n, `${f} : ${tout}`);
  for (const f of ['llms.txt', 'llms-full.txt', 'regles.html']) assert.match(fs.readFileSync(path.join(sortie, f), 'utf8'), new RegExp(`${n}[ \u00a0](règles|rules)`), f);
  // En ligne, s'ajoutent les contrôles du serveur.
  const tous = n + Object.keys(EN_LIGNE).length;
  for (const f of ['llms.txt', 'llms-full.txt', 'index.html', 'en/index.html', 'regles.html', 'en/rules.html']) assert.match(fs.readFileSync(path.join(sortie, f), 'utf8'), new RegExp(`${tous}[ \u00a0](points|contrôles|checks)`), f);
});

test('étude : aucun nom de site, et des totaux qui se tiennent', () => {
  const { etude: e } = site.infos;
  assert.equal(e.lus - e.ecartes.attenteOuVide - e.ecartes.etrangers - e.ecartes.casino, e.analyses);
  assert.ok(Object.values(e.sitesParRegle).every((x) => x <= e.analyses));
  const csv = fs.readFileSync(path.join(sortie, 'etude-sites-artisans.csv'), 'utf8');
  assert.ok(csv.startsWith('\ufeff'));
  assert.doesNotMatch(csv, /\bwww\.|\w\.(?:fr|com|net|eu)\b/);
});

test('site : les mots du bouton de rétractation en un fichier, complet et daté', () => {
  const d = JSON.parse(fs.readFileSync(path.join(sortie, 'en/eu-withdrawal-button.json'), 'utf8'));
  assert.equal(d.wording.length, 25);
  for (const m of d.wording) assert.ok(m.link && m.confirm && /\[[^\]]+\]/.test(m.termsOfSale), m.language);
  for (const p of d.countries) assert.match(`${p.requiredFrom} ${p.source}`, /^202[67]-\d\d-\d\d https:\/\//, p.country);
  assert.equal(new Set(d.countries.map((p) => p.country)).size, d.countries.length);
  const llms = fs.readFileSync(path.join(sortie, 'llms.txt'), 'utf8');
  assert.match(llms, new RegExp(`dates in ${d.countries.length} countries`), 'le nombre de pays annoncé dans llms.txt');
});

test('hébergeurs : fiches complètes, sources en https', () => {
  const { liste, verifie } = JSON.parse(lire('site', 'hebergeurs.json'));
  assert.match(verifie, /^\d{4}-\d\d-\d\d$/);
  assert.equal(new Set(liste.map((h) => h.id)).size, liste.length);
  for (const h of liste) {
    assert.ok(h.nom && h.societe && h.temoin && /\d/.test(h.adresse), h.id);
    assert.match(h.source, /^https:\/\//, h.id);
    assert.ok(h.telephone === null || /^(0\d|\+)[\d ]{8,}$/.test(h.telephone), h.id);
  }
});

test('générateur : la page produite passe nos propres contrôles', () => {
  const outils = { siretValide, sirenValide };
  const hebergeur = { hSociete: 'OVH SAS', hAdresse: '2 rue Kellermann, 59100 Roubaix, France', hTelephone: '09 72 10 10 07' };
  const commun = { adresse: '12 rue des Artisans, 16700 Ruffec', telephone: '05 45 23 17 86', courriel: 'contact@dig16.fr', siret: '732 829 320 00074', registre: 'RCS Angoulême' };
  const controler = (champs) => {
    const contenu = mentions(champs, outils);
    assert.deepEqual(contenu.manques, []);
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'mentions-'));
    const page = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titre}</title><meta name="description" content="${titre} de la menuiserie."></head><body>${corps}</body></html>`;
    fs.writeFileSync(path.join(dossier, 'index.html'), page('Accueil', '<h1>Menuiserie</h1><p><a href="mentions-legales.html">Mentions légales</a></p>'));
    fs.writeFileSync(path.join(dossier, 'mentions-legales.html'), page('Mentions légales', enHtml(contenu)));
    const { problemes } = controlerDossier(dossier, { ignorer: ['referencement'], professionnel: champs.type !== 'particulier' });
    fs.rmSync(dossier, { recursive: true, force: true });
    assert.deepEqual(problemes.map((p) => `${p.regle} ${p.message}`), []);
  };
  controler({ type: 'ei', nom: 'Camille Durand', commercial: 'Durand Menuiserie', ...commun, ...hebergeur });
  controler({ type: 'societe', raison: 'Durand & Fils', forme: 'SARL au capital de 5 000 €', directeur: 'Camille Durand', ...commun, ...hebergeur });
  controler({ type: 'association', raison: 'Les Amis du Marais', directeur: 'Camille Durand', ...commun, siret: '', registre: '', ...hebergeur });
  controler({ type: 'particulier', ...hebergeur });
  // Fiche F37351 : « EI » à côté du nom. Article 1-1, II : un particulier ne doit pas le téléphone de son hébergeur.
  assert.match(enHtml(mentions({ type: 'ei', nom: 'Camille Durand', ...commun }, outils)), /Camille Durand, entrepreneur individuel \(EI\)/);
  assert.deepEqual(mentions({ type: 'particulier', hSociete: 'OVH SAS', hAdresse: 'Roubaix' }, outils).manques, []);
  assert.deepEqual(mentions({ type: 'ei', nom: 'C', ...commun, siret: '73282932000075', ...hebergeur }, outils).manques, ['SIRET valide']);
  assert.ok(mentions({ type: 'societe' }, outils).manques.length >= 8);
  assert.match(enHtml(mentions({ type: 'ei', nom: '<script>', ...commun, ...hebergeur }, outils)), /&lt;script&gt;/);
});

test('politique de confidentialité : tout est dit, rien d’inutile, et la page passe nos propres contrôles', () => {
  const champs = { nom: 'Durand & Fils', adresse: '12 rue des Artisans, 16700 Ruffec', courriel: 'contact@dig16.fr', hebergeur: 'OVH SAS', transfert: 'europe', messagerie: 'europe', jour: '31 décembre 2026' };
  const simple = confidentialite({ ...champs, usages: ['contact'] });
  assert.deepEqual(simple.manques, []);
  const texte = politiqueEnTexte(simple);
  for (const attendu of [/trois ans/, /OVH SAS, qui héberge/, /Vous pouvez aussi vous opposer, à tout moment/, /récupérer celles que vous nous avez données/, /prestataires qui s’occupent de notre site et de notre messagerie/, /cnil\.fr\/fr\/plaintes/, /délai d’un mois/]) assert.match(texte, attendu);
  assert.doesNotMatch(texte, /Google|États-Unis|Cookies|undefined|\[/);
  // Tout coché, avec un hébergeur hors de l'Union européenne : une seule ligne par société, et le lien pour changer d'avis.
  const tout = politiqueEnTexte(confidentialite({ ...champs, hebergeur: 'Vercel Inc.', transfert: 'cadre', groupe: 'Vercel', messagerie: 'google', usages: Object.keys(USAGES), mesure: 'google', services: Object.keys(SERVICES) }));
  assert.equal(tout.match(/^- Google,/gm).length, 1);
  assert.match(tout, /Vercel, Google, Meta, Stripe, Calendly et Mailchimp peuvent/);
  assert.equal(tout.match(/^- Calendly,/gm)[0], '- Calendly,');
  assert.doesNotMatch(tout, /pour la prise de rendez-vous et pour la prise/);
  // Brevo travaille aussi hors d'Europe : la page le dit, et la personne peut demander une copie des garanties.
  assert.match(tout, /Brevo peut faire traiter des données aux États-Unis et en Inde[\s\S]*copie de ces garanties/);
  // Chaque service soumis à l'accord du visiteur dit aussi ses données, sa base légale et sa durée ; Meta est responsable avec l'entreprise.
  for (const attendu of [/Afficher une carte, afficher des vidéos et bloquer les robots\n- Données/, /Meta Platforms Ireland est responsable avec nous/, /après votre dernière visite, deux ans au plus pour les cookies/, /Afficher l’agenda des rendez-vous\n- Données/, /archivés cinq ans au plus/, /les factures dix ans/]) assert.match(tout, attendu);
  assert.equal(tout.match(/^- Base légale/gm).length, Object.keys(USAGES).length + 4);
  assert.match(tout, /retirer votre consentement/);
  assert.doesNotMatch(tout, /undefined|\[/);
  // Un outil à nommer se demande ; un hébergeur hors de l'Union européenne dit ce qui l'autorise.
  assert.deepEqual(confidentialite({ ...champs, usages: ['contact'], mesure: 'accord' }).manques, ['nom de l’outil de mesure', 'durée des cookies et des données', 'où votre outil de mesure traite les données']);
  assert.match(politiqueEnTexte(confidentialite({ ...champs, mesure: 'accord', outil: 'Clarity', 'duree-outil': 'un an', 'outil-transfert': 'cadre' })), /Clarity peut traiter des données aux États-Unis/);
  // La messagerie est un destinataire comme un autre : Gmail et Outlook se disent, un autre service se demande.
  assert.deepEqual(confidentialite({ ...champs, usages: ['contact'], messagerie: '' }).manques, ['où arrivent vos e-mails']);
  assert.match(politiqueEnTexte(confidentialite({ ...champs, usages: ['contact'], messagerie: 'microsoft' })), /- Microsoft, pour nos e-mails\.[\s\S]*Microsoft peut traiter des données aux États-Unis/);
  assert.deepEqual(confidentialite({ ...champs, usages: ['contact'], messagerie: 'autre' }).manques, ['nom du service de messagerie', 'où votre messagerie traite les données']);
  // Un service coché sans l'usage qui va avec dirait qui reçoit les données, sans dire pourquoi.
  assert.deepEqual(confidentialite({ ...champs, usages: ['contact'], services: ['stripe', 'comptable', 'agenda'] }).manques, ['l’usage «\u00a0Clients, commandes et factures\u00a0», qui va avec Stripe et Expert-comptable', 'l’usage «\u00a0Prise de rendez-vous\u00a0», qui va avec Calendly']);
  assert.match(politiqueEnTexte(confidentialite({ ...champs, usages: ['rendezvous'] })), /intérêt légitime à vous retrouver[\s\S]*Vous pouvez aussi vous opposer/);
  assert.match(politiqueEnTexte(confidentialite({ ...champs, mesure: 'dispensee', outil: 'Matomo' })), /- Outil\u00a0: Matomo\.[\s\S]*treize mois/);
  assert.match(politiqueEnTexte(confidentialite({ ...champs, transfert: 'suisse' })), /OVH SAS est établi en Suisse/);
  const hebergeurs = JSON.parse(fs.readFileSync(new URL('../site/hebergeurs.json', import.meta.url), 'utf8')).liste;
  assert.match(politiqueEnTexte(confidentialite({ ...champs, transfert: 'clauses' })), /selon les clauses types[\s\S]*eur-lex\.europa\.eu/);
  for (const cle of Object.keys(LIEUX)) assert.ok(['europe', 'cadre'].includes(cle) || TRANSFERTS[cle], `${cle} : rien à dire dans la page`);
  assert.ok(Object.values(MESSAGERIES).filter((m) => m.usa).every((m) => m.societe));
  for (const h of hebergeurs) {
    for (const t of (h.transfert || '').split(' ').filter(Boolean)) assert.ok(t === 'cadre' || TRANSFERTS[t], `${h.id} : ${t}`);
    assert.ok(h.transfert || /France|Allemagne|Chypre/.test(h.adresse), `${h.id} : dire ce qui autorise le transfert`);
  }
  assert.ok(Object.values(MESURES).every((m) => m.duree || m.champs.includes('duree-outil')));
  assert.deepEqual(confidentialite({}).manques, ['nom de l’entreprise', 'e-mail', 'adresse', 'ce que fait votre site', 'hébergeur']);
  assert.match(politiqueEnHtml(confidentialite({ ...champs, nom: '<script>' })), /&lt;script&gt;/);

  // La page, et le formulaire avec sa phrase, dans un vrai site : aucune faute.
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'confidentialite-'));
  const page = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${titre}</title><meta name="description" content="${titre} de la menuiserie."></head><body>${corps}</body></html>`;
  const phrase = phraseHtml(simple.phrases[0]).replace('/politique-de-confidentialite', 'politique-de-confidentialite.html');
  fs.writeFileSync(path.join(dossier, 'index.html'), page('Accueil', `<h1>Menuiserie</h1><form method="post" action="/envoi"><label>E-mail <input type="email" name="courriel"></label><button>Envoyer</button></form>${phrase}`));
  fs.writeFileSync(path.join(dossier, 'politique-de-confidentialite.html'), page('Politique de confidentialité', politiqueEnHtml(simple)));
  const { problemes } = controlerDossier(dossier, { ignorer: ['referencement', 'legal'] });
  fs.rmSync(dossier, { recursive: true, force: true });
  assert.deepEqual(problemes.map((p) => `${p.regle} ${p.message}`), []);
});

test('phrases sous les formulaires : une par formulaire, une case seulement pour la lettre d’information', () => {
  const page = parse(html.get('mention-rgpd-formulaire-contact.html'));
  const phrases = page.querySelectorAll('#phrases > [data-phrase]');
  assert.deepEqual(phrases.map((p) => p.getAttribute('data-phrase')), Object.keys(USAGES));
  assert.deepEqual(page.querySelectorAll('#formulaire option').map((o) => o.getAttribute('value')), Object.keys(USAGES));
  assert.deepEqual(phrases.filter((p) => p.querySelector('.case')).map((p) => p.getAttribute('data-phrase')), ['lettre']);
  assert.equal(phrases.filter((p) => !p.hasAttribute('hidden')).length, 1);
  assert.doesNotMatch(page.innerHTML, /type=\\?"checkbox\\?"[^>]*checked/);
});

test('remèdes : chaque règle aidée existe, chaque page aussi', () => {
  for (const regle of REGLES_AIDEES) {
    assert.ok(CATALOGUE[regle] || EN_LIGNE[regle], regle);
    for (const [cible] of remedes(regle)) assert.ok(html.has(cible), cible);
  }
  assert.deepEqual(remedes('typo/guillemets-droits').map(([p]) => p), ['corriger-typographie.html']);
  assert.deepEqual(remedes('liens/vide'), []);
});

test('exemples de mentions légales : complets, et modèles vides à copier', () => {
  const page = parse(html.get('exemples-mentions-legales.html'));
  for (const { champs, vide } of EXEMPLES) {
    assert.deepEqual(mentions(champs, { siretValide, sirenValide }).manques, []);
    assert.doesNotMatch(enHtml(mentions(vide, { siretValide, sirenValide })), /Durand|Ruffec/);
  }
  assert.equal(page.querySelectorAll('.apercu').length, EXEMPLES.length);
  assert.equal(page.querySelectorAll('.apercu a').length, 0);
  for (const b of page.querySelectorAll('[data-copier]')) assert.match(b.getAttribute('data-copier'), /\[/);
});

test('rapport : le code cité n’est jamais retouché par le correcteur typographique', () => {
  const t = 'robots.txt contient « Disallow: / » : tout est bloqué.';
  assert.equal(morceaux(t).map((m) => m.texte).join(''), t);
  assert.ok(morceaux(t).some((m) => m.code && m.texte.includes('Disallow: /')));
});

test('accessibilité : chaque règle WCAG a son critère RGAA, et les 25 critères essentiels de l’État sont tous traités', () => {
  // Liste relue le 31/12/2026 sur https://design.numerique.gouv.fr/outils/audit-rapide/
  const essentiels = ['1.1', '3.1', '4.1', '4.10', '5.3', '5.7', '6.1', '6.2', '7.1', '7.3', '8.3', '8.4', '8.5', '9.1', '10.3', '10.6', '10.7', '11.1', '11.2', '11.5', '11.6', '11.9', '11.10', '12.8', '12.9'];
  assert.deepEqual(Object.keys(RGAA).sort(), Object.keys(CATALOGUE).filter((id) => CATALOGUE[id].ref?.startsWith('WCAG')).sort());
  const vus = VUS.map(([n]) => n);
  assert.deepEqual([...vus, ...A_LA_MAIN.flatMap(([, , criteres]) => criteres)].sort(), [...essentiels].sort(), 'chaque critère une fois, vu par l’outil ou à la main');
  for (const n of vus) assert.ok(Object.values(RGAA).includes(n), `le critère ${n} est annoncé comme testé : aucune règle ne le regarde`);
  const page = html.get('tester-accessibilite-site.html');
  assert.match(page, new RegExp(`${Object.keys(RGAA).length} défauts d’accessibilité`), 'le nombre annoncé est le vrai');
});

test('site : « e-mail » et « doit-il » restent entiers, sans toucher au code ni aux titres', () => {
  assert.equal(motsEntiers('<p title="e-mail">Votre e-mail doit-il, a-t-il ?</p>'), '<p title="e-mail">Votre <span class="uni">e-mail</span> <span class="uni">doit-il</span>, <span class="uni">a-t-il</span> ?</p>');
  for (const intact of ['<title>Doit-il ?</title>', '<pre>e-mail</pre>', '<option>e-mail</option>', '<p>mise en ligne, rendez-vous-y, sous-titres</p>']) assert.equal(motsEntiers(intact), intact);
});

test('site : les scripts se lisent aussi dans un Safari d’avant 2023', () => {
  // Une seule recherche vers l'arrière, et un Safari d'avant la version 16.4 refuse le fichier entier : plus de menu, plus d'outil. Voir src/chercher.js.
  const scripts = fs.readdirSync(sortie).filter((f) => f.endsWith('.js'));
  assert.ok(scripts.length > 5);
  for (const f of scripts) assert.ok(!/\(\?<[!=]/.test(fs.readFileSync(path.join(sortie, f), 'utf8')), f);
});

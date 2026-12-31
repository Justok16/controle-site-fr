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
import { EXEMPLES } from '../site/dynamiques/exemples-mentions.js';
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
    langues.set(url, page.querySelectorAll('link[rel=alternate]').map((l) => l.getAttribute('href')));
  }
  assert.equal((plan.match(/<loc>/g) || []).length, site.pages.length);
  for (const [url, autres] of langues) for (const a of autres) assert.ok(langues.get(a)?.includes(url), `${url} et ${a}`);
});

test('site : « 1er janvier », pas « 1 janvier »', () => {
  assert.deepEqual([enClair('2027-01-01'), enClair('2027-01-11'), enClair('2027-01-01', 'en')], ['1er\u00a0janvier\u00a02027', '11\u00a0janvier\u00a02027', '1\u00a0January\u00a02027']);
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

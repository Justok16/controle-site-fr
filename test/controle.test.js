import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { controlerHtml, controlerDossier, corrigerTexte, rapportTexte, rapportGithub } from '../src/index.js';
import { siretValide, sirenValide } from '../src/regles/legal.js';
import { robotsBloqueTout, lirePlan } from '../src/regles/referencement.js';
import { ENTETES } from '../site/entetes.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(ici, '..', 'bin', 'controle-site-fr.js');
const page = (corps, tete = '') => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Titre</title><meta name="description" content="Description de la page.">${tete}</head><body><h1>Titre</h1>${corps}</body></html>`;
const regles = (html, options) => controlerHtml(html, options).map((p) => p.regle);

function site(fichiers) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-'));
  for (const [nom, contenu] of Object.entries(fichiers)) {
    fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
    fs.writeFileSync(path.join(dossier, nom), contenu);
  }
  return dossier;
}

test('une page propre ne déclenche rien', () => {
  assert.deepEqual(regles(page('<p>Bonjour&nbsp;! Voici «&nbsp;notre atelier&nbsp;»&nbsp;: ouvert du lundi au vendredi…</p>')), []);
});

test('typographie : espace manquante avant un signe double', () => {
  assert.deepEqual(regles(page('<p>Bonjour! Ça va?</p>')), ['typo/espace-avant-ponctuation', 'typo/espace-avant-ponctuation']);
  assert.deepEqual(regles(page('<p>Horaires: 9 h</p>')), ['typo/espace-avant-ponctuation']);
});

test('typographie : espace ordinaire avant un signe double', () => {
  assert.deepEqual(regles(page('<p>Bonjour ! Horaires : 9 h</p>')), ['typo/espace-insecable', 'typo/espace-insecable']);
});

test('typographie : un guillemet fermant suivi d’une virgule ou d’un point est relu aussi', () => {
  for (const suite of [',', '.', '…', ')', '</p><p>'])
    assert.deepEqual(regles(page(`<p>Dites «&nbsp;oui »${suite}</p>`)), ['typo/espace-insecable'], suite);
  assert.deepEqual(regles(page('<p>Dites «&nbsp;<strong>oui</strong> », merci</p>')), ['typo/espace-insecable']);
  assert.equal(corrigerTexte('Dites «\u00a0oui », puis «\u00a0non ».'), 'Dites «\u00a0oui\u00a0», puis «\u00a0non\u00a0».');
});

test('la ligne annoncée est celle de la faute, pas celle du début du paragraphe', () => {
  const html = page('<p>\n  Un premier mot,\n  un deuxième,\n  Bonjour!\n  Tél. 05 45 38 12 34\n</p>');
  const debut = html.split('\n').findIndex((l) => l.includes('<p>')) + 1;
  const lignes = Object.fromEntries(controlerHtml(html).map((p) => [p.regle, p.ligne - debut]));
  assert.deepEqual(lignes, { 'typo/espace-avant-ponctuation': 3, 'telephone/non-cliquable': 4 });
  assert.ok(controlerHtml(html).every((p) => !('depuis' in p)));
  // Un commentaire placé avant le paragraphe désactive toujours tout le paragraphe.
  assert.deepEqual(regles(html.replace('<p>', '<!-- controle-site-fr ignorer-ligne-suivante -->\n<p>')), []);
});

test('typographie : un chevron de fil d’Ariane n’est pas un guillemet', () => {
  assert.deepEqual(regles(page('<p><a href="#a">Accueil</a> » <a href="#a">Services</a> » <strong>Toiture</strong></p><p>Lire la suite »</p><p id="a">Suivant»</p>')), []);
});

test('typographie : espaces fines et insécables acceptées', () => {
  assert.deepEqual(regles(page('<p>Bonjour ! Bonjour ? Oui&#8239;; non&#160;: « ok »</p>')), []);
});

test('typographie : pas de faux positifs sur heures, adresses et code', () => {
  const html = page('<p>Ouvert de 9:30 à 18:00, format 16:9. Voir https://exemple-site.fr/page?id=3 !</p><pre>a: b;</pre><code>x? y: z;</code><script>var a = b ? c : d;</script>');
  assert.deepEqual(regles(html), ['typo/espace-insecable']);
});

test('typographie : guillemets et points de suspension', () => {
  assert.deepEqual(regles(page('<p>Il a dit "oui"... puis «non».</p>')).sort(), ['typo/espace-apres-guillemet', 'typo/espace-avant-ponctuation', 'typo/guillemets-droits', 'typo/points-de-suspension']);
});

test('typographie : ignorée hors du français', () => {
  assert.deepEqual(regles(page('<p lang="en">Hello! How are you?</p>')), []);
  assert.deepEqual(regles(page('<p>Hello!</p>').replace('lang="fr"', 'lang="en"')), []);
  assert.deepEqual(regles(page('<p data-controle="ignorer">Hello!</p>')), []);
});

test('structure : langue, viewport, titre, description, h1', () => {
  const r = regles('<html><head></head><body><p>Texte</p></body></html>');
  for (const attendu of ['page/langue', 'page/telephone', 'page/titre', 'page/description', 'page/h1', 'page/encodage']) assert.ok(r.includes(attendu), attendu);
});

test('brouillon : textes oubliés', () => {
  assert.deepEqual(regles(page('<p>Lorem ipsum dolor sit amet</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>Votre texte ici</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>Bonjour {{ prenom }}</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>Nom de l’entreprise</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>Contact&nbsp;: [nom de la société]</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>À compléter…</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(page('<p>Le devis doit porter le nom de l’entreprise et son numéro SIRET.</p>')), []);
  assert.deepEqual(regles(page('<p>Le formulaire à compléter est en ligne.</p>')), []);
  assert.ok(regles(page('<p><a href="tel:+33123456789">01 23 45 67 89</a></p>')).includes('brouillon/texte-oublie'));
  assert.deepEqual(regles(page('<p>Un todo-list en bois, un taxi</p>')), []);
});

test('images : texte alternatif', () => {
  assert.deepEqual(regles(page('<img width="4" height="3" src="a.jpg">')), ['images/alt-absent']);
  assert.deepEqual(regles(page('<img width="4" height="3" src="a.jpg" alt="">')), []);
  assert.deepEqual(regles(page('<img width="4" height="3" src="a.jpg" alt="IMG_2034.jpg">')), ['images/alt-inutile']);
  assert.ok(regles(page('<a href="https://site.fr"><img width="4" height="3" src="a.jpg" alt=""></a>')).includes('images/alt-vide-dans-lien'));
});

test('liens : téléphone, e-mail, lien vide, ancre', () => {
  assert.deepEqual(regles(page('<a href="tel:+33 5 45 00 00 00">Appeler</a>')), []);
  assert.deepEqual(regles(page('<a href="tel:appel">Appeler</a>')), ['liens/telephone']);
  assert.deepEqual(regles(page('<a href="mailto:contact@">Écrire</a>')), ['liens/courriel']);
  assert.deepEqual(regles(page('<a href="mailto:contact@menuiserie-durand.fr?subject=Devis">Écrire</a>')), []);
  assert.deepEqual(regles(page('<a href="#">Contact</a>')), ['liens/vide']);
  assert.deepEqual(regles(page('<a href="#contact">Contact</a>')), ['liens/ancre-absente']);
  assert.deepEqual(regles(page('<a href="#contact">Contact</a><div id="contact"></div>')), []);
  assert.deepEqual(regles(page('<a href="https://site.fr"><svg></svg></a>')), ['liens/sans-nom']);
  assert.deepEqual(regles(page('<a href="https://site.fr" aria-label="Notre page"><svg></svg></a>')), []);
});

test('vie privée : traceurs sans outil de consentement', () => {
  const r = (corps, tete) => regles(page(corps, tete)).filter((x) => x.startsWith('vie-privee'));
  const ga = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-ABC"></script>';
  assert.deepEqual(r('', ga), ['vie-privee/traceur-sans-consentement']);
  assert.deepEqual(r('', ga + '<script>gtag("js", new Date());</script>'), ['vie-privee/traceur-sans-consentement'], 'un seul signalement par traceur');
  assert.deepEqual(r('', "<script>!function(f,b,e,v,n,t,s){}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1');</script>"), ['vie-privee/traceur-sans-consentement']);
  assert.deepEqual(r('<iframe title="Vidéo" src="https://www.youtube.com/embed/abc"></iframe>'), ['vie-privee/traceur-sans-consentement']);
  assert.deepEqual(r('<img alt="" src="https://www.facebook.com/tr?id=1&ev=PageView">'), ['vie-privee/traceur-sans-consentement']);
  // Pas de faux positifs
  assert.deepEqual(r('<iframe title="Vidéo" src="https://www.youtube-nocookie.com/embed/abc"></iframe>'), []);
  assert.deepEqual(r('', '<script src="https://tarteaucitron.io/load.js"></script>' + ga), [], 'outil de consentement présent');
  assert.deepEqual(r('', '<script>gtag("consent", "default", {analytics_storage: "denied"});</script>' + ga), [], 'mode consentement de Google');
  assert.deepEqual(r('', '<script type="text/plain" data-category="analytics" src="https://www.googletagmanager.com/gtag/js"></script>'), [], 'script bloqué jusqu’au consentement');
  assert.deepEqual(r('<p>Nous utilisons Google Analytics.</p><a href="https://analytics.google.com">Lien</a>'), [], 'simple mention ou lien');
});

test('liens : texte trop vague', () => {
  const r = (corps) => regles(page(corps)).filter((x) => x === 'liens/texte-vague');
  for (const texte of ['Cliquez ici', 'ici', 'En savoir plus →', 'Lire la suite…', 'Read more', 'en savoir&nbsp;plus']) {
    assert.deepEqual(r(`<a href="tarifs.html">${texte}</a>`), ['liens/texte-vague'], texte);
  }
  assert.deepEqual(r('<a href="tarifs.html">Voir nos tarifs</a>'), []);
  assert.deepEqual(r('<a href="tarifs.html">En savoir plus sur nos tarifs</a>'), []);
  assert.deepEqual(r('<a href="tarifs.html" aria-label="En savoir plus sur nos tarifs">En savoir plus</a>'), []);
});

test('images : dimensions width et height', () => {
  const r = (corps) => regles(page(corps)).filter((x) => x === 'images/dimensions-absentes');
  assert.deepEqual(r('<img src="a.jpg" alt="Atelier">'), ['images/dimensions-absentes']);
  assert.deepEqual(r('<img src="a.jpg" alt="Atelier" width="800">'), ['images/dimensions-absentes']);
  assert.deepEqual(r('<img src="a.jpg" alt="Atelier" width="800" height="600">'), []);
  assert.deepEqual(r('<img src="a.jpg" alt="Atelier" style="aspect-ratio: 4/3; width: 100%">'), []);
  assert.deepEqual(r('<img src="a.jpg" alt="Atelier" style="width: 80px; height: 60px">'), []);
  assert.deepEqual(r('<img src="" alt="">'), [], 'déjà signalée comme src vide');
});

test('téléphone : numéro non cliquable', () => {
  assert.deepEqual(regles(page('<p>Tél. 05 45 00 00 00</p>')), ['telephone/non-cliquable']);
  assert.deepEqual(regles(page('<p>Tél. <a href="tel:+33545000000">05 45 00 00 00</a></p>')), []);
  assert.deepEqual(regles(page('<p>Référence 1234567890123</p>')), []);
});

test('formulaires : étiquettes et données personnelles', () => {
  const r = regles(page('<form><input type="email" name="e"></form>'));
  assert.deepEqual(r.sort(), ['formulaires/champ-sans-nom', 'formulaires/donnees-personnelles']);
  assert.deepEqual(regles(page('<input name="_honey" tabindex="-1" aria-hidden="true">')), []);
  assert.deepEqual(regles(page('<form><label>E-mail <input type="email"></label></form><a href="confidentialite.html">Politique de confidentialité</a>')), []);
});

test('légal : clé de contrôle SIREN et SIRET', () => {
  assert.equal(sirenValide('732829320'), true);
  assert.equal(sirenValide('732829321'), false);
  assert.equal(siretValide('73282932000074'), true);
  assert.equal(siretValide('12345678900011'), false);
  assert.equal(siretValide('35600000000015'), true); // La Poste : somme des chiffres multiple de 5
  assert.equal(siretValide('35600000000016'), false);
  assert.deepEqual(regles(page('<p>SIRET&nbsp;: 732 829 320 00074</p>')), []);
  assert.deepEqual(regles(page('<p>SIRET&nbsp;: 732 829 320 00075</p>')), ['legal/numero-invalide']);
  assert.deepEqual(regles(page('<p>RCS Angoulême 732 829 321</p>')), ['legal/numero-invalide']);
});

test('option ignorer : une règle ou toute une famille', () => {
  assert.deepEqual(regles(page('<p>Bonjour!</p>'), { ignorer: ['typo'] }), []);
  assert.deepEqual(regles(page('<p>Bonjour! "oui"</p>'), { ignorer: ['typo/guillemets-droits'] }), ['typo/espace-avant-ponctuation']);
});

test('dossier : liens cassés, images, titres en double, mentions légales', () => {
  const dossier = site({
    'index.html': page('<a href="contact.html">Contact</a> <a href="absent.html">Absent</a> <a href="/sous/">Sous-dossier</a> <a href="contact.html#plan">Plan</a><img src="photo.png" alt="Photo">'),
    'contact.html': page('<p>Contact</p>'),
    'sous/index.html': page('<a href="../index.html">Accueil</a><link rel="stylesheet" href="../style.css">'),
  });
  const resultat = controlerDossier(dossier);
  const r = resultat.problemes.map((p) => `${p.fichier} ${p.regle}`);
  assert.equal(resultat.pages.length, 3);
  assert.ok(r.includes('index.html liens/page-introuvable'));
  assert.ok(r.includes('index.html liens/ancre-absente'));
  assert.ok(r.includes('index.html images/fichier-absent'));
  assert.ok(r.includes('sous/index.html liens/fichier-introuvable'));
  assert.ok(r.includes('index.html legal/mentions-legales'));
  assert.equal(r.filter((x) => x.endsWith('page/titre-en-double')).length, 2);
  assert.equal(r.filter((x) => x.endsWith('liens/page-introuvable')).length, 1);
  assert.match(rapportTexte(resultat), /3 pages contrôlées/);
});

test('dossier : fichier de configuration et exclusions', () => {
  const dossier = site({
    'index.html': page('<p>Bonjour!</p><a href="mentions-legales.html">Mentions légales</a><p>SIRET&nbsp;: 732 829 320 00074</p>'),
    'mentions-legales.html': page('<p>Directeur de la publication : Paul Durand. Téléphone <a href="tel:+33545123456">05 45 12 34 56</a>. Hébergeur : Atelier Web, Angoulême.</p>').replace('<title>Titre</title>', '<title>Mentions légales</title>'),
    'brouillons/essai.html': '<p>Lorem ipsum</p>',
    '.controle-site-fr.json': JSON.stringify({ ignorer: ['typo', 'referencement/plan-absent'], exclure: ['brouillons'] }),
  });
  const resultat = controlerDossier(dossier);
  assert.deepEqual(resultat.pages, ['index.html', 'mentions-legales.html']);
  assert.deepEqual(resultat.problemes, []);
});

test('exemples fournis : le site propre passe, le site avec erreurs échoue', () => {
  const propre = controlerDossier(path.join(ici, '..', 'exemples', 'site-propre'));
  assert.deepEqual(propre.problemes, []);
  const erreurs = controlerDossier(path.join(ici, '..', 'exemples', 'site-avec-erreurs'));
  assert.ok(erreurs.total.alerte >= 8);
  assert.ok(!erreurs.problemes.some((p) => p.regle.startsWith('images/') && p.extrait === 'images/atelier-srcset.png'));
  assert.ok(erreurs.problemes.some((p) => p.regle === 'images/floue'));
});

test('ligne de commande : codes de sortie et JSON', () => {
  const propre = spawnSync(process.execPath, [cli, path.join(ici, '..', 'exemples', 'site-propre')]);
  assert.equal(propre.status, 0);
  const erreurs = spawnSync(process.execPath, [cli, path.join(ici, '..', 'exemples', 'site-avec-erreurs'), '--json']);
  assert.equal(erreurs.status, 1);
  assert.ok(JSON.parse(erreurs.stdout).total.alerte > 0);
  assert.equal(spawnSync(process.execPath, [cli]).status, 2);
  assert.equal(spawnSync(process.execPath, [cli, '/dossier/qui/n/existe/pas']).status, 2);
  assert.match(execFileSync(process.execPath, [cli, '--version']).toString(), /^\d+\.\d+\.\d+/);
});

test('référencement : robots.txt qui cache tout le site', () => {
  assert.equal(robotsBloqueTout('User-agent: *\nDisallow: /\n'), 2);
  assert.equal(robotsBloqueTout('# chantier\nuser-agent: GPTBot\nUser-Agent: *\ndisallow: / # tout\n'), 4);
  assert.equal(robotsBloqueTout('User-agent: *\nDisallow: /prive/\nAllow: /\n'), 0);
  assert.equal(robotsBloqueTout('User-agent: *\nDisallow:\n'), 0);
  assert.equal(robotsBloqueTout('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n'), 0);
  const corps = '<a href="mentions-legales.html">Mentions légales</a><p>SIREN 732 829 320</p>';
  const bloque = controlerDossier(site({ 'index.html': page(corps), 'mentions-legales.html': page('<p>Mentions</p>', '<meta name="x" content="y">').replace('<title>Titre</title>', '<title>Mentions</title>'), 'robots.txt': 'User-agent: *\nDisallow: /\n' }));
  assert.deepEqual(bloque.problemes.filter((p) => p.niveau === 'alerte').map((p) => `${p.fichier}:${p.ligne} ${p.regle}`), ['robots.txt:2 referencement/robots-bloque-tout']);
  const ignore = controlerDossier(site({ 'index.html': page(corps), 'robots.txt': 'User-agent: *\nDisallow: /\n' }), { ignorer: ['referencement'] });
  assert.ok(!ignore.problemes.some((p) => p.regle.startsWith('referencement/')));
});

test('annotations GitHub Actions', () => {
  const dossier = path.join(ici, '..', 'exemples', 'site-avec-erreurs');
  const sortie = rapportGithub(controlerDossier(dossier), { niveauMin: 'alerte', dossier: 'exemples/site-avec-erreurs' });
  const lignes = sortie.split('\n');
  assert.ok(lignes.length >= 8);
  assert.ok(lignes.every((l) => /^::error file=exemples\/site-avec-erreurs\/index\.html,line=\d+,title=[a-z]+\/[a-z-]+::\S/.test(l)));
  const cmd = spawnSync(process.execPath, [cli, dossier, '--github']);
  assert.match(cmd.stdout.toString(), /^::error file=/m);
  assert.match(cmd.stdout.toString(), /^::warning file=/m);
  const sans = spawnSync(process.execPath, [cli, dossier], { env: { ...process.env, GITHUB_ACTIONS: '' } });
  assert.doesNotMatch(sans.stdout.toString(), /^::/m);
});

test('référencement : liens de llms.txt vers des pages absentes', () => {
  const page = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Accueil du site</title><meta name="description" content="Une description."></head><body><h1>Titre</h1></body></html>';
  const plan = '<?xml version="1.0"?>\n<urlset><url><loc>https://exemple.fr/</loc></url><url><loc>https://exemple.fr/contact</loc></url></urlset>';
  const llms = '# Exemple\n\n> Résumé.\n\n- [Accueil](https://exemple.fr/)\n- [Contact](https://www.exemple.fr/contact)\n- [Tarifs](https://exemple.fr/tarifs/)\n- [Guide](guide.md "titre") et [ancre](#pages)\n- [Ailleurs](https://autre.example/page)\n';
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'csf-llms-'));
  for (const [nom, contenu] of Object.entries({ 'index.html': page, 'contact.html': page, 'sitemap.xml': plan, 'llms.txt': llms })) fs.writeFileSync(path.join(dossier, nom), contenu);
  const trouves = () => controlerDossier(dossier).problemes.filter((p) => p.regle === 'referencement/llms-lien-introuvable').map((p) => `${p.fichier}:${p.ligne} ${p.extrait}`);
  assert.deepEqual(trouves(), ['llms.txt:7 https://exemple.fr/tarifs/', 'llms.txt:8 guide.md']);
  fs.writeFileSync(path.join(dossier, 'guide.md'), '# Guide');
  fs.mkdirSync(path.join(dossier, 'tarifs'));
  fs.writeFileSync(path.join(dossier, 'tarifs', 'index.html'), page);
  assert.deepEqual(trouves(), []);
  fs.rmSync(dossier, { recursive: true });
});

test('référencement : plan du site (sitemap.xml)', () => {
  const plan = (...adresses) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${adresses.map((a) => `  <url><loc>${a}</loc></url>`).join('\n')}\n</urlset>\n`;
  assert.deepEqual(lirePlan(plan('https://exemple.fr/', 'https://exemple.fr/a?x=1&amp;y=2')), { index: false, adresses: [{ adresse: 'https://exemple.fr/', ligne: 3 }, { adresse: 'https://exemple.fr/a?x=1&y=2', ligne: 4 }] });
  const autre = (titre, tete = '') => page('<p>Texte.</p>', tete).replace('<title>Titre</title>', `<title>${titre}</title>`);
  const ref = (r) => r.problemes.filter((p) => p.regle.startsWith('referencement/')).map((p) => `${p.fichier}:${p.ligne} ${p.regle}`);

  const fichiers = { 'index.html': autre('Accueil'), 'contact.html': autre('Contact'), 'blog/index.html': autre('Blog'), 'merci.html': autre('Merci', '<meta name="robots" content="noindex, follow">'), '404.html': autre('Introuvable') };
  assert.deepEqual(ref(controlerDossier(site(fichiers))), ['sitemap.xml:1 referencement/plan-absent']);
  assert.deepEqual(ref(controlerDossier(site({ 'index.html': autre('Accueil') }))), []);
  assert.deepEqual(ref(controlerDossier(site({ ...fichiers, 'sitemap.xml': plan('https://exemple.fr/', 'https://exemple.fr/contact', 'https://exemple.fr/blog/') }))), []);
  assert.deepEqual(ref(controlerDossier(site({ ...fichiers, 'sitemap.xml': plan('https://exemple.fr/index.html', 'https://exemple.fr/tarifs.html', 'https://exemple.fr/blog') }))), ['contact.html:1 referencement/plan-page-oubliee', 'sitemap.xml:4 referencement/plan-page-introuvable']);
  assert.deepEqual(ref(controlerDossier(site({ ...fichiers, 'sitemap.xml': '<sitemapindex><sitemap><loc>https://exemple.fr/plan-1.xml</loc></sitemap></sitemapindex>' }))), []);
});

test('SIRET de La Poste : siège (formule de Luhn) et établissements (somme multiple de 5)', () => {
  assert.equal(siretValide('35600000000048'), true); // siège
  assert.equal(siretValide('35600000049837'), true); // 3+5+6+4+9+8+3+7 = 45
  assert.equal(siretValide('35600000049838'), false);
});

test('annotations GitHub : « / » de fin retirés, sans ralentissement sur un chemin piégé', () => {
  const resultat = { problemes: [{ niveau: 'alerte', fichier: 'index.html', ligne: 3, regle: 'x/y', message: 'm' }] };
  assert.match(rapportGithub(resultat, { dossier: 'site///' }), /file=site\/index\.html,/);
  const debut = Date.now();
  rapportGithub(resultat, { dossier: `${'/'.repeat(100000)}a` });
  assert.ok(Date.now() - debut < 1000);
});

test('accessibilité : zoom bloqué, langue invalide, boutons et cadres sans nom', () => {
  const zoom = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no"><title>T</title><meta name="description" content="D."></head><body><h1>T</h1></body></html>';
  assert.deepEqual(regles(zoom), ['accessibilite/zoom-bloque']);
  assert.deepEqual(regles(zoom.replace('user-scalable=no', 'maximum-scale=1')), ['accessibilite/zoom-bloque']);
  assert.deepEqual(regles(zoom.replace(', user-scalable=no', ', maximum-scale=5')), []);
  assert.deepEqual(regles(page('<p lang="francais">x</p>')), ['accessibilite/langue-invalide']);
  assert.deepEqual(regles(page('<p lang="fr-BE">x</p><p lang="en">x</p>')), []);
  assert.deepEqual(regles(page('<button><svg></svg></button><button aria-label="Fermer"><svg></svg></button><button>Envoyer</button>')), ['accessibilite/bouton-sans-nom']);
  // Bouton « loupe » des thèmes WordPress par blocs, puis Alpine et Vue : le nom arrive avec le script, le code ne permet pas de conclure.
  assert.deepEqual(regles(page('<button data-wp-bind--aria-label="state.ariaLabel"><svg></svg></button><button :aria-label="nom"><svg></svg></button><button x-bind:title="nom"><svg></svg></button><a href="/a"><span x-text="nom"></span></a>')), []);
  assert.deepEqual(regles(page('<form><input type="image" src="ok.png"><input type="submit" value=""><input type="submit"></form>')), ['accessibilite/bouton-sans-nom', 'accessibilite/bouton-sans-nom']);
  assert.deepEqual(regles(page('<iframe src="https://carte.fr"></iframe><iframe src="https://carte.fr" title="Plan d’accès"></iframe>')), ['accessibilite/cadre-sans-titre']);
});

test('accessibilité : son automatique des vidéos et des fichiers audio', () => {
  const problemes = controlerHtml(page('\n<audio src="ambiance.mp3" autoplay></audio>\n<video autoplay="autoplay" controls></video>'));
  assert.deepEqual(problemes.map((p) => [p.regle, p.niveau, p.ligne]), [
    ['accessibilite/son-automatique', 'avertissement', 2],
    ['accessibilite/son-automatique', 'avertissement', 3],
  ]);
  assert.deepEqual(regles(page('<video autoplay muted loop></video><audio autoplay muted></audio>')), []);
  assert.deepEqual(regles(page('<video controls></video><audio controls></audio>')), []);
});

test('accessibilité : identifiants en double (un seul signalement par id) et titres sautés', () => {
  const r = controlerHtml(page('<p id="a">1</p><p id="a">2</p><p id="a">3</p><p id="b">4</p>'));
  assert.deepEqual(r.map((p) => p.regle), ['accessibilite/id-en-double']);
  assert.match(r[0].message, /3 fois/);
  assert.deepEqual(regles(page('<h2>A</h2><h4>B</h4><h2>C</h2><h3>D</h3>')), ['accessibilite/titre-saute']);
});

test('réglages : clé inconnue (avec suggestion) et mauvais type refusés clairement', async () => {
  const { verifierConfiguration } = await import('../src/index.js');
  assert.deepEqual(verifierConfiguration({ ignorer: ['typo'], professionnel: false, $schema: 'x' }), []);
  assert.match(verifierConfiguration({ ignore: ['typo'] })[0], /inconnu « ignore ».*« ignorer »/);
  assert.match(verifierConfiguration({ externe: 'oui' })[0], /true ou false/);
  const dossier = site({ 'index.html': page('<p>Texte.</p>'), '.controle-site-fr.json': '{"exclue": ["x"]}' });
  assert.throws(() => controlerDossier(dossier), /réglage inconnu « exclue »/);
  const r = spawnSync(process.execPath, [cli, dossier]);
  assert.equal(r.status, 2);
});

test('schéma JSON des réglages : cohérent avec les clés acceptées', async () => {
  const schema = JSON.parse(fs.readFileSync(path.join(ici, '..', 'schema.json'), 'utf8'));
  const { verifierConfiguration } = await import('../src/index.js');
  const exemple = Object.fromEntries(Object.entries(schema.properties).map(([cle, def]) => [cle, def.type === 'array' ? ['a'] : def.type === 'boolean' ? true : 'x']));
  assert.deepEqual(verifierConfiguration(exemple), []);
});

test('correction automatique : typographie corrigée, reste du HTML intact, idempotente', async () => {
  const { corrigerHtml, corrigerTexte } = await import('../src/index.js');
  assert.equal(corrigerTexte('Bonjour! Ça va ? Il dit "oui"... à 9:30 :-)'), 'Bonjour ! Ça va ? Il dit « oui »… à 9:30 :-)');
  const avant = page('<p class="a:b">Horaires: 9 h &amp; plus!</p><pre>a: b;</pre><code>x?</code><p lang="en">Hello!</p><p data-controle="ignorer">Non!</p>');
  const { html, corrections } = corrigerHtml(avant);
  assert.equal(corrections, 1);
  assert.match(html, /<p class="a:b">Horaires&nbsp;: 9 h &amp; plus&nbsp;!<\/p><pre>a: b;<\/pre><code>x\?<\/code><p lang="en">Hello!<\/p><p data-controle="ignorer">Non!<\/p>/);
  assert.deepEqual(regles(html), []);
  assert.equal(corrigerHtml(html).corrections, 0);
  assert.equal(corrigerHtml(avant.replace('lang="fr"', 'lang="en"')).corrections, 0);
});

test('ligne de commande : --corriger réécrit les fichiers puis contrôle', () => {
  const dossier = site({ 'index.html': page('<p>Bonjour! Voir la page...</p>') });
  const r = spawnSync(process.execPath, [cli, dossier, '--corriger', '--particulier', '--ignorer', 'referencement'], { encoding: 'utf8' });
  assert.match(r.stderr, /Corrigé : index\.html/);
  assert.match(fs.readFileSync(path.join(dossier, 'index.html'), 'utf8'), /Bonjour&nbsp;! Voir la page…/);
  assert.equal(r.status, 0);
});

test('rapport Markdown : tableau échappé, résumé GitHub Actions écrit tout seul', () => {
  const dossier = site({ 'index.html': page('<p>Lorem ipsum | <b>x</b></p>') });
  const r = spawnSync(process.execPath, [cli, dossier, '--markdown', '--particulier', '--ignorer', 'referencement'], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', GITHUB_STEP_SUMMARY: '' } });
  assert.match(r.stdout, /^## controle-site-fr/);
  assert.match(r.stdout, /\| 🔴 Alerte \| index\.html \| \d+ \|/);
  const resume = path.join(dossier, 'resume.md');
  spawnSync(process.execPath, [cli, dossier, '--particulier', '--ignorer', 'referencement'], { env: { ...process.env, GITHUB_ACTIONS: '', GITHUB_STEP_SUMMARY: resume } });
  assert.match(fs.readFileSync(resume, 'utf8'), /brouillon\/texte-oublie/);
  assert.equal(spawnSync(process.execPath, [cli, dossier, '--markdown', '--json']).status, 2);
});

test('commentaires de désactivation : ligne suivante, même ligne, fichier entier', () => {
  const html = (corps) => page(corps).replace('<body>', '<body>\n');
  assert.deepEqual(regles(html('<!-- controle-site-fr ignorer-ligne-suivante -->\n<p>Bonjour!</p>\n<p>Salut!</p>')), ['typo/espace-avant-ponctuation']);
  assert.deepEqual(regles(html('<!-- controle-site-fr ignorer-ligne-suivante typo/espace-avant-ponctuation -->\n<p>Lorem ipsum!</p>')), ['brouillon/texte-oublie']);
  assert.deepEqual(regles(html('<p>Bonjour!</p> <!-- controle-site-fr ignorer-ligne typo -->')), []);
  assert.deepEqual(regles(html('<!-- controle-site-fr ignorer-fichier typo, brouillon -->\n<p>Lorem!</p>\n<p>Ok?</p>')), []);
  assert.deepEqual(regles(html('<!-- controle-site-fr ignorer-ligne-suivante liens -->\n<p>Bonjour!</p>')), ['typo/espace-avant-ponctuation'], 'autre famille : rien n’est masqué');
});

test('catalogue : chaque règle du code y figure avec le bon niveau, docs/regles.md à jour', async () => {
  const { CATALOGUE } = await import('../src/index.js');
  const { documentRegles } = await import('../scripts/doc-regles.js');
  const sources = fs.readdirSync(path.join(ici, '..', 'src', 'regles')).map((f) => fs.readFileSync(path.join(ici, '..', 'src', 'regles', f), 'utf8')).join('\n') + fs.readFileSync(path.join(ici, '..', 'src', 'externes.js'), 'utf8');
  const trouvees = new Map();
  for (const m of sources.matchAll(/regle: '([^']+)'(?:, niveau: '([^']+)')?/g)) trouvees.set(m[1], m[2] || trouvees.get(m[1]));
  for (const [id, niveau] of trouvees) {
    assert.ok(CATALOGUE[id], `règle absente du catalogue : ${id}`);
    if (niveau) assert.equal(CATALOGUE[id].niveau, niveau, id);
  }
  for (const id of Object.keys(CATALOGUE)) assert.ok(trouvees.has(id), `règle du catalogue inconnue du code : ${id}`);
  assert.equal(fs.readFileSync(path.join(ici, '..', 'docs', 'regles.md'), 'utf8').replace(/\r\n/g, '\n'), documentRegles(), 'lancer : node scripts/doc-regles.js');
  assert.match(spawnSync(process.execPath, [cli, '--regles'], { encoding: 'utf8' }).stdout, new RegExp(`${Object.keys(CATALOGUE).length} règles`));
});

test('rapports JUnit et GitLab Code Quality, écriture dans un fichier avec --sortie', async () => {
  const { rapportJunit, rapportGitlab } = await import('../src/index.js');
  const dossier = site({ 'index.html': page('<p>Lorem ipsum & "x" <b>gras</b></p>'), 'propre.html': page('<p>Rien.</p>') });
  const resultat = controlerDossier(dossier, { professionnel: false, ignorer: ['referencement', 'typo', 'page/titre-en-double'] });
  const xml = rapportJunit(resultat);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<testsuites name="controle-site-fr"/);
  assert.match(xml, /<testsuite name="index\.html" tests="\d+" failures="[1-9]\d*"/);
  assert.match(xml, /<testsuite name="propre\.html" tests="1" failures="0"[^>]*>\n {4}<testcase name="aucun problème"/);
  assert.match(xml, /<failure message="[^"]*" type="alerte">/);
  assert.doesNotMatch(xml, /<b>|& /, 'texte échappé');
  const gitlab = rapportGitlab(resultat, { dossier: 'public/' });
  assert.ok(gitlab.length > 0);
  for (const p of gitlab) {
    assert.match(p.fingerprint, /^[0-9a-f]{32}$/);
    assert.ok(['major', 'minor', 'info'].includes(p.severity));
    assert.match(p.location.path, /^public\//);
  }
  assert.equal(new Set(gitlab.map((p) => p.fingerprint)).size, gitlab.length, 'empreintes uniques');
  // L'empreinte ne dépend pas du numéro de ligne.
  const decale = { ...resultat, problemes: resultat.problemes.map((p) => ({ ...p, ligne: (p.ligne ?? 1) + 5 })) };
  assert.deepEqual(rapportGitlab(decale, { dossier: 'public/' }).map((p) => p.fingerprint), gitlab.map((p) => p.fingerprint));

  const fichier = path.join(dossier, 'rapports', 'controle.xml');
  const r = spawnSync(process.execPath, [cli, dossier, '--junit', '--sortie', fichier, '--particulier'], { encoding: 'utf8', env: { ...process.env, GITHUB_ACTIONS: '', GITHUB_STEP_SUMMARY: '' } });
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /Rapport écrit dans/);
  assert.match(fs.readFileSync(fichier, 'utf8'), /<testsuites/);
  assert.equal(r.status, 1);
  assert.equal(spawnSync(process.execPath, [cli, dossier, '--junit', '--gitlab']).status, 2);
});

test('ligne de commande : --init crée le fichier de réglages, sans écraser', () => {
  const dossier = site({ 'index.html': page('<p>Rien.</p>') });
  const r = spawnSync(process.execPath, [cli, '--init', dossier], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  const config = JSON.parse(fs.readFileSync(path.join(dossier, '.controle-site-fr.json'), 'utf8'));
  assert.equal(config.$schema, 'https://unpkg.com/controle-site-fr/schema.json');
  assert.equal(spawnSync(process.execPath, [cli, dossier]).status, 0, 'le fichier créé est valide');
  assert.equal(spawnSync(process.execPath, [cli, '--init', dossier]).status, 2);
});

test('mentions légales : hébergeur, directeur de la publication et téléphone (LCEN, art. 1-1)', () => {
  const regles = (dossier, options) => controlerDossier(dossier, options).problemes.map((p) => p.regle).filter((r) => r.startsWith('legal/'));
  const vide = site({
    'index.html': page('<a href="mentions-legales.html">Mentions légales</a><p>SIRET&nbsp;: 732 829 320 00074</p>'),
    'mentions-legales.html': page('<p>Menuiserie Durand.</p>').replace('<h1>Titre</h1>', '<h1>Mentions légales</h1>'),
  });
  assert.deepEqual(regles(vide).sort(), ['legal/directeur-publication-absent', 'legal/hebergeur-absent', 'legal/telephone-absent']);
  // Un particulier peut rester anonyme, mais doit citer l'hébergeur (art. 1-1, II).
  assert.deepEqual(regles(vide, { professionnel: false }), ['legal/hebergeur-absent']);
  const complet = site({
    'index.html': page('<a href="mentions-legales.html">Mentions légales</a>'),
    'mentions-legales.html': page('<p>SIRET&nbsp;: 732 829 320 00074. Tél. +33 5 45 12 34 56. Directrice de publication&nbsp;: Anne Roy. Hébergé par Atelier Web.</p>').replace('<h1>Titre</h1>', '<h1>Mentions légales</h1>'),
  });
  assert.deepEqual(regles(complet), []);
});

test('mentions légales : la vraie page est préférée à un article qui en parle', () => {
  const dossier = site({
    'index.html': page('<a href="mentions-legales.html">Mentions légales</a><p>SIRET&nbsp;: 732 829 320 00074</p>'),
    'mentions-legales-obligatoires.html': page('<p>Guide : hébergeur, directeur de la publication, téléphone 05 45 12 34 56.</p>'),
    'mentions-legales.html': page('<p>Rien.</p>').replace('<h1>Titre</h1>', '<h1>Mentions légales</h1>'),
  });
  const visees = controlerDossier(dossier).problemes.filter((p) => p.regle === 'legal/hebergeur-absent').map((p) => p.fichier);
  assert.deepEqual(visees, ['mentions-legales.html']);
});

test('site : en-têtes de sécurité', () => {
  assert.doesNotMatch(ENTETES['Content-Security-Policy'], /unsafe-inline|unsafe-eval|\*/);
});

test('liens : page orpheline (aucune autre page n’y mène)', () => {
  const avec = (corps, tete = '') => page(corps, tete);
  const orph = (r) => r.problemes.filter((p) => p.regle === 'liens/page-orpheline').map((p) => p.fichier.replace(/\\/g, '/'));
  const fichiers = {
    'index.html': avec('<p><a href="/tarifs/">Nos tarifs</a> et <a href="contact.html#formulaire">le contact</a>.</p>'),
    'tarifs/index.html': avec('<p><a href="../index.html">Accueil</a> <a href="/tarifs/">Cette page</a>.</p>'),
    'contact.html': avec('<p id="formulaire"><a href="/">Accueil</a>.</p>'),
    'guide/index.html': avec('<p><a href="/guide/">Lien vers elle-même seulement</a>.</p>'),
    'merci.html': avec('<p>Merci.</p>', '<meta name="robots" content="noindex">'),
    '404.html': avec('<p>Introuvable.</p>'),
  };
  assert.deepEqual(orph(controlerDossier(site(fichiers))), ['guide/index.html']);
  assert.deepEqual(orph(controlerDossier(site({ 'index.html': avec('<p>Seule.</p>'), 'a.html': avec('<p>A.</p>') }))), []);
});

test('CLI : un gros rapport JSON envoyé dans un tube n’est pas coupé à 64 Ko', () => {
  const fichiers = {};
  for (let i = 0; i < 300; i++) fichiers[`p${i}.html`] = page(`<p><a href="absente-${i}.html">Page ${i}</a> Lorem ipsum.</p>`);
  const r = spawnSync(process.execPath, [cli, site(fichiers), '--json'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.ok(r.stdout.length > 65536, `sortie de ${r.stdout.length} caractères seulement`);
  assert.equal(JSON.parse(r.stdout).pages.length, 300);
  assert.equal(r.status, 1);
});

test('liens : « /de » trouve de.html même quand un dossier de/ existe', () => {
  const r = controlerDossier(site({ 'index.html': page('<p><a href="/de">Deutsch</a> <a href="/es/">Español</a></p>'), 'de.html': page('<p>DE</p>'), 'de/a.html': page('<p>A</p>'), 'es/b.html': page('<p>B</p>') }));
  assert.deepEqual(r.problemes.filter((p) => p.regle === 'liens/page-introuvable').map((p) => p.extrait), ['/es/']);
});

test('formulaires : pas de mention RGPD exigée pour une recherche ou un calcul', () => {
  const rgpd = (corps) => regles(page(corps)).filter((r) => r === 'formulaires/donnees-personnelles');
  assert.deepEqual(rgpd('<form method="post" action="/envoi"><label>Nom <input type="text" name="nom"></label></form>'), ['formulaires/donnees-personnelles']);
  assert.deepEqual(rgpd('<form id="calcul"><label>Message <textarea></textarea></label></form>'), ['formulaires/donnees-personnelles']);
  assert.deepEqual(rgpd('<form role="search" action="/recherche"><label>Recherche <input type="text" name="q"></label></form>'), []);
  assert.deepEqual(rgpd('<form action="/recherche"><label>Mot <input type="search" name="q"></label></form>'), []);
  assert.deepEqual(rgpd('<form id="des" novalidate><label>Nombre de dés <input type="text" inputmode="numeric"></label></form>'), []);
  assert.deepEqual(rgpd('<form id="mot"><label>Mot <input type="text" id="mot"></label></form>'), []);
});

test('dossier : ancres vers une autre page vérifiées après lecture de tout le site', () => {
  const dossier = site({
    'a.html': page('<a href="z.html#tarifs">Tarifs</a> <a href="z.html#absente">Absente</a>\n<!-- controle-site-fr ignorer-ligne-suivante liens/ancre-absente -->\n<a href="z.html#ignoree">Ignorée</a>'),
    'z.html': page('<h2 id="tarifs">Tarifs</h2> <a href="a.html">Retour</a>'),
  });
  const ancres = controlerDossier(dossier).problemes.filter((p) => p.regle === 'liens/ancre-absente');
  assert.deepEqual(ancres.map((p) => `${p.fichier} ${p.extrait}`), ['a.html z.html#absente']);
});

test('orthographe : mots inconnus signalés en conseil, noms propres et mots acceptés ignorés', () => {
  const connus = new Set(['bonjour', 'notre', 'atelier', 'est', 'ouvert', 'chez', "aujourd'hui", 'micro', 'entreprise', 'fichier', 'appeler', 'nous', 'les', 'artisans']);
  const correcteur = { correct: (m) => connus.has(m), suggest: (m) => (m === 'apeller' ? ['appeler'] : []) };
  const html = page('<p>Bonjour, notre atelier est ouvert aujourd’hui chez Dupont. Nous apeller ? micro-entreprise, zinguerie, les artisans, démoussage, remaniages, fichier .ics, 06 12 34 56 78, contact@dig16.fr</p>');
  const sans = controlerHtml(html).filter((p) => p.regle.startsWith('orthographe'));
  assert.equal(sans.length, 0, 'règle inactive sans correcteur');
  const avec = controlerHtml(html, { orthographe: correcteur, motsAcceptes: ['Zinguerie'] }).filter((p) => p.regle.startsWith('orthographe'));
  assert.deepEqual(avec.map((p) => p.message), ['Mot inconnu du dictionnaire : « apeller » (peut-être : appeler).']);
  assert.equal(avec[0].niveau, 'info');
});

test('orthographe : vrai dictionnaire français quand il est installé', async (t) => {
  const { chargerOrthographe } = await import('../src/index.js');
  let correcteur;
  try {
    correcteur = await chargerOrthographe();
  } catch (erreur) {
    assert.match(erreur.message, /npm install --save-dev dictionary-fr nspell/);
    return t.skip('dictionary-fr et nspell non installés');
  }
  const r = controlerHtml(page('<p>Notre entreprise s’est installée en Charente : appelez-nous, nous développons des sites. Une fautte de frappe.</p>'), { orthographe: correcteur });
  assert.deepEqual(r.filter((p) => p.regle === 'orthographe/mot-inconnu').map((p) => p.message.match(/« (.*?) »/)[1]), ['fautte']);
});

test('référencement : un élément interdit dans <head> fait perdre à Google ce qui le suit', () => {
  const p = (tete) => controlerHtml(`<!DOCTYPE html><html lang="fr"><head>\n${tete}\n</head><body><h1>Titre</h1></body></html>`).filter((x) => x.regle === 'referencement/entete-coupe');
  const META = '<title>Menuiserie Durand</title>\n<meta name="description" content="…">\n<link rel="canonical" href="https://www.durand.fr/">';
  const [coupe] = p(`<meta charset="utf-8">\n<IMG src="pixel.gif" alt="">\n${META}`);
  assert.equal(coupe.ligne, 3);
  assert.match(coupe.message, /<img>.*dont le titre, la description, l’adresse canonique\.$/);
  assert.match(p(`<title>T</title><iframe src="x"></iframe><meta name="robots" content="noindex">`)[0].message, /dont la consigne robots\./);
  // Du texte collé en clair, ou un caractère invisible : même effet.
  const [texte] = p(`<meta charset="utf-8">\n\ngoogle-site-verification=abc123\n${META}`);
  assert.deepEqual([texte.ligne, texte.extrait], [4, 'google-site-verification=abc123']);
  assert.match(p(`\uFEFF${META}`)[0].message, /^Un caractère invisible/);
  // Avant <head> : même les fichiers « UTF-8 avec BOM » mis bout à bout par PHP.
  const avant = (debut) => controlerHtml(`${debut}<head>${META}<link rel="canonical" href="/x"></head><body><h1>T</h1></body></html>`).map((x) => x.regle).filter((x) => x.startsWith('referencement/'));
  for (const debut of ['<!DOCTYPE html>\uFEFF<html lang="fr">', '\uFEFF\uFEFF<!DOCTYPE html><html lang="fr">', 'Bonjour<html lang="fr">']) assert.deepEqual(avant(debut), ['referencement/entete-coupe', 'referencement/canonique-multiple'], debut);
  for (const debut of ['\uFEFF<!DOCTYPE html>\n<html lang="fr">', '<?xml version="1.0"?><!DOCTYPE html><!--[if IE]><html class="ie"><![endif]--><html lang="fr">\n']) assert.deepEqual(avant(debut), ['referencement/canonique-multiple'], debut);
  // Après les balises utiles, ou dans <noscript> et <template> : rien n'est perdu.
  for (const tete of [`${META}\n<img src="pixel.gif" alt="">`, `<noscript><img src="pixel.gif" alt=""></noscript>${META}`, `<template><div></div></template>${META}`, `<!-- note -->\n${META}`, META, '']) assert.deepEqual(p(tete), [], tete);
  // </head> oublié : le corps de la page n'est pas l'en-tête.
  assert.deepEqual(controlerHtml(`<html lang="fr"><head>${META}<body><div>Bonjour</div><title>x</title></body></html>`).filter((x) => x.regle === 'referencement/entete-coupe'), []);
});

test('référencement : canonique, JSON-LD, hreflang (contrôles Lighthouse)', () => {
  const tete = (contenu) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Page</title>${contenu}</head><body><h1>Page</h1></body></html>`;
  const r = (contenu) => controlerHtml(tete(contenu)).map((p) => p.regle).filter((x) => x.startsWith('referencement/'));
  assert.deepEqual(r('<link rel="canonical" href="https://exemple.fr/"><link rel="alternate" hreflang="en-GB" href="https://exemple.fr/en/"><link rel="alternate" hreflang="x-default" href="https://exemple.fr/"><script type="application/ld+json">{"@type":"Organization"}</script>'), []);
  assert.deepEqual(r('<link rel="canonical" href="https://exemple.fr/"><link rel="canonical" href="https://exemple.fr/a/">'), ['referencement/canonique-multiple']);
  assert.deepEqual(r('<link rel="canonical" href="/contact/">'), ['referencement/canonique-invalide']);
  assert.deepEqual(r('<script type="application/ld+json">{"@type":"Organization",}</script>'), ['referencement/donnees-structurees-illisibles']);
  assert.deepEqual(r('<link rel="alternate" hreflang="en_GB" href="https://exemple.fr/en/">'), ['referencement/hreflang-invalide']);
});

test('référencement : page du plan du site marquée noindex', () => {
  const dossier = site({
    'index.html': page('<a href="merci.html">Merci</a>'),
    'merci.html': page('<p>Merci</p>').replace('<head>', '<head><meta name="robots" content="noindex">'),
    'sitemap.xml': '<?xml version="1.0"?>\n<urlset><url><loc>https://exemple.fr/</loc></url>\n<url><loc>https://exemple.fr/merci.html</loc></url></urlset>',
  });
  const r = controlerDossier(dossier).problemes.filter((p) => p.regle === 'referencement/plan-page-noindex');
  assert.deepEqual(r.map((p) => `${p.fichier}:${p.ligne}`), ['sitemap.xml:3']);
});

test('description : pas exigée sur une page noindex ni sur la page 404', () => {
  const sansDescription = (fichier, robots = '') =>
    controlerHtml(`<!doctype html><html lang="fr"><head><meta charset="utf-8">${robots}<title>Page</title></head><body><h1>Page</h1></body></html>`, { fichier }).map((p) => p.regle).filter((r) => r === 'page/description');
  assert.deepEqual(sansDescription('contact.html'), ['page/description']);
  assert.deepEqual(sansDescription('merci.html', '<meta name="robots" content="noindex">'), []);
  assert.deepEqual(sansDescription('404.html'), []);
});

test('référencement : dates <lastmod> du plan du site', async () => {
  const { dateDePlanValide } = await import('../src/regles/referencement.js');
  for (const d of ['2026', '2026-12', '2026-12-10', '2026-12-10T08:30+01:00', '2026-12-10T08:30:00Z', '2026-12-10T08:30:00.5-05:00']) assert.ok(dateDePlanValide(d), d);
  for (const d of ['10/12/2026', '2026-13-01', '2026-12-32', '2026-12-10 08:30', '2026-12-10T08:30', 'hier']) assert.ok(!dateDePlanValide(d), d);
  const dossier = site({
    'index.html': page('<p>Accueil</p>'),
    'sitemap.xml': '<?xml version="1.0"?>\n<urlset><url><loc>https://exemple.fr/</loc><lastmod>10/12/2026</lastmod></url>\n<url><loc>https://exemple.fr/</loc><lastmod>2999-01-01</lastmod></url></urlset>',
  });
  const r = controlerDossier(dossier).problemes.filter((p) => /plan-date/.test(p.regle)).map((p) => `${p.ligne} ${p.regle}`);
  assert.deepEqual(r, ['2 referencement/plan-date-invalide', '3 referencement/plan-date-future']);
});

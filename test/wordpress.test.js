// L'extension WordPress : ce qu'elle corrige, ce qu'elle ne touche jamais, et l'archive que l'on télécharge.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { moteur } from '../serveur/moteur.js';
import { parcourir } from '../serveur/parcours.js';
import { creerReleve } from '../site/scripts/communs/relire-site.js';
import { ARTICLES, PAGES, recette } from '../wordpress/demo.js';
import { archiver, fichiersDeLExtension, versionDeLExtension, versionsDeWordPress } from '../wordpress/fabriquer.js';
import { corrigerContenu, corrigerTitre, seVoit } from '../wordpress/source/contenu.js';
import { facteur } from '../wordpress/source/facteur.js';
import { verifierLien } from '../wordpress/source/liens.js';
import { appliquer, blocA, CONSIGNES, liensDuTexte, relireTexte, situer } from '../wordpress/source/texte.js';

const ici = (f) => fileURLToPath(new URL(`../wordpress/${f}`, import.meta.url));
const fichiers = new Map(await fichiersDeLExtension());
const texte = (nom) => fichiers.get(nom).toString('utf8');

test('extension : la typographie du texte est corrigée, une fois pour toutes', () => {
  const cas = [
    ['<!-- wp:paragraph -->\n<p>Un devis ? Appelez-nous !</p>\n<!-- /wp:paragraph -->', '<!-- wp:paragraph -->\n<p>Un devis&nbsp;? Appelez-nous&nbsp;!</p>\n<!-- /wp:paragraph -->'],
    ['<!-- wp:list --><ul><!-- wp:list-item --><li>Un ; deux : trois</li><!-- /wp:list-item --></ul><!-- /wp:list -->', '<!-- wp:list --><ul><!-- wp:list-item --><li>Un&nbsp;; deux&nbsp;: trois</li><!-- /wp:list-item --></ul><!-- /wp:list -->'],
    ['Vous hésitez ? Lisez « nos avis ».', 'Vous hésitez&nbsp;? Lisez «&nbsp;nos avis&nbsp;».'],
  ];
  for (const [avant, apres] of cas) {
    const r = corrigerContenu(avant);
    assert.equal(r.contenu, apres);
    assert.ok(r.passages.length > 0);
    assert.deepEqual(corrigerContenu(r.contenu), { contenu: apres, passages: [] }, 'une deuxième correction ne change rien');
  }
  assert.equal(corrigerTitre('Pourquoi nous choisir ?'), 'Pourquoi nous choisir\u00a0?', 'un titre garde le vrai caractère : WordPress peut le montrer tel quel');
});

test('extension : ni le code, ni les adresses, ni les codes courts, ni les blocs des autres ne changent', () => {
  for (const contenu of [
    '<!-- wp:html --><p>Libre ?</p><!-- /wp:html -->',
    '<!-- wp:code --><pre class="wp-block-code"><code>a ? b : c</code></pre><!-- /wp:code -->',
    '<!-- wp:yoast/faq-block {"questions":[{"question":["Combien ?"]}]} -->\n<div><strong>Combien ?</strong></div>\n<!-- /wp:yoast/faq-block -->',
    '<!-- wp:kadence/column --><div><p>Dehors ?</p></div><!-- /wp:kadence/column -->',
    '[contact-form-7 id="12" title="Contact : devis"]',
    '[vc_row css=".a{color: red;}"\n x="b : c"][/vc_row]',
    '<a href="https://exemple.test/?a=1&amp;b=2" title="Voir : ici">9:30</a> https://exemple.test/?x=1',
    '<!-- wp:latest-posts {"titre":"Lire : tout"} /-->',
    '<script>const a = b ? c : d;</script><style>a { color: red; }</style>',
    '[code]$a = $x ? 1 : 2;[/code]',
    '[vc_raw_html]a ? b : c[/vc_raw_html] [sourcecode language="php"]<b>x ? y : z</b>[/sourcecode]',
    '[accordion title="Délais ? <em>2 jours</em> !"]',
    '[tab title="Option [A] : prix ?"]',
    '$$a : b ? c$$ $latex x : y$ \\(a : b\\) {{ a ? b : c }} `a ? b : c`',
  ]) assert.deepEqual(corrigerContenu(contenu), { contenu, passages: [] });
  // Autour d'un code court, la phrase se corrige ; et ce qu'il entoure aussi, si c'est du texte.
  assert.equal(corrigerContenu('[row]Un devis ? [bouton titre="Ici : là"] Appelez ![/row]').contenu, '[row]Un devis&nbsp;? [bouton titre="Ici : là"] Appelez&nbsp;![/row]');
  assert.equal(corrigerContenu('Il l’a dit [d\'abord] : oui ?').contenu, 'Il l’a dit [d\'abord]&nbsp;: oui&nbsp;?');
});

test('extension : un texte se relit pendant qu’il s’écrit, et seulement lui', () => {
  const regles = (contenu, titre = 'Nos prix') => relireTexte({ titre, contenu }).points.map((p) => p.regle);
  assert.deepEqual(regles('<!-- wp:paragraph -->\n<p>Nous posons vos fenêtres en une journée.</p>\n<!-- /wp:paragraph -->'), [], 'ni les mentions légales, ni la description, ni le reste du site');
  assert.deepEqual(regles(''), [], 'une page encore vide n’a pas de faute');
  const contenu = '<!-- wp:paragraph -->\n<p>Lorem ipsum dolor sit amet.</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:paragraph -->\n<p>Un devis ? <a href="/contact/">Cliquez ici</a> ou <a href="#">le plan</a></p>\n<!-- /wp:paragraph -->\n\n<!-- wp:image -->\n<figure><img src="/photos/Chantier%20d%C3%A9t%C3%A9.jpg?v=2" alt=""/></figure>\n<!-- /wp:image -->';
  const r = relireTexte({ titre: 'Nos prix !', contenu });
  assert.deepEqual(r.points.map((p) => p.regle), ['brouillon/texte-oublie', 'liens/vide', 'liens/texte-vague', 'images/sans-description'], 'le plus grave d’abord');
  assert.equal(r.points.at(-1).extrait, 'Chantier dété.jpg', 'le nom du fichier se lit');
  for (const [i, mot] of [[0, '<p>Lorem'], [1, '<p>Un devis'], [3, '<img']]) assert.ok(contenu.startsWith(mot, r.points[i].position), `la faute ${i} est au bon endroit`);
  assert.deepEqual([r.titre, r.passages.length], ['Nos prix\u00a0!', 2], 'ce qui se corrige seul n’est plus une faute à montrer');
  assert.deepEqual(regles('<p>Rien.</p>', 'Nos prix\u00a0!'), [], 'l’espace insécable d’un titre est vue');
  assert.deepEqual(relireTexte({ titre: 'Lorem ipsum', contenu: '' }).points.map((p) => p.position), [-1], 'une faute du titre mène au titre');
  for (const consigne of Object.values(CONSIGNES)) assert.doesNotMatch(consigne, /<\w|alt=|&nbsp;/, 'dans l’éditeur, personne n’écrit de balises');
});

test('extension : une faute mène au bon bloc, et la correction ne touche que le texte', () => {
  const bloc = (name, texteDuBloc, innerBlocks = []) => ({ name, clientId: texteDuBloc, attributes: { content: texteDuBloc, reglage: { garde: true } }, innerBlocks });
  const serialiser = (b) => `[${b.attributes.content}${b.innerBlocks.map(serialiser).join('')}]`;
  const blocs = [bloc('p', 'Un'), bloc('liste', 'Deux', [bloc('ligne', 'Un'), bloc('ligne', 'Oui ?')])];
  const contenu = blocs.map(serialiser).join('\n\n');
  const places = situer(blocs, contenu, serialiser);
  assert.deepEqual(blocA(places, contenu.indexOf('Oui')), [1, 1]);
  assert.deepEqual(blocA(places, contenu.indexOf('Deux')), [1]);
  assert.deepEqual(blocA(places, contenu.lastIndexOf('Un')), [1, 0], 'deux blocs pareils ne sont pas confondus');
  assert.equal(blocA(places, contenu.indexOf('\n')), null);
  const relus = (fin) => [bloc('p', 'Un'), bloc('liste', 'Deux', [bloc('ligne', 'Un'), bloc('ligne', fin)])].map((b) => ({ ...b, clientId: 'autre' }));
  const faits = appliquer(blocs, relus('Oui ?'), relus('Oui\u00a0?'));
  assert.equal(faits[0], blocs[0], 'un bloc sans faute reste le même');
  assert.equal(faits[1].innerBlocks[0], blocs[1].innerBlocks[0]);
  assert.deepEqual([faits[1].clientId, faits[1].innerBlocks[1].clientId, faits[1].innerBlocks[1].attributes], ['Deux', 'Oui ?', { content: 'Oui\u00a0?', reglage: { garde: true } }]);
  assert.equal(appliquer(blocs, relus('Oui ?').slice(1), relus('Oui\u00a0?')), null, 'dans le doute, rien n’est remplacé bloc par bloc');
});

test('extension : les liens d’un texte sont suivis un par un, et un silence n’est pas une panne', async () => {
  const liens = liensDuTexte('<p><a href="/tarifs/#portes">Nos  <b>tarifs</b></a> <a href="/tarifs/">encore</a> <a href="#haut">haut</a> <a href="mailto:a@exemple.test">mail</a> <a href="tel:+33545000000">tél</a> <a href="[lien]">code court</a> <a href="https://www.fournisseur.test/a">eux</a></p>', 'https://www.boutique.test/brouillon/');
  assert.deepEqual(liens.map((l) => [l.adresse, l.texte]), [['https://www.boutique.test/tarifs/', 'Nos tarifs'], ['https://www.fournisseur.test/a', 'eux']]);
  const demandes = [];
  const outils = (repondre) => ({ chezNous: new URL('https://www.boutique.test/'), exacte: (a) => a, interroger: async (adresse, methode, _, { ailleurs } = {}) => { demandes.push(`${methode} ${ailleurs ? 'ailleurs' : 'ici'}`); return repondre(methode); } });
  const ici = (repondre) => verifierLien('https://www.boutique.test/a/', outils(repondre));
  const la = (repondre) => verifierLien('https://www.fournisseur.test/a', outils(repondre));
  assert.deepEqual(await ici(() => ({ code: 200 })), {});
  assert.deepEqual(await ici((m) => ({ code: m === 'HEAD' ? 404 : 200 })), {}, 'un serveur qui refuse HEAD n’est pas accusé');
  assert.match((await ici(() => ({ code: 404 }))).casse, /erreur 404/);
  assert.match((await la(() => ({ code: 410 }))).casse, /n’existe plus \(erreur 410\)/);
  assert.deepEqual(await la(() => ({ code: 403 })), {}, 'un refus aux robots n’est pas un lien cassé');
  assert.deepEqual(await la(() => { throw new Error('délai'); }), { muet: true });
  assert.match((await la(() => { throw Object.assign(new Error('inconnu'), { inconnu: true }); })).casse, /nom de domaine est inconnu/);
  assert.deepEqual(demandes.slice(0, 3), ['HEAD ici', 'HEAD ici', 'GET ici']);
});

test('extension : tout le site d’essai reste un contenu WordPress bien formé', () => {
  const blocs = (c) => c.match(/<!-- \/?wp:[\s\S]*?-->/g);
  for (const { nom, contenu } of [...PAGES, ...ARTICLES]) {
    const avant = contenu.join('\n\n');
    const { contenu: apres } = corrigerContenu(avant);
    assert.deepEqual(blocs(apres), blocs(avant), nom);
    assert.equal(apres.replace(/&nbsp;/g, ' ').replace(/« /g, '«').replace(/ »/g, '»'), avant.replace(/« /g, '«').replace(/ »/g, '»'), nom);
  }
});

// Un petit WordPress imaginaire : ses pages, et ce qu'il répond à qui n'est pas connecté.
const BASE = 'https://www.atelier.test';
const html = (titre, corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title></head><body><h1>${titre}</h1>${corps}</body></html>`;
function fauxWordPress({ ferme = false } = {}) {
  const pages = {
    '/': html('Atelier', '<a href="/tarifs/">Tarifs</a> <a href="/disparue/">Atelier</a> <a href="/non-choisie/">Blog</a> <a href="https://ailleurs.test/fini">Ailleurs</a>'),
    '/tarifs/': html('Tarifs', '<p>Un devis ?</p>'),
    '/non-choisie/': html('Blog', '<p>Lorem ipsum dolor sit amet.</p>'),
    '/robots.txt': 'User-agent: *\nDisallow: /tarifs/',
  };
  const journal = [];
  const aller = async (adresse, { method, credentials, headers }) => {
    const { pathname, searchParams } = new URL(adresse);
    journal.push({ pathname, method, credentials, entete: headers['X-Controle-Site-Fr'] });
    if (ferme && credentials === 'omit') return new Response('', { status: 503 });
    if (searchParams.get('preview')) return credentials === 'same-origin' ? new Response(html('Brouillon', '<p>Lorem ipsum dolor sit amet.</p>'), { headers: { 'content-type': 'text/html' } }) : new Response('', { status: 404 });
    return pathname in pages ? new Response(method === 'HEAD' ? null : pages[pathname], { headers: { 'content-type': pathname.endsWith('.txt') ? 'text/plain' : 'text/html; charset=utf-8' } }) : new Response('', { status: 404 });
  };
  return { aller, journal };
}
async function relire({ choisies, autresSites = true, avecConnexion = () => false, ...site }) {
  const { aller, journal } = fauxWordPress(site);
  const demandes = [];
  const outils = facteur({ base: BASE, avecConnexion, aller, attente: 1, demanderA: async (a) => { demandes.push(a); return { code: 404 }; } });
  const releve = creerReleve(moteur);
  const lues = [];
  await parcourir(`${BASE}/`, async (e) => { if (e.type === 'page') lues.push(e.url.slice(BASE.length)); releve.recevoir(e); }, { outils, choisies, autresSites, parallele: 4 });
  return { journal, demandes, lues, outils, regles: releve.rapport().problemes.map((p) => `${p.regle} ${p.adresse || ''}`.trim()) };
}

test('extension : seules les pages choisies sont lues, comme un visiteur, et leurs liens vérifiés', async () => {
  const { journal, demandes, lues, regles } = await relire({ choisies: [`${BASE}/tarifs/`] });
  assert.deepEqual(lues, ['/', '/tarifs/']);
  assert.ok(journal.every((j) => j.credentials === 'omit' && j.entete === '1'));
  assert.ok(regles.some((r) => r.startsWith('liens/page-introuvable')), regles.join('\n'));
  assert.ok(regles.some((r) => r.startsWith('liens/externe-introuvable')), regles.join('\n'));
  assert.ok(!regles.some((r) => r.startsWith('brouillon/')), 'la page non choisie n’est pas relue');
  assert.deepEqual(demandes, ['https://ailleurs.test/fini'], 'WordPress n’est interrogé qu’une fois par adresse');
});

test('extension : sans accord, aucun autre site n’est interrogé', async () => {
  const { demandes, regles } = await relire({ choisies: [], autresSites: false });
  assert.deepEqual(demandes, []);
  assert.ok(!regles.some((r) => r.startsWith('liens/externe')));
});

test('extension : un brouillon et un site fermé au public se lisent avec la connexion', async () => {
  const brouillon = `${BASE}/?page_id=7&preview=true`;
  const ouvert = await relire({ choisies: [brouillon], avecConnexion: (a) => String(a) === brouillon });
  assert.ok(ouvert.lues.includes('/?page_id=7&preview=true') && ouvert.regles.some((r) => r.startsWith('brouillon/texte-oublie')));
  assert.equal(ouvert.outils.estFerme(), false);
  const ferme = await relire({ choisies: [`${BASE}/tarifs/`], ferme: true });
  assert.deepEqual(ferme.lues, ['/', '/tarifs/']);
  assert.equal(ferme.outils.estFerme(), true);
});

// Un site dont chaque page répond ce qu'on lui demande : pages[chemin] = le HTML, un numéro d'erreur, ou une suite de réponses.
async function lireSite(pages, { choisies = Object.keys(pages).filter((p) => p !== '/' && !p.includes('.')).map((p) => BASE + p), demanderA = async () => ({ code: 200 }) } = {}) {
  const appels = [];
  const aller = async (adresse, { method }) => {
    const { origin, pathname } = new URL(adresse);
    if (origin !== BASE) throw new TypeError('Failed to fetch'); // un autre site : le navigateur refuse
    appels.push(`${method} ${pathname}`);
    const r = Array.isArray(pages[pathname]) ? pages[pathname].shift() : pages[pathname] ?? 404;
    return typeof r === 'number' ? new Response('', { status: r }) : new Response(method === 'HEAD' ? null : r, { headers: { 'content-type': pathname.includes('.') ? 'text/xml' : 'text/html' } });
  };
  const releve = creerReleve(moteur);
  await parcourir(`${BASE}/`, async (e) => releve.recevoir(e), { outils: facteur({ base: BASE, avecConnexion: () => false, aller, attente: 1, demanderA }), choisies, parallele: 4 });
  return { appels, ...releve.rapport() };
}

test('extension : un serveur débordé est attendu, et une page illisible est dite', async () => {
  const { pages, fin, note, appels } = await lireSite({ '/': html('Atelier', ''), '/a/': [429, 503, html('A', '')], '/b/': 500, '/c/': html('C', '') });
  assert.deepEqual(pages.map((p) => p.nom).sort(), ['/a/', '/c/', 'Accueil']);
  assert.equal(appels.filter((a) => a === 'GET /a/').length, 3);
  assert.deepEqual(fin.illisibles, [{ adresse: `${BASE}/b/`, code: 500 }]);
  assert.match(note, /1\u00a0page n’a pas pu être lue : \/b\/ \(erreur 500\)\./);
  const tenace = await lireSite({ '/': html('Atelier', ''), ...Object.fromEntries(['/a/', '/b/', '/c/', '/d/', '/e/'].map((p) => [p, 429])) });
  assert.match(tenace.note, /5\u00a0pages n’ont pas pu être lues : .+ et 2 autres\./);
});

test('extension : les mentions légales sont relues même si personne ne les a choisies', async () => {
  const site = { '/': html('Atelier', '<a href="/mentions-legales/">Mentions légales</a>'), '/mentions-legales/': html('Mentions légales', '<p>Éditeur : Atelier</p>'), '/a/': html('A', '') };
  const complet = await lireSite(site, { choisies: [`${BASE}/a/`] });
  assert.ok(complet.problemes.some((p) => p.regle.startsWith('legal/')));
  assert.deepEqual(complet.nonRelues, []);
  assert.deepEqual((await lireSite({ ...site, '/mentions-legales/': 500 }, { choisies: [`${BASE}/a/`] })).nonRelues, ['legal'], 'sans elles, le rapport ne dit pas « rien à signaler »');
  assert.deepEqual((await lireSite(site, { choisies: [] })).pages.length, 1, 'une seule page demandée : elle seule est lue');
});

test('extension : avec ou sans www, c’est le même site ; un domaine mort est signalé, un silence non', async () => {
  const autre = BASE.replace('www.', '');
  const { problemes, fin } = await lireSite({ '/': html('Atelier', `<a href="${autre}/perdue/">Un</a> <a href="https://mort.test/">Deux</a> <a href="https://muet.test/">Trois</a>`) }, {
    demanderA: async (a) => (a.includes('mort') ? { code: 0, inconnu: true } : { code: 0, inconnu: false }),
  });
  assert.ok(problemes.some((p) => p.regle === 'liens/page-introuvable' && p.adresse === `${autre}/perdue/`));
  assert.deepEqual(problemes.filter((p) => p.regle.startsWith('liens/externe')).map((p) => p.adresse), ['https://mort.test/']);
  assert.equal(fin.liens.verifies, 2, 'une adresse restée muette n’est pas comptée comme vérifiée');
});

test('extension : dans un réseau de sites rangés en dossiers, le plan du voisin n’est pas pris pour le nôtre', async () => {
  const plan = (chemin) => `<?xml version="1.0"?><urlset><url><loc>${BASE}${chemin}</loc></url></urlset>`;
  const appels = [];
  const pages = { '/blog/': html('Blog', ''), '/robots.txt': `Sitemap: ${BASE}/sitemap.xml`, '/sitemap.xml': plan('/voisin/'), '/blog/wp-sitemap.xml': plan('/blog/') };
  const aller = async (adresse) => { const { pathname } = new URL(adresse); appels.push(pathname); return pathname in pages ? new Response(pages[pathname], { headers: { 'content-type': pathname.endsWith('/') ? 'text/html' : 'text/plain' } }) : new Response('', { status: 404 }); };
  await parcourir(`${BASE}/blog/`, async () => {}, { outils: facteur({ base: `${BASE}/blog/`, avecConnexion: () => false, aller, demanderA: async () => ({ code: 200 }) }), choisies: [], plans: [`${BASE}/blog/wp-sitemap.xml`] });
  assert.ok(appels.includes('/blog/wp-sitemap.xml') && !appels.includes('/sitemap.xml') && !appels.includes('/voisin/'), appels.join(' '));
});

test('extension : une correction invisible sur la page affichée est reconnue', () => {
  const { passages } = corrigerContenu('<p>L’avis d’un client ? Oui !</p>');
  assert.equal(seVoit(passages, '<p>L&#8217;avis d&#8217;un client&nbsp;? Oui&nbsp;!</p>'), true);
  assert.equal(seVoit(passages, '<p>L’avis d’un client ? Oui !</p>'), false, 'un constructeur de pages montre encore l’ancien texte');
  assert.equal(seVoit([], '<p>Rien</p>'), true);
});

test('extension : l’archive contient tout, se relit, et reste la même d’une fabrication à l’autre', async () => {
  assert.deepEqual([...fichiers.keys()].filter((f) => !f.startsWith('polices/')), ['controle-site-fr.css', 'controle-site-fr.js', 'controle-site-fr.php', 'ecran.css', 'editeur.css', 'editeur.js', 'licences.txt', 'readme.txt']);
  const liste = [...fichiers].map(([nom, octets]) => [`controle-site-fr/${nom}`, octets]);
  const archive = archiver(liste);
  assert.ok(archive.equals(archiver([...await fichiersDeLExtension()].map(([nom, octets]) => [`controle-site-fr/${nom}`, octets]))));
  assert.ok(archive.length < 1_000_000, `${archive.length} octets`);
  // Relue avec la table de l'archive, comme le fait WordPress.
  const fin = archive.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  let p = archive.readUInt32LE(fin + 16);
  for (const [nom, octets] of liste) {
    const taille = archive.readUInt16LE(p + 28);
    assert.equal(archive.toString('utf8', p + 46, p + 46 + taille), nom);
    const debut = archive.readUInt32LE(p + 42);
    const corps = debut + 30 + archive.readUInt16LE(debut + 26);
    assert.ok(zlib.inflateRawSync(archive.subarray(corps, corps + archive.readUInt32LE(p + 20))).equals(octets), nom);
    assert.equal(archive.readUInt32LE(p + 16), zlib.crc32(octets));
    p += 46 + taille;
  }
});

test('extension : une feuille de style qui reste dans sa bulle, des polices jointes, un script sans surprise', () => {
  const css = texte('controle-site-fr.css');
  assert.ok(!/@font-face|@view-transition|prefers-color-scheme/.test(css));
  assert.ok(!/(?:^|[},\s])(?:html|body)\s*[{,]/.test(css), css.match(/.{40}(?:^|[},\s])(?:html|body)\s*[{,].{40}/)?.[0]);
  assert.ok(css.includes(':host{') && css.includes('.extension{'));
  for (const [, police] of texte('ecran.css').matchAll(/url\(([^)]+)\)/g)) assert.ok(fichiers.has(police), police);
  for (const nom of ['controle-site-fr.js', 'editeur.js']) {
    const js = texte(nom);
    assert.ok(!/\(\?<[!=]/.test(js), `${nom} se lit dans un Safari d’avant 2023`);
    assert.ok(!/\beval\(|new Function\(|document\.write\(/.test(js), nom);
  }
  // Dans l'éditeur, la feuille ne touche qu'à notre volet.
  const editeur = texte('editeur.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '');
  for (const [, selecteurs] of editeur.matchAll(/([^{}]+)\{/g)) for (const un of selecteurs.split(',')) assert.match(un.trim(), /^\.csf-|^@/, un);
  for (const paquet of ['he', 'image-size', 'node-html-parser', 'path-browserify']) assert.ok(texte('licences.txt').includes(`\n${paquet} `), paquet);
});

test('extension : la fiche de l’annuaire et le programme disent la même chose', () => {
  const php = texte('controle-site-fr.php');
  const fiche = texte('readme.txt');
  const entete = (source, nom) => new RegExp(`^(?: \\* )?${nom}:\\s+(.+)$`, 'm').exec(source)?.[1].trim();
  assert.equal(entete(php, 'Plugin Name'), /^=== (.+) ===/.exec(fiche)[1]);
  assert.equal(entete(fiche, 'Stable tag'), versionDeLExtension());
  assert.ok(php.includes(`'CONTROLE_SITE_FR_VERSION', '${versionDeLExtension()}'`));
  assert.equal(entete(php, 'Requires at least'), entete(fiche, 'Requires at least'));
  assert.equal(entete(php, 'Requires PHP'), entete(fiche, 'Requires PHP'));
  assert.ok(fiche.includes(`= ${versionDeLExtension()} =`), 'nouveautés de la version');
  assert.ok(entete(fiche, 'Tags').split(',').length <= 5);
  const [, court] = /\n\n(.+)\n\n== Description ==/.exec(fiche);
  assert.ok(court.length <= 150, `${court.length} caractères`);
  // Les mots cités dans la fiche sont ceux que l'écran affiche vraiment.
  const ecran = texte('controle-site-fr.js') + texte('editeur.js') + php;
  for (const mots of ['Relire le site', 'Vérifier aussi les liens vers d’autres sites', 'La règle en détail', 'Mon site n’est pas encore ouvert au public', 'Contrôle du site', 'Contrôle du texte', 'Corriger la typographie', 'Vérifier les liens']) {
    assert.ok(fiche.includes(mots) && ecran.includes(mots), mots);
    assert.ok(mots === 'La règle en détail' || fs.readFileSync(ici('fiche-francaise.txt'), 'utf8').includes(mots), mots);
  }
});

test('extension : la recette du site d’essai est complète', () => {
  const r = recette();
  assert.equal(r.landingPage, '/wp-admin/tools.php?page=controle-site-fr');
  assert.ok(r.steps.some((s) => s.step === 'installPlugin' && s.pluginData.url.endsWith('/wordpress/controle-site-fr.zip')));
  assert.ok(r.steps.every((s) => !JSON.stringify(s).includes('undefined')));
});

test('extension : le PHP se lit sans erreur', { skip: spawnSync('php', ['-v']).status !== 0 && 'PHP absent' }, () => {
  const r = spawnSync('php', ['-l', ici('controle-site-fr.php')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('extension : les versions annoncées sont les mêmes partout, et les captures sont celles de cette version', () => {
  const version = versionDeLExtension();
  const php = texte('controle-site-fr.php');
  const lisez = texte('readme.txt');
  const francais = fs.readFileSync(ici('fiche-francaise.txt'), 'utf8');
  assert.match(lisez, new RegExp(`^Stable tag: ${version.replace(/\./g, '\\.')}\r?$`, 'm'));
  assert.ok(lisez.includes(`= ${version} =`), 'le journal de readme.txt décrit cette version');
  const { depuis, essaye, php: phpMini } = versionsDeWordPress();
  assert.match(php, new RegExp(`\\* Requires at least:\\s+${depuis}\r?$`, 'm'));
  assert.match(php, new RegExp(`\\* Requires PHP:\\s+${phpMini}\r?$`, 'm'));
  for (const ligne of [`Requires at least: ${depuis}`, `Tested up to: ${essaye}`, `Requires PHP: ${phpMini}`, `Stable tag: ${version}`]) assert.ok(francais.includes(ligne), ligne);
  assert.ok(fs.readFileSync(ici('../.github/workflows/wordpress.yml'), 'utf8').includes(`--wp ${depuis} --php ${phpMini}`), 'le plus ancien WordPress accepté est bien celui que l’on essaie');
  const captures = JSON.parse(fs.readFileSync(ici('annuaire/captures.json'), 'utf8'));
  assert.equal(captures.version, version, 'à refaire : node scripts/captures-wordpress.mjs');
  for (const { fichier } of Object.values(captures.images)) assert.ok(fs.existsSync(ici(`../site/public/apercus/${fichier}`)), fichier);
  for (const f of ['icon.svg', 'icon-128x128.png', 'icon-256x256.png', 'banner-772x250.png', 'banner-1544x500.png', 'screenshot-1.png', 'screenshot-2.png', 'screenshot-3.png', 'screenshot-4.png']) assert.ok(fs.existsSync(ici(`annuaire/${f}`)), f);
  assert.deepEqual(JSON.parse(fs.readFileSync(ici('annuaire/blueprints/blueprint.json'), 'utf8')), recette(null), 'à refaire : node scripts/captures-wordpress.mjs');
});

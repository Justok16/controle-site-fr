// Relit web/ comme un visiteur : npm run web && npm test --prefix interface
// Chaque page est ouverte sur ordinateur et sur téléphone, en clair et en sombre, avec et sans animations.
// Un défaut d'accessibilité (axe-core), un débordement, une erreur de script ou une faute de HTML (Nu Html Checker du W3C) arrête la publication.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { entetesDe } from '../site/entetes.js';

const requerir = createRequire(import.meta.url);
const { chromium } = requerir('playwright');
const AXE = requerir('axe-core').source;
const VNU = requerir('vnu-jar');
const racine = fileURLToPath(new URL('../', import.meta.url));
const web = path.join(racine, 'web');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', webp: 'image/webp', mp4: 'video/mp4', json: 'application/json' };
const ECRANS = [
  { nom: 'ordinateur, clair', viewport: { width: 1440, height: 900 }, colorScheme: 'light' },
  { nom: 'ordinateur, sombre', viewport: { width: 1280, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce' },
  { nom: 'téléphone, clair', viewport: { width: 390, height: 844 }, colorScheme: 'light', hasTouch: true },
  { nom: 'petit téléphone, sombre', viewport: { width: 320, height: 640 }, colorScheme: 'dark', reducedMotion: 'reduce', hasTouch: true },
];

// Les mêmes en-têtes de sécurité qu'en ligne : un script que la politique bloquerait est vu ici.
const serveur = http.createServer((q, r) => {
  const chemin = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  let fichier = path.join(web, chemin);
  if (fichier.endsWith(path.sep)) fichier += 'index.html';
  if (!path.extname(fichier)) fichier += '.html'; // « /guides » est servi par guides.html, comme en ligne
  for (const [nom, valeur] of Object.entries(entetesDe(chemin))) r.setHeader(nom, valeur);
  if (!fichier.startsWith(web) || !fs.existsSync(fichier)) { r.statusCode = 404; r.end(); return; }
  r.setHeader('content-type', TYPES[fichier.split('.').pop()] || 'application/octet-stream');
  r.end(fs.readFileSync(fichier));
});
await new Promise((pret) => serveur.listen(0, '127.0.0.1', pret));
const base = `http://localhost:${serveur.address().port}/`;

const defauts = [];
const pages = fs.readdirSync(web, { recursive: true }).map((f) => String(f).split(path.sep).join('/')).filter((f) => f.endsWith('.html') && !/^(google\w+|feuille)\.html$/.test(f));

/** Le test d'accessibilité, avec un petit site d'essai à la place du moteur : une page fautive, une page propre, puis les liens, qu'il n'attend pas. */
async function essayerAccessibilite(onglet, verifier) {
  const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Essai</title></head><body><h1>Essai</h1>${corps}</body></html>`;
  const evenements = [
    { type: 'depart', url: 'https://essai.test/', limite: 25 },
    { type: 'page', url: 'https://essai.test/', html: page('<a href="/contact"><img src="logo.png" alt=""></a><h4>Suite</h4><p>Texte , mal ponctué.</p><p>Une page courte, mais assez longue pour être montrée dans le rapport.</p>'), connues: 2 },
    { type: 'page', url: 'https://essai.test/contact', html: page('<p>Bonjour.</p>').replace('Essai<', 'Contact<'), connues: 2 },
    { type: 'liens', verifies: 0, total: 40 },
  ];
  await onglet.route('https://essai.test/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"/>' }));
  await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
  await onglet.fill('#url', 'essai.test');
  await onglet.click('#lancer');
  await onglet.waitForSelector('#resultat .recommencer');
  await onglet.locator('.copie').scrollIntoViewIfNeeded();
  await onglet.waitForSelector('.copie.prete', { timeout: 15000 });
  await verifier('rapport d’accessibilité');
  const vu = await onglet.evaluate(() => ({ titre: document.querySelector('#resultat h2').textContent, constats: document.querySelectorAll('#resultat .constat').length, main: document.querySelectorAll('#resultat .a-la-main li').length, criteres: (document.querySelector('#resultat').textContent.match(/RGAA, critère/g) || []).length, article: Boolean(document.querySelector('.article').offsetParent) }));
  if (!/obstacle/.test(vu.titre) || vu.constats !== 2 || vu.criteres !== 2 || vu.main !== 8 || vu.article) defauts.push(`rapport d’accessibilité : inattendu, ${JSON.stringify(vu)}`);
  await onglet.unroute('**/api/site?*');
}

/** « Absent de Google » : un site fermé, puis un site ouvert. Le plus grave se lit d'abord, et la recherche « site: » porte le bon nom. */
async function essayerGoogle(onglet, verifier) {
  const texte = 'Menuisier à Ruffec, escaliers et fenêtres sur mesure. '.repeat(5);
  const page = (chemin, titre, tete = '') => ({ type: 'page', url: `https://www.essai.test${chemin}`, html: `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title>${tete}</head><body><h1>${titre}</h1><p>${texte}</p></body></html>`, connues: 2 });
  const fin = (robots, plan) => ({ type: 'fin', url: 'https://www.essai.test/', robots, mentions: null, bloque: false, pages: 2, connues: 2, refusees: 0, plan, liens: { trouves: 2, verifies: 2, externes: 0 } });
  const essais = [
    [[page('/', 'Accueil', '<meta name="robots" content="noindex">'), page('/contact', 'Contact'), fin('User-agent: PerplexityBot\nDisallow: /', null)], 'Votre site est fermé à Google', 2, 'Corrigez d’abord'],
    [[page('/', 'Durand, menuisier à Ruffec'), page('/contact', 'Contact'), fin(null, 2)], 'Rien n’empêche Google de lire votre site', 0, 'Rien ne le bloque'],
  ];
  for (const [evenements, titre, fautes, conseil] of essais) {
    await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
    await onglet.fill('#url', 'essai.test');
    await onglet.click('#lancer');
    await onglet.waitForFunction((t) => document.querySelector('#resultat h2')?.textContent === t, titre, { timeout: 15000 });
    await verifier(`bilan Google : ${titre}`);
    const vu = await onglet.evaluate(() => ({ etats: [...document.querySelectorAll('#resultat .etat')].map((e) => e.textContent), lien: document.querySelector('#resultat [data-recherche]').href, suite: document.querySelector('#resultat .et-maintenant dl').textContent, article: Boolean(document.querySelector('.article').offsetParent) }));
    if (vu.etats.filter((e) => e === 'À corriger').length !== fautes || (fautes && vu.etats[0] !== 'À corriger') || !vu.lien.endsWith('?q=site%3Aessai.test') || !vu.suite.includes(conseil) || !vu.article) defauts.push(`bilan Google : inattendu, ${JSON.stringify(vu)}`);
    await onglet.unroute('**/api/site?*');
  }
}

/** La page européenne : une boutique allemande, un site qui refuse la lecture, puis les mots officiels dans une autre langue. */
async function essayerBoutonUE(onglet, verifier) {
  const page = (corps, pied) => JSON.stringify({ type: 'page', url: 'https://www.essai.test/', html: `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Muster Keramik</title><link rel="stylesheet" href="/wp-content/plugins/woocommerce/a.css"></head><body><a href="/warenkorb">Warenkorb</a><button>In den Warenkorb</button>${corps}<footer>${pied}</footer></body></html>`, connues: 1 });
  const fin = JSON.stringify({ type: 'fin', url: 'https://www.essai.test/', robots: null, mentions: null, bloque: false, pages: 1, connues: 1, refusees: 0, plan: null, liens: { trouves: 0, verifies: 0, externes: 0 } });
  for (const [corps, titre] of [
    [`${page('<h1>Schalen</h1>', '<a href="/widerrufsrecht">Widerrufsrecht</a>')}\n${fin}\n`, 'There is a link, but it is not clear enough'],
    [`${JSON.stringify({ type: 'erreur', erreur: 'Ce site refuse d’être lu automatiquement (code 403).' })}\n`, null],
  ]) {
    await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: corps }));
    await onglet.fill('#url', 'essai.test');
    await onglet.click('#lancer');
    await onglet.waitForFunction((t) => (t ? document.querySelector('#resultat h2')?.textContent === t : document.querySelector('#url-erreur').textContent), titre, { timeout: 15000 });
    await verifier(`bilan européen : ${titre || 'refus'}`);
    const vu = await onglet.textContent(titre ? '#resultat' : '#url-erreur');
    if (!titre && await onglet.isVisible('#resultat')) defauts.push('bilan européen : un refus laisse un cadre vide');
    if (titre && !/What to do with WooCommerce.+Order withdrawal.+Read the official help/.test(vu)) defauts.push('bilan européen : l’aide de WooCommerce manque');
    if (/[«»]|\b(?:boutique|lecture|site refuse d|pages? lues?)\b|[éèêà]/.test(vu)) defauts.push(`bilan européen : du français dans la page anglaise, ${vu.slice(0, 300)}`);
    await onglet.unroute('**/api/site?*');
  }
  const lignes = () => onglet.locator('#table-dates tbody tr:not([hidden])').count();
  await onglet.fill('#table-dates-filtre', 'AUSTRIA');
  if (await lignes() !== 1) defauts.push('tableau des pays : « AUSTRIA » devrait donner une ligne');
  await onglet.fill('#table-dates-filtre', 'Atlantis');
  await verifier('tableau des pays, sans réponse');
  if (await onglet.isVisible('#table-dates')) defauts.push('tableau des pays : un tableau vide reste affiché');
  await onglet.fill('#table-dates-filtre', '');
  const suite = onglet.locator('#table-dates + .suite-tableau button');
  if (await suite.isVisible()) {
    const avant = await lignes();
    await suite.click();
    if (avant !== 6 || await lignes() !== 24) defauts.push(`tableau des pays : ${avant} lignes, puis ${await lignes()}`);
  } else if (await lignes() !== 24) defauts.push('tableau des pays : des lignes manquent sur ordinateur');
  await onglet.selectOption('#langue', 'pl');
  const mots = await onglet.evaluate(() => ['d-lien', 'd-confirmer', 'd-phrase'].map((i) => { const e = document.getElementById(i); return `${e.lang} ${e.textContent.slice(0, 24)}`; }));
  if (mots[0] !== 'pl odstąp od umowy tutaj' || !mots[1].startsWith('pl potwierdź') || !mots[2].startsWith('pl ')) defauts.push(`mots officiels : ${mots.join(' | ')}`);
  await onglet.click('#d-confirmer');
  await onglet.waitForTimeout(1500);
  await verifier('mots officiels en polonais');
}

/** Les pages d'un pays : une boutique sans bouton, un refus, puis l'exemple que l'on essaie. Aucun mot d'une autre langue. */
async function essayerPays(onglet, verifier, langue) {
  const t = {
    es: { absent: 'No se ha encontrado el botón de desistimiento', aide: /Qué hacer con WooCommerce.+Desistimiento de pedidos.+Leer la ayuda oficial/, textes: '#copiar', accuse: /^Asunto: hemos recibido su desistimiento.+Alix <b>Martin<\/b>/, corps: '<a href="/carrito">Carrito</a><button>Añadir al carrito</button><h1>Cuencos</h1>', intrus: /\b(?:the|read|und|nicht|boutique|lecture|pages? lues?)\b|[èêà]/ },
    de: { absent: 'Kein Widerrufsbutton gefunden', aide: /So geht es mit WooCommerce.+„Widerruf“.+Offizielle Hilfe lesen/, textes: '#muster', accuse: /^Betreff: Ihr Widerruf ist bei uns eingegangen.+Alix <b>Martin<\/b>/, corps: '<a href="/warenkorb">Warenkorb</a><button>In den Warenkorb</button><h1>Schalen</h1>', intrus: /\b(?:the|read|boutique|lecture|pages? lues?)\b|[éèêà]/ },
  }[langue];
  const fin = { type: 'fin', url: 'https://www.essai.test/', robots: null, mentions: null, bloque: false, pages: 1, connues: 1, refusees: 0, plan: null, liens: { trouves: 0, verifies: 0, externes: 0 } };
  const page = { type: 'page', url: 'https://www.essai.test/', html: `<!doctype html><html lang="${langue}"><head><meta charset="utf-8"><title>Keramik</title><link rel="stylesheet" href="/wp-content/plugins/woocommerce/a.css"></head><body>${t.corps}</body></html>`, connues: 1 };
  for (const evenements of [[page, fin], [{ type: 'erreur', erreur: 'Ce site refuse d’être lu automatiquement (code 403).' }]]) {
    const lu = evenements.length > 1;
    await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
    await onglet.fill('#url', 'essai.test');
    await onglet.click('#lancer');
    await onglet.waitForFunction((titre) => (titre ? document.querySelector('#resultat h2')?.textContent === titre : document.querySelector('#url-erreur')?.textContent), lu ? t.absent : '', { timeout: 15000 });
    await verifier(`${langue}, ${lu ? 'bilan' : 'refus'}`);
    const vu = await onglet.textContent(lu ? '#resultat' : '#url-erreur');
    if (lu && !t.aide.test(vu)) defauts.push(`${langue} : l’aide de WooCommerce manque`);
    if (lu && !await onglet.evaluate((ancre) => document.querySelector(`#resultat a[href="${ancre}"]`) && document.querySelector(ancre), t.textes)) defauts.push(`${langue} : les textes à copier ne sont pas au bout du bouton`);
    if (t.intrus.test(vu)) defauts.push(`${langue} : une autre langue dans le bilan, ${vu.slice(0, 300)}`);
    await onglet.unroute('**/api/site?*');
  }
  await onglet.fill('#d-nom', 'Alix <b>Martin</b>');
  await onglet.click('#d-confirmer');
  const accuse = await onglet.textContent('#d-accuse');
  if (!t.accuse.test(accuse)) defauts.push(`${langue} : accusé de réception inattendu, ${accuse.slice(0, 200)}`);
  await verifier(`${langue}, exemple confirmé`);
}

/** Le bouton de rétractation : une boutique sans lien, une boutique en règle, puis l'exemple que l'on essaie dans la page. */
async function essayerRetractation(onglet, verifier) {
  const page = (chemin, corps, pied = '') => ({ type: 'page', url: `https://www.essai.test${chemin}`, html: `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Durand Céramique</title></head><body><a href="/panier">Panier</a>${corps}<footer>${pied}</footer></body></html>`, connues: 2 });
  const achat = '<h1>Bols</h1><button>Ajouter au panier</button>';
  const lien = '<a href="/retractation">Renoncer au contrat ici</a>';
  const formulaire = '<h1>Renoncer au contrat</h1><form><label>Nom <input name="nom"></label><label>Commande <input name="commande"></label><label>E-mail <input name="email"></label><button>Confirmer la rétractation</button></form>';
  const fin = { type: 'fin', url: 'https://www.essai.test/', robots: null, mentions: null, bloque: false, pages: 2, connues: 2, refusees: 0, plan: null, liens: { trouves: 0, verifies: 0, externes: 0 } };
  const essais = [
    [[page('/', achat), page('/cgv', '<h1>CGV</h1><p>14 jours.</p>'), fin], 'Pas de bouton de rétractation trouvé', 'À corriger', true],
    [[page('/', achat, lien), page('/retractation', formulaire, lien), fin], 'Le bouton de rétractation est en place', null, false],
  ];
  for (const [evenements, titre, premier, textes] of essais) {
    await onglet.route('**/api/site?*', (r) => r.fulfill({ contentType: 'application/x-ndjson', headers: { 'access-control-allow-origin': '*' }, body: `${evenements.map((e) => JSON.stringify(e)).join('\n')}\n` }));
    await onglet.fill('#url', 'essai.test');
    await onglet.click('#lancer');
    await onglet.waitForFunction((t) => document.querySelector('#resultat h2')?.textContent === t, titre, { timeout: 15000 });
    await verifier(`bilan rétractation : ${titre}`);
    const vu = await onglet.evaluate(() => ({ etats: [...document.querySelectorAll('#resultat .etat')].map((e) => e.textContent), textes: Boolean(document.querySelector('#resultat a[href="#copier"]')) }));
    if ((premier ? vu.etats[0] !== premier : vu.etats.includes('À corriger')) || vu.textes !== textes) defauts.push(`bilan rétractation : inattendu, ${JSON.stringify(vu)}`);
    await onglet.unroute('**/api/site?*');
  }
  await onglet.fill('#d-nom', 'Alix <b>Martin</b>');
  await onglet.click('#d-confirmer');
  const recu = await onglet.textContent('#d-accuse');
  if (!recu.includes('Alix <b>Martin</b>') || !recu.includes(String(new Date().getFullYear()))) defauts.push(`exemple de rétractation : accusé inattendu, ${recu.slice(0, 200)}`);
  await verifier('exemple de rétractation');
}

/** Les contrôles, repliés sur une ligne : un lien vers l'un d'eux l'ouvre, une recherche aussi, et tout reste lisible déplié. */
async function essayerRegles(onglet, verifier, ou) {
  await onglet.evaluate(() => { location.hash = 'imagesfichier-absent'; });
  await onglet.waitForFunction(() => document.querySelector('#imagesfichier-absent .pli').open, null, { timeout: 5000 }).catch(() => defauts.push(`${ou} : le lien vers une règle ne l’ouvre pas`));
  await onglet.fill('#filtre', ou.startsWith('en/') ? 'security headers' : 'hsts');
  const vues = await onglet.evaluate(() => [...document.querySelectorAll('.regle:not([hidden])')].map((r) => r.querySelector('.pli').open));
  if (!vues.length || vues.length > 3 || vues.includes(false)) defauts.push(`${ou} : la recherche n’ouvre pas sa réponse (${vues.length} règles)`);
  await onglet.fill('#filtre', '');
  await onglet.evaluate(() => { for (const d of document.querySelectorAll('.pli')) d.open = true; });
  await verifier('règles dépliées');
}

/** Du générateur de mentions légales à celui de la politique : les coordonnées suivent, puis disparaissent de l'adresse ; tout se remplit. */
async function essayerConfidentialite(onglet, verifier, ou) {
  await onglet.goto(`${base}generateur-mentions-legales`);
  for (const [id, valeur] of [['nom', 'Camille Durand'], ['adresse', '12 rue des Artisans, 16700 Ruffec'], ['courriel', 'contact@essai.test']]) await onglet.fill(`#${id}`, valeur);
  await onglet.selectOption('#hebergeur', 'vercel');
  await onglet.click('#vers-confidentialite');
  await onglet.waitForSelector('#donnees');
  await onglet.selectOption('#messagerie', 'europe');
  await onglet.waitForSelector('#manques.bon', { timeout: 5000 }).catch(() => defauts.push(`${ou} : les coordonnées ne suivent pas`));
  if (await onglet.evaluate(() => location.hash)) defauts.push(`${ou} : les coordonnées restent dans l’adresse`);
  for (const v of ['lettre', 'candidatures', 'maps', 'stripe']) await onglet.check(`input[value="${v}"]`);
  // Un service sans l'usage qui va avec est signalé ; la messagerie est demandée.
  if (!/Clients, commandes et factures.*Stripe/.test(await onglet.textContent('#manques'))) defauts.push(`${ou} : Stripe sans « Clients » n’est pas signalé`);
  await onglet.check('input[value="clients"]');
  await onglet.selectOption('#messagerie', 'google');
  await onglet.selectOption('#mesure', 'google');
  const vu = await onglet.evaluate(() => ({ texte: document.querySelector('#apercu').textContent, phrases: document.querySelectorAll('#phrases .phrase').length, manque: document.querySelectorAll('#apercu .manque, #phrases .manque').length, bandeau: !document.querySelector('#alerte-accord').hidden }));
  if (!/Vercel.*Google.*Stripe peuvent/.test(vu.texte) || vu.phrases !== 4 || vu.manque || !vu.bandeau) defauts.push(`${ou} : politique inattendue, ${JSON.stringify(vu).slice(0, 300)}`);
  await verifier('politique remplie');
  // Un autre outil, un autre hébergeur : le formulaire demande ce qui manque, et la page le dit.
  await onglet.selectOption('#mesure', 'accord');
  await onglet.selectOption('#hebergeur', 'autre');
  await onglet.waitForSelector('#autre-transfert', { timeout: 3000 }).catch(() => defauts.push(`${ou} : le pays de l’hébergeur n’est pas demandé`));
  await verifier('politique, questions en plus');
  for (const [id, valeur] of [['outil', 'Hotjar'], ['duree-outil', 'un an'], ['autre-hebergeur', 'Essai Hosting']]) await onglet.fill(`#${id}`, valeur);
  for (const [id, valeur] of [['autre-transfert', 'clauses'], ['outil-transfert', 'cadre']]) await onglet.selectOption(`#${id}`, valeur);
  const suite = await onglet.evaluate(() => ({ bon: document.querySelector('#manques').classList.contains('bon'), texte: document.querySelector('#apercu').textContent }));
  if (!suite.bon || !/Essai Hosting peut traiter des données hors/.test(suite.texte) || !/Hotjar/.test(suite.texte)) defauts.push(`${ou} : questions en plus ignorées`);
}

/** La page corrigée du rapport d'exemple : elle s'affiche, on passe d'une faute à l'autre, chacune mène à sa correction. */
async function essayerCopie(onglet, verifier, ou) {
  const copie = onglet.locator('.copie');
  await copie.scrollIntoViewIfNeeded();
  await onglet.waitForSelector('.copie.prete', { timeout: 15000 });
  await verifier('page corrigée');
  const etat = () => onglet.evaluate(() => ({
    ici: document.querySelector('.copie-ici').textContent,
    note: document.querySelector('.copie-notes .actif .main').textContent,
    notes: document.querySelectorAll('.copie-notes li').length,
    traits: document.querySelector('.copie iframe').contentDocument.documentElement.lastElementChild.shadowRoot.querySelectorAll('.pastille').length,
    scripts: document.querySelector('.copie iframe').contentDocument.scripts.length,
  }));
  const debut = await etat();
  if (debut.notes < 6 || debut.traits !== debut.notes || debut.scripts || !debut.ici.startsWith('1 sur')) defauts.push(`${ou} : page corrigée inattendue, ${JSON.stringify(debut)}`);
  await onglet.click('.copie-pas button:last-child');
  const suite = await etat();
  if (!suite.ici.startsWith('2 sur') || suite.note === debut.note) defauts.push(`${ou} : « Suivante » ne montre pas la faute d’après, ${JSON.stringify(suite)}`);
  await onglet.locator('.copie-notes .actif .lien').click();
  const mene = await onglet.evaluate(() => document.activeElement?.closest('.constat')?.id);
  if (mene !== 'constat-imagesfichier-absent') defauts.push(`${ou} : « Comment corriger » mène à ${mene}`);
  const taille = onglet.locator('.copie-tailles button').last();
  if (await taille.isVisible()) {
    await taille.click();
    const large = await onglet.evaluate(() => document.querySelector('.copie iframe').contentWindow.innerWidth);
    if (large !== 390) defauts.push(`${ou} : la taille « Téléphone » mesure ${large} pixels`);
    await onglet.locator('.copie-tailles button').first().click();
  }
  // Un numéro posé sur la page mène à son annotation.
  await onglet.locator('.copie-prise').nth(2).click();
  if (!(await etat()).ici.startsWith('3 sur')) defauts.push(`${ou} : le numéro 3 ne se choisit pas sur la page`);
  // « Tout le site » ne montre que ce qui ne tient à aucune page ; une autre page, choisie sur la planche, prend la place de l'accueil.
  await onglet.locator('.planche .feuillet').first().click();
  const seul = await onglet.locator('.constat h3').first().textContent();
  if (!seul.startsWith('robots.txt')) defauts.push(`${ou} : « Tout le site » commence par ${seul}`);
  await onglet.locator('.planche .feuillet').nth(2).click();
  await onglet.waitForFunction(() => document.querySelector('.copie').hidden || (document.querySelector('.copie.prete') && !/accueil/.test(document.querySelector('.copie h3').textContent)), null, { timeout: 15000 });
  if (await copie.isHidden()) defauts.push(`${ou} : la deuxième page ne s’affiche pas`);
  await onglet.locator('.choix-en-cours button').click();
}

async function relire(navigateur, ecran) {
  const contexte = await navigateur.newContext({ ...ecran, bypassCSP: false });
  const onglet = await contexte.newPage();
  let ou = '';
  // L'animation d'une page à l'autre est un décor : sur une machine chargée, le navigateur y renonce et le dit. Ce n'est pas une panne.
  onglet.on('pageerror', (e) => { if (!/^Transition was (?:aborted|skipped)/.test(e.message)) defauts.push(`${ou} : erreur de script, ${e.message}`); });
  onglet.on('console', (m) => { if (m.type() === 'error') defauts.push(`${ou} : console, ${m.text().slice(0, 200)}`); });
  const verifier = async (quoi) => {
    ou = `${quoi} (${ecran.nom})`;
    await onglet.mouse.move(0, 0);
    // Une couleur mesurée au milieu d'un fondu est fausse : on attend la fin des animations.
    await onglet.evaluate(() => { for (const a of document.getAnimations()) { try { a.finish(); } catch { a.cancel(); } } });
    const { coupes, violations, largeur } = await onglet.evaluate(async (axe) => {
      if (!window.axe) (0, eval)(axe);
      const r = await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
      // Un mot écrit dans un dessin et coupé par le bord de sa feuille ne fait pas déborder la page : on le mesure à part, dans les unités du dessin.
      const coupes = [...document.querySelectorAll('svg text')].filter((t) => { const b = t.getBBox(); const v = t.ownerSVGElement.viewBox.baseVal; return b.width && v.width && (b.x < v.x || b.x + b.width > v.x + v.width); }).map((t) => t.textContent);
      return { coupes, largeur: document.documentElement.scrollWidth - document.documentElement.clientWidth, violations: r.violations.map((v) => `${v.id} : ${v.nodes.length} fois, ${v.nodes[0].target.join(' ')}`) };
    }, AXE);
    for (const v of violations) defauts.push(`${ou} : accessibilité, ${v}`);
    if (largeur > 0) defauts.push(`${ou} : déborde de ${largeur} pixels`);
    for (const t of new Set(coupes)) defauts.push(`${ou} : « ${t} » est coupé par le bord de son dessin`);
  };
  for (const page of pages) {
    ou = `${page} (${ecran.nom})`;
    await onglet.goto(base + page.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, ''), { waitUntil: 'load' });
    await verifier(page);
    if (/(regles|rules)\.html$/.test(page)) await essayerRegles(onglet, verifier, ou);
    if (page === 'tester-accessibilite-site.html') await essayerAccessibilite(onglet, verifier);
    if (page === 'mon-site-n-apparait-pas-sur-google.html') await essayerGoogle(onglet, verifier);
    if (page === 'bouton-retractation-obligatoire.html') await essayerRetractation(onglet, verifier);
    if (page === 'en/eu-withdrawal-button-checker.html') await essayerBoutonUE(onglet, verifier);
    if (/^(?:es|de)\//.test(page)) await essayerPays(onglet, verifier, page.slice(0, 2));
    if (page === 'generateur-politique-confidentialite.html') await essayerConfidentialite(onglet, verifier, ou);
    if (page !== 'index.html') continue;
    // Le rapport d'exemple : la partie la plus riche du site, fabriquée par le vrai outil.
    // Une adresse vide ou incomplète se dit sous le champ, sans rien charger.
    for (const [texte, attendu] of [['', /^Écrivez d’abord/], ['mon site', /^Cette adresse est incomplète/], ['contact@durand.fr', /^C’est une adresse e-mail/]]) {
      await onglet.fill('#url', texte);
      await onglet.click('#lancer');
      const dit = await onglet.textContent('#url-erreur');
      if (!attendu.test(dit) || await onglet.isVisible('#resultat')) defauts.push(`${ou} : adresse « ${texte} », message « ${dit} »`);
    }
    await verifier('adresse incomplète');
    await onglet.fill('#url', '');
    if (await onglet.isVisible('#url-erreur')) defauts.push(`${ou} : le message reste après la correction`);
    await onglet.click('#exemple');
    await onglet.waitForSelector('#resultat .constats');
    await verifier('rapport d’exemple');
    await essayerCopie(onglet, verifier, `page corrigée (${ecran.nom})`);
    // Un rapport occupe la page : l'accueil replié, la page corrigée dès le premier écran, ou presque, l'alerte la plus urgente en tête.
    const vu = await onglet.evaluate(() => ({
      accueil: [...document.querySelectorAll('.partie')].filter((p) => p.offsetParent).length,
      copie: (document.querySelector('.copie').getBoundingClientRect().top + scrollY) / innerHeight,
      ecrans: (document.querySelector('.constat').getBoundingClientRect().top + scrollY) / innerHeight,
      premiere: document.querySelector('.constat h3').textContent,
    }));
    if (vu.accueil) defauts.push(`${ou} : l’accueil n’est pas replié sous le rapport`);
    if (vu.copie > 1.75) defauts.push(`${ou} : la page corrigée commence à ${vu.copie.toFixed(1)} écrans`);
    if (vu.ecrans > 3.5) defauts.push(`${ou} : la première correction est à ${vu.ecrans.toFixed(1)} écrans`);
    if (!vu.premiere.startsWith('robots.txt')) defauts.push(`${ou} : l’alerte la plus urgente n’est pas en tête (${vu.premiere})`);
    await onglet.click('.recommencer button');
    if (await onglet.evaluate(() => document.activeElement?.id) !== 'url') defauts.push(`${ou} : « Relire un autre site » ne ramène pas à l’adresse`);
    const plier = onglet.locator('.voir-planche');
    if (await plier.isVisible()) { await plier.click(); if (await onglet.locator('.planche li:visible').count() !== await onglet.locator('.planche li').count()) defauts.push(`${ou} : « Voir les pages » n’en montre pas toutes`); }
  }
  await contexte.close();
}

/** Le validateur du W3C, sur cet ordinateur : le service en ligne est arrêté depuis le 20 décembre 2026. */
const valider = () => new Promise((fini) => {
  execFile('java', ['-jar', VNU.vnuJar || VNU, '--format', 'json', '--errors-only', '--skip-non-html', '--stdout', web], { maxBuffer: 1e8 }, (erreur, sortie) => {
    if (erreur && !sortie) { defauts.push(`validateur HTML : ${erreur.message}`); fini(); return; }
    for (const m of JSON.parse(sortie).messages) if (!/google\w+\.html$/.test(m.url)) defauts.push(`${m.url.replace(/^.*\/web\//, '')}:${m.lastLine} : HTML, ${m.message}`);
    fini();
  });
});

const navigateur = await chromium.launch();
await Promise.all([valider(), ...ECRANS.map((e) => relire(navigateur, e))]);
await navigateur.close();
serveur.close();
for (const d of defauts) console.log(`✗ ${d}`);
console.log(`${pages.length} pages sur ${ECRANS.length} écrans : ${defauts.length} défaut(s).`);
process.exitCode = defauts.length ? 1 : 0;

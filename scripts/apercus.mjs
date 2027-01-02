// Fabrique les images de partage (site/public/apercus/*.png) et l'icône : node scripts/apercus.mjs
// Playwright n'est pas une dépendance du projet : il faut l'avoir installé à part (npm i -g playwright).
// site/apercus.json garde l'empreinte de ce qui est dessiné ; un test signale une image en retard.
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { construire } from '../site/construire.js';
import { entetesDe } from '../site/entetes.js';
import { LOGO, enClair, sansBalises } from '../site/gabarit.js';
import { COPIES } from '../site/vitrine.js';

const racine = fileURLToPath(new URL('../', import.meta.url));
export const nomImage = (chemin) => chemin.replace(/\.html$/, '').replace(/\//g, '-');

/** Ce que montre la feuille blanche : [avant, faute, correction, après]. Sans faute, la ligne est juste. */
const EXTRAITS = {
  'index.html': ['Devis gratuit et sans ', 'engagment', 'engagement', ', sous 48 h.'],
  'regles.html': ['<img src="chantier.jpg"', ' ', 'alt="…"', '>'],
  'etude-sites-artisans.html': ['Conformément à l’article ', '6', '1-1', ' de la loi n° 2004-575'],
  'generateur-mentions-legales.html': ['Directeur de la publication : ', '[votre nom]', 'Camille Durand', ''],
  'generateur-politique-confidentialite.html': ['Vos données sont gardées ', 'indéfiniment', 'trois ans au plus', '.'],
  'mention-rgpd-formulaire-contact.html': ['Vos réponses sont lues par ', 'nous', 'Durand Menuiserie', ', et personne d’autre.'],
  'verifier-mentions-legales.html': ['Ce site est hébergé par ', ' ', 'le nom ?', ''],
  'adresse-hebergeur-mentions-legales.html': ['Ce site est hébergé par ', 'OVH', 'OVH SAS, 59100 Roubaix', ''],
  'mentions-legales-obligatoires.html': ['Conformément à l’article ', '6', '1-1', ' de la loi n° 2004-575'],
  'bandeau-cookies-obligatoire.html': ['En continuant, vous ', 'acceptez', 'choisissez', ' les cookies.'],
  'checklist-mise-en-ligne.html': ['Bienvenue chez ', 'Votre entreprise', 'Durand Menuiserie', ''],
  'texte-alternatif-image.html': ['alt="', 'IMG_2043', 'Escalier en chêne', '"'],
  'espace-insecable.html': ['À partir de 1', ' ', 'insécable', '200 € TTC'],
  'bouton-retractation-obligatoire.html': ['Livraison\u2003CGV\u2003', 'Retours', 'Renoncer au contrat ici', '\u2003Contact'],
  'mon-site-n-apparait-pas-sur-google.html': ['Visibilité du site\u00a0: ', 'privé', 'public', '.'],
  'verifier-liens-casses.html': ['mon-site.fr/', 'tarif', 'tarifs', '.html'],
  'tester-accessibilite-site.html': ['<button>', ' ', 'Envoyer', '</button>'],
  'verifier-siret.html': ['SIRET 732 829 320 000', '47', '74', ''],
  'corriger-typographie.html': ['Rendez-vous à 9', ':', 'h', '30 !'],
  'exemples-mentions-legales.html': ['Camille Durand', ' ', 'EI', ', 12 rue des Artisans, 16700 Ruffec'],
  'extension-wordpress.html': ['Un projet', ' ', 'insécable', '? Venez le dessiner avec nous.'],
  'controler-site-ligne-de-commande.html': ['8 alertes\u00a0: la mise en ligne ', 'continue', 's’arrête', '.'],
  'assistants-ia.html': ['Votre site est ', 'sûrement en règle', 'à revoir', ' : 5 alertes.'],
  'presse.html': ['Une étoile, ', 'sa vous dit', 'ça vous dit', '\u00a0?'],
  'nouveautes.html': ['Mis à jour le 2 janvier ', '2026', '2027', '.'],
  'guides.html': ['Notre ', 'nouveau', 'nouvel', ' atelier ouvre lundi.'],
  'en/index.html': ['Devis gratuit et sans ', 'engagment', 'engagement', ', sous 48 h.'],
  'en/rules.html': ['<img src="chantier.jpg"', ' ', 'alt="…"', '>'],
  'en/eu-withdrawal-button-checker.html': ['Delivery\u2003Terms\u2003', 'Returns', 'withdraw from contract here', '\u2003Contact'],
  'es/boton-de-desistimiento.html': ['Envíos\u2003Condiciones\u2003', 'Devoluciones', 'Desistir del contrato aquí', ''],
  'de/widerrufsbutton-pruefen.html': ['Versand\u2003AGB\u2003', 'Widerrufsrecht', 'Vertrag widerrufen', '\u2003Impressum'],
  'en/study.html': ['Conformément à l’article ', '6', '1-1', ' de la loi n° 2004-575'],
};
/** Le rapport d'exemple, ouvert pour de vrai dans le site fabriqué : la page corrigée de l'accueil. */
async function photographier(navigateur, dossier, sortie) {
  const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2' };
  const serveur = http.createServer((q, r) => {
    const { pathname } = new URL(q.url, 'http://x');
    const fichier = path.join(dossier, pathname === '/' ? 'index.html' : path.extname(pathname) ? pathname : `${pathname}.html`);
    for (const [nom, valeur] of Object.entries(entetesDe(pathname))) r.setHeader(nom, valeur);
    if (!fs.existsSync(fichier)) { r.statusCode = 404; r.end(); return; }
    r.setHeader('content-type', TYPES[fichier.split('.').pop()] || 'application/octet-stream');
    r.end(fs.readFileSync(fichier));
  });
  await new Promise((pret) => serveur.listen(0, '127.0.0.1', pret));
  for (const { fichier, sombre, telephone, largeur, hauteur } of COPIES) {
    const contexte = await navigateur.newContext({ viewport: telephone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: sombre ? 'dark' : 'light', reducedMotion: 'reduce' });
    const onglet = await contexte.newPage();
    await onglet.goto(`http://localhost:${serveur.address().port}/`);
    await onglet.click('#exemple');
    await onglet.locator('.copie').scrollIntoViewIfNeeded();
    await onglet.waitForSelector('.copie.prete');
    await onglet.waitForTimeout(600);
    const feuille = onglet.locator('.copie-feuille');
    const { width, height } = await feuille.boundingBox();
    if (Math.abs(width - largeur) > 1 || Math.abs(height - hauteur) > 1) throw new Error(`${fichier} mesure ${width} × ${height} : à reporter dans COPIES (site/vitrine.js)`);
    await onglet.addStyleTag({ content: '.copie-feuille{border-radius:0!important;box-shadow:none!important}' }).catch(() => {});
    const photo = (await feuille.screenshot()).toString('base64');
    await contexte.close();
    // Trois fois plus légère en WebP : c'est le navigateur qui convertit, sans autre outil.
    const atelier = await navigateur.newPage();
    const webp = await atelier.evaluate(async (source) => {
      const image = new Image();
      image.src = `data:image/png;base64,${source}`;
      await image.decode();
      const toile = new OffscreenCanvas(image.width, image.height);
      toile.getContext('2d').drawImage(image, 0, 0);
      const octets = new Uint8Array(await (await toile.convertToBlob({ type: 'image/webp', quality: 0.88 })).arrayBuffer());
      return btoa(Array.from(octets, (o) => String.fromCharCode(o)).join(''));
    }, photo);
    await atelier.close();
    fs.writeFileSync(path.join(sortie, fichier), Buffer.from(webp, 'base64'));
  }
  serveur.close();
}
/** Ce que montre cette photo : une image en retard sur le code est signalée par un test. */
export const empreinteCopie = () => {
  const empreinte = crypto.createHash('sha256');
  const lire = (f) => fs.readFileSync(path.join(racine, 'site', f), 'utf8').replace(/\r/g, ''); // Windows ajoute les siens
  for (const f of ['exemple.js', 'annotations.js', 'copie.js', 'reperer.js', 'vraie-page.js']) empreinte.update(lire(`scripts/communs/${f}`));
  for (const regle of lire('style.css').match(/^ *\.copie.*$/gm)) empreinte.update(regle);
  return empreinte.digest('hex').slice(0, 12);
};

const html = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const STYLE = `
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#1b45a0;color:#fff;font-family:Atkinson,sans-serif;position:relative;overflow:hidden}
.logo{font:700 40px Bricolage;font-stretch:85%;letter-spacing:-.01em;position:absolute;left:72px;top:56px}.logo-o{position:relative}.logo-o svg{position:absolute;left:0;top:-4px;width:100%;overflow:visible}.logo-o path{fill:none;stroke:#ff9aa8;stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}
h1{font:700 92px/1.02 Bricolage;font-stretch:80%;letter-spacing:-.02em;position:absolute;left:72px;right:72px;top:140px;text-wrap:balance}
h1.long{font-size:78px}h1 span{white-space:nowrap}
.feuille{position:absolute;left:72px;right:72px;bottom:-14px;height:226px;background:#fff;color:#0f1b33;border-radius:6px 6px 0 0;padding:0 56px;display:flex;align-items:center;font-size:38px;white-space:nowrap;box-shadow:0 24px 60px rgba(5,15,45,.35)}
.feuille.code{font-family:AtkinsonMono,monospace;font-size:36px}
.faute{position:relative;color:#5b6680;white-space:pre}.faute .trait{position:absolute;left:-8px;right:-8px;top:46%;height:18px;width:calc(100% + 16px)}
.faute b{position:absolute;left:50%;transform:translateX(-50%) rotate(-3deg);bottom:78%;font:400 40px Ecole;color:#c91c34;white-space:nowrap}
.trait path{fill:none;stroke:#c91c34;stroke-width:4;stroke-linecap:round;vector-effect:non-scaling-stroke}`;

function dessin(page) {
  const h1 = sansBalises(page.h1).replace(/\u202f/g, '\u00a0');
  const [avant, faute, juste, apres] = EXTRAITS[page.chemin] || EXTRAITS['index.html'];
  const vide = faute.trim() === '';
  return `<h1 class="${h1.length > 46 ? 'long' : ''}">${html(h1).replace(/\S+-\S+/g, '<span>$&</span>')}</h1><div class="feuille${/[<=]/.test(avant) ? ' code' : ''}"><p>${html(avant)}<span class="faute">${vide ? '<span style="padding:0 34px"></span>' : html(faute)}<svg class="trait" viewBox="0 0 100 18" preserveAspectRatio="none"><path d="${vide ? 'M12 2 50 16 88 2' : 'M1 11C20 5 34 14 52 8S84 6 99 10'}"/></svg><b>${html(juste)}</b></span>${html(apres)}</p></div>`;
}

// Une police modifiée change aussi le dessin.
const POLICES = fs.readdirSync(path.join(racine, 'site/public/polices')).filter((f) => f.endsWith('.woff2')).sort().map((f) => fs.readFileSync(path.join(racine, 'site/public/polices', f)));
export const empreinteImage = (page) => {
  const empreinte = crypto.createHash('sha256').update(STYLE + LOGO + dessin(page));
  POLICES.forEach((p) => empreinte.update(p));
  return empreinte.digest('hex').slice(0, 12);
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const temporaire = fs.mkdtempSync(path.join(os.tmpdir(), 'apercus-'));
  const { pages } = await construire(temporaire);
  const polices = fs.readFileSync(path.join(racine, 'site/style.css'), 'utf8').match(/@font-face\s*{[^}]+}/g).join('\n').replace(/url\((['"]?)(?:\.\/)?polices\//g, (_, q) => `url(${q}${pathToFileURL(path.join(racine, 'site/public/polices')).href}/`);
  const sortie = path.join(racine, 'site/public/apercus');
  // Les photos de l'extension se refont à part, dans un vrai WordPress : scripts/captures-wordpress.mjs.
  fs.mkdirSync(sortie, { recursive: true });
  for (const f of fs.readdirSync(sortie).filter((n) => !n.startsWith('wordpress-'))) fs.rmSync(path.join(sortie, f));
  const navigateur = await chromium.launch();
  const onglet = await navigateur.newPage({ viewport: { width: 1200, height: 630 } });
  const montrer = async (corps, style = STYLE) => {
    const f = path.join(temporaire, '_image.html');
    fs.writeFileSync(f, `<!doctype html><meta charset="utf-8"><style>${polices}${style}</style><body>${corps}`);
    await onglet.goto(pathToFileURL(f).href);
    await onglet.evaluate(() => document.fonts.ready);
  };
  const empreintes = {};
  for (const page of pages) {
    await montrer(LOGO + dessin(page));
    // Un mot coupé par le bord ne se voit qu'une fois partagé : la fabrication s'arrête avant.
    const coupe = await onglet.evaluate(() => { const f = document.querySelector('.feuille').getBoundingClientRect(); return [...document.querySelectorAll('.feuille p, .faute b')].map((e) => e.getBoundingClientRect()).some((r) => r.left < f.left + 12 || r.right > f.right - 12) || [...document.querySelectorAll('h1, h1 span')].some((e) => e.getBoundingClientRect().right > 1200 - 40 || e.scrollWidth > e.clientWidth + 1 && e.tagName === 'H1'); });
    if (coupe) throw new Error(`${page.chemin} : un mot sort de l'image, à raccourcir dans EXTRAITS`);
    await onglet.screenshot({ path: path.join(sortie, `${nomImage(page.chemin)}.png`) });
    empreintes[page.chemin] = empreinteImage(page);
  }
  await photographier(navigateur, temporaire, sortie);
  empreintes.copie = empreinteCopie();
  await onglet.setViewportSize({ width: 180, height: 180 });
  await montrer(fs.readFileSync(path.join(racine, 'site/public/icone.svg'), 'utf8').replace('<svg', '<svg width="180" height="180"'), 'body{margin:0;background:#1b45a0}svg{display:block}');
  await onglet.screenshot({ path: path.join(racine, 'site/public/icone-180.png') });
  await navigateur.close();
  fs.rmSync(temporaire, { recursive: true, force: true });
  fs.writeFileSync(path.join(racine, 'site/apercus.json'), `${JSON.stringify(empreintes, null, 2)}\n`);
  console.log(`${pages.length} images écrites, le ${enClair(new Date().toISOString().slice(0, 10))}.`);
}

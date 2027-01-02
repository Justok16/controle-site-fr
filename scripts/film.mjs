// Filme l'outil pour de vrai, du site tapé au rapport : node scripts/film.mjs
// Fabrique les deux films de la page « Presse » (site/public/medias/), leurs affiches, leur durée (site/film.json) et l'animation du README (docs/demo.gif).
// « large » : articles, README, YouTube ; « haut » : un écran de téléphone. Il faut Playwright et ffmpeg, installés à part.
// Rien n'est joué : c'est l'interface publiée, et le même moteur que le serveur. Seul le site relu est imaginaire, servi d'ici sans réseau.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { relireSite } from '../serveur/site.js';
import { construire } from '../site/construire.js';
import { EXEMPLE } from '../site/scripts/communs/exemple.js';

const HOTE = 'https://www.menuiserie-durand.test';
const ADRESSE = 'www.menuiserie-durand.test';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png', webp: 'image/webp' };
const typeDe = (fichier) => TYPES[path.extname(fichier).slice(1)] || 'application/octet-stream';
const ffmpeg = (...options) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...options]);
const pause = (ms) => new Promise((ok) => { setTimeout(ok, ms); });

/** Le moteur du serveur, devant un site qui n'existe que dans ce dépôt. Chaque page met un peu de temps à venir, comme en vrai. */
const fichierDe = (url) => decodeURIComponent(new URL(url).pathname.slice(1)) || 'index.html';
const absent = () => Object.assign(new Error('Le site a répondu par une erreur (404).'), { code: 404 });
const rangs = new Map();
const outils = {
  adresseSure: async (adresse) => new URL(/^https?:/.test(adresse) ? adresse : `https://${adresse}`),
  telecharger: async (url) => {
    const fichier = fichierDe(url);
    if (!EXEMPLE[fichier] || fichier === 'robots.txt') throw absent();
    rangs.set(fichier, rangs.size);
    await pause(200 + 130 * rangs.get(fichier)); // l'une après l'autre : on voit les pages se poser
    const texte = EXEMPLE[fichier];
    return { url: String(url), texte, entetes: {}, duree: 180 };
  },
  interroger: async (url) => ({ code: fichierDe(url) in EXEMPLE ? 200 : 404, taille: 0 }),
  lireRobots: async () => null,
  controlerHebergement: async () => ({ constats: [], vus: ['L’adresse en http mène bien à la version sécurisée', 'Pages compressées pour aller plus vite'] }),
  chercherEntreprise: async (numero) => ({ numero, trouvee: false }),
};

async function servirLeSite() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'film-'));
  await construire(dossier);
  const serveur = http.createServer((q, r) => {
    const { pathname } = new URL(q.url, 'http://x');
    const fichier = path.join(dossier, pathname === '/' ? 'index.html' : path.extname(pathname) ? pathname : `${pathname}.html`);
    if (!fichier.startsWith(dossier) || !fs.existsSync(fichier)) return r.writeHead(404).end();
    return r.writeHead(200, { 'Content-Type': typeDe(fichier) }).end(fs.readFileSync(fichier));
  });
  await new Promise((pret) => { serveur.listen(0, '127.0.0.1', pret); });
  return { base: `http://localhost:${serveur.address().port}/`, fermer: () => { serveur.close(); fs.rmSync(dossier, { recursive: true, force: true }); } };
}

/** La réponse du moteur arrive ligne par ligne, et le navigateur la voit arriver ainsi : d'où un vrai petit serveur, pas une réponse toute faite. */
async function servirLeMoteur() {
  const serveur = http.createServer(async (q, r) => {
    r.writeHead(200, { 'Content-Type': 'application/x-ndjson', 'Access-Control-Allow-Origin': '*' });
    await relireSite(ADRESSE, async (e) => { r.write(`${JSON.stringify(e)}\n`); }, { outils });
    r.end();
  });
  await new Promise((pret) => { serveur.listen(0, '127.0.0.1', pret); });
  return { port: serveur.address().port, fermer: () => serveur.close() };
}

const FORMATS = {
  large: { ecran: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }, taille: '1920:1080', frappe: 62 },
  haut: { ecran: { viewport: { width: 405, height: 720 }, deviceScaleFactor: 8 / 3, isMobile: true, hasTouch: true }, taille: '1080:1920', frappe: 62 },
};

/** Le doigt ou la souris, que Chromium ne dessine pas. */
const CURSEUR = `(() => {
  const c = document.createElement('div'); c.id = 'curseur';
  c.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36"><path d="M3 2v26l7-6 5 11 5-2.300-5-10.700h9z" fill="#0f1a33" stroke="#fff" stroke-width="2.400" stroke-linejoin="round"/></svg>';
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;transition:transform .7s cubic-bezier(.3,.7,.2,1);transform:translate(1010px,640px);filter:drop-shadow(0 3px 5px rgb(0 0 0 / .35))';
  document.body.append(c);
})()`;

export async function filmer(format, sortie) {
  const { ecran, taille, frappe } = FORMATS[format];
  const { chromium } = createRequire(import.meta.url)('playwright');
  const [site, moteur] = [await servirLeSite(), await servirLeMoteur()];
  const images = fs.mkdtempSync(path.join(os.tmpdir(), 'film-images-'));
  const navigateur = await chromium.launch({ args: ['--disable-web-security'] });
  try {
    const contexte = await navigateur.newContext({ ...ecran, colorScheme: 'light' });
    const onglet = await contexte.newPage();
    await onglet.route(`${HOTE}/**`, (r) => {
      const fichier = fichierDe(r.request().url());
      return fichier in EXEMPLE ? r.fulfill({ contentType: typeDe(fichier), body: EXEMPLE[fichier] }) : r.fulfill({ status: 404, body: '' });
    });
    await onglet.addInitScript((port) => {
      const vrai = window.fetch;
      window.fetch = (a, o) => vrai(String(a).replace(/^https:\/\/controle-site-fr\.vercel\.app\//, `http://localhost:${port}/`), o);
    }, moteur.port);
    await onglet.goto(site.base);
    await onglet.evaluate(() => document.fonts.ready);
    const souris = format === 'large';
    if (souris) await onglet.evaluate(CURSEUR);
    const versLe = async (lieu, { dx = 0.5, dy = 0.6 } = {}) => {
      const b = await lieu.boundingBox();
      if (souris) { await onglet.evaluate(([x, y]) => { document.getElementById('curseur').style.transform = `translate(${x}px,${y}px)`; }, [b.x + b.width * dx, b.y + b.height * dy]); await pause(780); }
      return b;
    };
    /** Un défilement doux et régulier, comme une main. */
    const defiler = (lieu, marge, duree) => onglet.evaluate(async ([s, m, d]) => {
      const debut = scrollY; const fin = document.querySelector(s).getBoundingClientRect().top + scrollY - m; const t0 = performance.now();
      await new Promise((ok) => { const pas = (t) => { const p = Math.min(1, (t - t0) / d); scrollTo({ top: debut + (fin - debut) * (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2), behavior: 'instant' }); if (p < 1) requestAnimationFrame(pas); else ok(); }; requestAnimationFrame(pas); });
    }, [lieu, marge, duree]);

    const camera = await contexte.newCDPSession(onglet);
    const prises = [];
    camera.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
      const nom = path.join(images, `${String(prises.length).padStart(5, '0')}.jpg`);
      fs.writeFileSync(nom, Buffer.from(data, 'base64'));
      prises.push([nom, metadata.timestamp]);
      camera.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
    });
    const depart = Date.now();
    let affiche = 0;
    await camera.send('Page.startScreencast', { format: 'jpeg', quality: 96, everyNthFrame: 1 });

    await pause(2600); // le crayon corrige l'épreuve de l'accueil
    await versLe(onglet.locator('#url'), { dx: 0.3 });
    await onglet.locator('#url').click();
    await onglet.keyboard.type(ADRESSE, { delay: frappe });
    await pause(250);
    await versLe(onglet.locator('#lancer'));
    await onglet.locator('#lancer').click();
    await onglet.locator('#resultat .constats').waitFor({ timeout: 30_000 });
    await onglet.locator('.copie.prete').waitFor({ state: 'attached', timeout: 15_000 }).catch(() => {});
    await pause(2600); // le verdict, puis les sept pages
    await defiler('.copie', souris ? 24 : 12, 1300);
    affiche = (Date.now() - depart) / 1000 + 1.2; // l'image qui annonce le film : la page corrigée
    await pause(1900); // le crayon entoure, les mots viennent dans la marge
    const suivante = onglet.locator('.copie-pas button', { hasText: 'Suivante' });
    for (let i = 0; i < 2; i++) { await versLe(suivante); await suivante.click(); await pause(1100); }
    await defiler('#resultat .constats', souris ? 90 : 70, 1500);
    await pause(3600);
    await camera.send('Page.stopScreencast');
    prises.push([prises.at(-1)[0], prises.at(-1)[1] + 0.4]);
    console.log(`${format} : ${prises.length} images en ${(prises.at(-1)[1] - prises[0][1]).toFixed(1)} s`);

    const liste = path.join(images, 'liste.txt');
    fs.writeFileSync(liste, prises.slice(0, -1).map(([nom, t], i) => `file '${nom}'\nduration ${(prises[i + 1][1] - t).toFixed(4)}`).join('\n'));
    fs.mkdirSync(path.dirname(sortie), { recursive: true });
    ffmpeg('-f', 'concat', '-safe', '0', '-i', liste, '-vf', `fps=30,scale=${taille}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-tune', 'animation', '-movflags', '+faststart', sortie);
    ffmpeg('-ss', String(affiche), '-i', sortie, '-frames:v', '1', '-vf', `scale=${format === 'large' ? 1280 : 540}:-1:flags=lanczos`, '-quality', '86', sortie.replace('.mp4', '.webp'));
    return { duree: Math.round(Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sortie]))), octets: fs.statSync(sortie).size };
  } finally {
    await navigateur.close();
    site.fermer(); moteur.fermer();
    fs.rmSync(images, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const racine = fileURLToPath(new URL('../', import.meta.url));
  const film = (format) => path.join(racine, 'site', 'public', 'medias', `controle-site-fr-${format}.mp4`);
  const fiche = { date: new Date().toISOString().slice(0, 10) };
  for (const format of Object.keys(FORMATS)) fiche[format] = await filmer(format, film(format));
  fs.writeFileSync(path.join(racine, 'site', 'film.json'), `${JSON.stringify(fiche, null, 2)}\n`);
  // Une animation GIF plutôt qu'une vidéo : GitHub et npm la montrent dans le README, et chacun peut y arrêter le mouvement.
  ffmpeg('-ss', '1.2', '-i', film('large'), '-vf', 'fps=10,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=80:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', path.join(racine, 'docs', 'demo.gif'));
  console.log(fiche);
}

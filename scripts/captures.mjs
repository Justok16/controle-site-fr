// Refait les trois captures du README (docs/*.png) à partir du site, et leurs vignettes pour la page « Presse » : node scripts/captures.mjs
// Playwright et ffmpeg ne sont pas des dépendances du projet : il faut les avoir installés à part.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { construire } from '../site/construire.js';

const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
const site = fs.mkdtempSync(path.join(os.tmpdir(), 'captures-'));
await construire(site);
const serveur = http.createServer((demande, reponse) => {
  let chemin = path.join(site, path.normalize(new URL(demande.url, 'http://x').pathname.replace(/\/$/, '/index.html')));
  if (!path.extname(chemin)) chemin += '.html';
  if (!fs.existsSync(chemin)) return reponse.writeHead(404).end();
  return reponse.writeHead(200, { 'Content-Type': TYPES[path.extname(chemin).slice(1)] || 'application/octet-stream' }).end(fs.readFileSync(chemin));
});
await new Promise((pret) => { serveur.listen(0, '127.0.0.1', pret); });

const { chromium } = createRequire(import.meta.url)('playwright');
const navigateur = await chromium.launch();
try {
  const onglet = await navigateur.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await onglet.goto(`http://127.0.0.1:${serveur.address().port}/`);
  await onglet.waitForTimeout(3500); // le temps que le crayon corrige l'épreuve
  await onglet.screenshot({ path: path.join(docs, 'version-en-ligne.png') });

  await onglet.goto(`http://127.0.0.1:${serveur.address().port}/controler-site-ligne-de-commande`);
  // Dans le README, la commande et son rapport ont toute la largeur.
  await onglet.addStyleTag({ content: '.sommaire{display:none!important}.article,.article-corps{display:block!important;max-width:none!important;border:0!important}.terminal{border-radius:0!important;border:0!important}.terminal button{visibility:hidden}' });
  await onglet.locator('.terminal').screenshot({ path: path.join(docs, 'demo.png') });

  await onglet.goto(`http://127.0.0.1:${serveur.address().port}/`);
  await onglet.setViewportSize({ width: 1280, height: 1180 });
  await onglet.locator('button', { hasText: 'Ouvrir ce rapport' }).click();
  await onglet.locator('.constats').waitFor();
  await onglet.evaluate(() => window.scrollTo({ top: document.querySelector('#resultat').getBoundingClientRect().top + window.scrollY, behavior: 'instant' }));
  await onglet.locator('.copie.prete').waitFor();
  await onglet.waitForTimeout(2500);
  await onglet.screenshot({ path: path.join(docs, 'rapport-en-ligne.png') });
} finally {
  await navigateur.close();
  serveur.close();
  fs.rmSync(site, { recursive: true, force: true });
}
const presse = fileURLToPath(new URL('../site/public/medias/', import.meta.url));
for (const [capture, nom] of [['version-en-ligne', 'accueil'], ['rapport-en-ligne', 'rapport'], ['demo', 'commande']]) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(docs, `${capture}.png`), '-vf', 'scale=640:-1:flags=lanczos', '-quality', '84', path.join(presse, `${nom}.webp`)]);
console.log('Trois captures refaites dans docs/, et leurs vignettes dans site/public/medias/.');

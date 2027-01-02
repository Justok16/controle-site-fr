// Refait les images de l'extension dans un vrai WordPress : pour sa page (site/public/apercus) et pour l'annuaire de WordPress (wordpress/annuaire).
// node scripts/captures-wordpress.mjs, après « npm ci » dans interface/ (--dessins : seulement l'icône et la bannière). À refaire à chaque nouvelle version de l'extension : un test le rappelle.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LOGO } from '../site/gabarit.js';
import { recette } from '../wordpress/demo.js';
import { versionDeLExtension } from '../wordpress/fabriquer.js';

const racine = fileURLToPath(new URL('../', import.meta.url));
const ici = (...p) => path.join(racine, ...p);
const photos = fs.mkdtempSync(path.join(os.tmpdir(), 'captures-'));
const annuaire = ici('wordpress/annuaire');
fs.mkdirSync(path.join(annuaire, 'blueprints'), { recursive: true });

const sansPhotos = process.argv.includes('--dessins');
/** L'écran du site et l'éditeur, chacun dans son WordPress, en même temps. */
const photographier = (...options) => new Promise((fini) => { spawn(process.execPath, [ici('interface/wordpress.mjs'), '--captures', photos, ...options], { stdio: 'inherit' }).on('exit', fini); });
const essais = sansPhotos ? [] : await Promise.all([photographier(), photographier('--editeur', '--port', '9430')]);
if (essais.some(Boolean)) throw new Error('L’extension a un défaut : pas de photo.');

const { chromium } = createRequire(import.meta.url)('playwright');
const navigateur = await chromium.launch();
const atelier = await navigateur.newPage();
/** La photo, à la largeur voulue, dans le format voulu. */
async function convertir(nom, cible, { largeur, type, hauteur = Infinity }) {
  const rendu = await atelier.evaluate(async ({ source, largeur: l, type: t, hauteur: h }) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const e = Math.min(1, l / image.width);
    const toile = new OffscreenCanvas(Math.round(image.width * e), Math.round(Math.min(h, image.height * e)));
    const dessin = toile.getContext('2d');
    dessin.imageSmoothingQuality = 'high';
    dessin.drawImage(image, 0, 0, Math.round(image.width * e), Math.round(image.height * e));
    const octets = new Uint8Array(await (await toile.convertToBlob({ type: t, quality: 0.88 })).arrayBuffer());
    return { base64: btoa(Array.from(octets, (o) => String.fromCharCode(o)).join('')), largeur: toile.width, hauteur: toile.height };
  }, { source: fs.readFileSync(path.join(photos, `${nom}.png`)).toString('base64'), largeur, type, hauteur: hauteur === Infinity ? 1e6 : hauteur });
  fs.writeFileSync(cible, Buffer.from(rendu.base64, 'base64'));
  return { fichier: path.basename(cible), largeur: rendu.largeur, hauteur: rendu.hauteur };
}
const images = {};
if (!sansPhotos) {
  for (const nom of ['rapport', 'typographie', 'editeur', 'telephone', 'typographie-telephone', 'editeur-telephone']) images[nom] = await convertir(nom, ici(`site/public/apercus/wordpress-${nom}.webp`), { largeur: nom.endsWith('telephone') ? 1080 : nom === 'editeur' ? 1824 : 2320, hauteur: nom === 'editeur-telephone' ? 1900 : Infinity, type: 'image/webp' });
  images['rapport-petit'] = await convertir('rapport', ici('site/public/apercus/wordpress-rapport-petit.webp'), { largeur: 1160, type: 'image/webp' });
  for (const [i, nom] of ['rapport', 'editeur', 'typographie', 'depart'].entries()) await convertir(nom, path.join(annuaire, `screenshot-${i + 1}.png`), { largeur: 1280, type: 'image/png' });
  fs.writeFileSync(path.join(annuaire, 'captures.json'), `${JSON.stringify({ version: versionDeLExtension(), images }, null, 2)}\n`);
}

// L'icône et la bannière de l'annuaire, avec les vraies polices du projet.
const police = (f) => `url(data:font/woff2;base64,${fs.readFileSync(ici('site/public/polices', f)).toString('base64')})`;
const ICONE = fs.readFileSync(ici('site/public/icone.svg'), 'utf8');
const BANNIERE = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;src:${police('bricolage.woff2')};font-weight:500 800;font-stretch:75% 100%}@font-face{font-family:Atkinson;src:${police('atkinson-lisse.woff2')};font-weight:200 800}@font-face{font-family:Ecole;src:${police('cursive.woff2')}}
*{box-sizing:border-box;margin:0}body{width:772px;height:250px;background:#1b45a0;color:#fff;overflow:hidden;position:relative;font-family:Atkinson}
.marque{position:absolute;left:44px;top:72px}.logo{font:700 46px/1 Bricolage;letter-spacing:-.01em;white-space:nowrap}.logo-o{position:relative;display:inline-block}.logo-o svg{position:absolute;left:-8%;bottom:74%;width:116%;overflow:visible}.logo-o path{fill:none;stroke:#ff97a4;stroke-width:3.6;stroke-linecap:round;stroke-linejoin:round}
.mots{position:absolute;left:44px;top:134px;width:270px;font-size:19px;line-height:1.4;color:#dce6ff}
.feuille{position:absolute;left:376px;top:38px;width:470px;height:300px;background:#fff;color:#0f1b33;border-radius:4px;box-shadow:0 18px 50px rgba(5,14,46,.35);transform:rotate(-2deg);font-size:22px;padding:26px 0 0 74px;line-height:54px}
.feuille::before{content:'';position:absolute;inset:0 auto 0 48px;width:1.5px;background:#f3a6b0}.feuille i{position:absolute;left:18px;width:18px;height:4px;border-radius:2px;background:#c91c34}
.faute{position:relative;white-space:pre}.faute b{position:absolute;left:50%;bottom:72%;transform:translateX(-50%) rotate(-3deg);font:400 24px/1 Ecole;color:#c91c34;white-space:nowrap}.fin b{left:auto;right:-10px;font-size:30px}.faute::after{content:'';position:absolute;left:-3px;right:-3px;bottom:-5px;height:6px;background:radial-gradient(circle at 4px 6px,transparent 3px,#c91c34 3.2px 4.8px,transparent 5px) 0 0/8px 6px}
</style><p class="marque">${LOGO}</p><p class="mots">Broken links, mentions légales, French typography</p>
<div class="feuille"><i style="top:54px"></i><p>Un devis gratuit<span class="faute">  <b>insécable</b></span>? Appelez</p><i style="top:108px"></i><p>Nos <span class="faute fin">réalisation<b>s</b></span> en bois massif</p><p>Hébergeur, éditeur, téléphone</p></div>`;
const dessiner = async (fichier, largeur, hauteur, html, echelle) => {
  const contexte = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, deviceScaleFactor: echelle });
  const page = await contexte.newPage();
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(annuaire, fichier), omitBackground: true });
  await contexte.close();
};
await dessiner('banner-772x250.png', 772, 250, BANNIERE, 1);
await dessiner('banner-1544x500.png', 772, 250, BANNIERE, 2);
const icone = `<style>*{margin:0}svg{display:block;width:128px;height:128px}</style>${ICONE}`;
await dessiner('icon-128x128.png', 128, 128, icone, 1);
await dessiner('icon-256x256.png', 128, 128, icone, 2);
fs.writeFileSync(path.join(annuaire, 'icon.svg'), ICONE);
// « Live preview » dans l'annuaire : le même site d'essai, où WordPress installe lui-même l'extension.
fs.writeFileSync(path.join(annuaire, 'blueprints/blueprint.json'), `${JSON.stringify(recette(null), null, 2)}\n`);
await navigateur.close();
fs.rmSync(photos, { recursive: true, force: true });
console.log('Images de l’extension refaites.');

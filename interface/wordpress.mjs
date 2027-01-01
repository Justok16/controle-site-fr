// L'extension dans un vrai WordPress, la dernière version, ouvert dans un vrai navigateur : node interface/wordpress.mjs
// Relit le site d'essai, corrige la typographie, annule, relit un brouillon, passe axe-core, et lit le journal des erreurs de PHP.
// --annuaire : seulement le contrôleur officiel de l'annuaire (Plugin Check). --wp 6.2 --php 7.4 : sur un WordPress plus ancien. --captures <dossier> : photographie aussi l'écran, pour l'annuaire et pour notre site.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fichiersDeLExtension } from '../wordpress/fabriquer.js';
import { recette } from '../wordpress/demo.js';

const requerir = createRequire(import.meta.url);
const { chromium } = requerir('playwright');
const AXE = requerir('axe-core').source;
const option = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : null; };
const captures = option('--captures');
const PORT = Number(option('--port')) || 9400;
const NOM = 'www.menuiserie-durand.test';
const BASE = `https://${NOM}`; // une adresse imaginaire en https, menée à cette machine : comme un vrai site
const ECRAN = `${BASE}/wp-admin/tools.php?page=controle-site-fr`;

const defauts = [];
const debut = Date.now();
const verifier = (vrai, quoi) => { if (!vrai) defauts.push(quoi); console.log(`${vrai ? '✓' : '✗'} ${quoi} (${Math.round((Date.now() - debut) / 1000)} s)`); };

// --- Un WordPress neuf ---
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'extension-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', `/CN=${NOM}`, '-keyout', path.join(dossier, 'cle.pem'), '-out', path.join(dossier, 'certificat.pem')], { stdio: 'ignore' });
let perdre = false; // la prochaine réponse à un enregistrement se perd en route
const porte = https.createServer({ key: fs.readFileSync(path.join(dossier, 'cle.pem')), cert: fs.readFileSync(path.join(dossier, 'certificat.pem')) }, (q, r) => {
  q.pipe(http.request({ host: '127.0.0.1', port: PORT, path: q.url, method: q.method, headers: q.headers }, (s) => {
    if (perdre && q.method === 'POST' && /\/wp\/v2\/(?:pages|posts)\/\d+/.test(q.url)) { perdre = false; s.resume(); r.destroy(); return; }
    r.writeHead(s.statusCode, s.headers);
    s.pipe(r);
  }).on('error', () => r.destroy()));
});
await new Promise((ok) => porte.listen(0, '127.0.0.1', ok));
for (const [nom, octets] of await fichiersDeLExtension()) {
  fs.mkdirSync(path.dirname(path.join(dossier, 'controle-site-fr', nom)), { recursive: true });
  fs.writeFileSync(path.join(dossier, 'controle-site-fr', nom), octets);
}
const plan = recette(null);
plan.preferredVersions = { wp: option('--wp') || 'latest', php: option('--php') || '8.3' };
plan.login = false; // la personne se connecte elle-même : les pages sont bien lues comme un visiteur
fs.mkdirSync(path.join(dossier, 'journal'));
const erreursPhp = path.join(dossier, 'journal', 'php.log');
plan.steps.push({ step: 'defineWpConfigConsts', consts: { WP_DEBUG: true, WP_DEBUG_LOG: '/journal/php.log', WP_DEBUG_DISPLAY: false } });
plan.steps.push({ step: 'activatePlugin', pluginPath: 'controle-site-fr/controle-site-fr.php' });
const annuaire = process.argv.includes('--annuaire');
if (annuaire) plan.steps.push({ step: 'installPlugin', pluginData: { resource: 'wordpress.org/plugins', slug: 'plugin-check' }, options: { activate: true } });
// Trois pages que les photos ne montrent pas : une d'un constructeur de pages (son vrai texte est ailleurs), une privée, une derrière un mot de passe.
if (!captures) plan.steps.push({ step: 'runPHP', code: `<?php require '/wordpress/wp-load.php';
  wp_set_current_user( 1 );
  $page = array( 'post_type' => 'page', 'post_status' => 'publish', 'post_content' => '<p>Un devis ?</p>' );
  add_post_meta( wp_insert_post( array( 'post_title' => 'Page construite' ) + $page ), '_elementor_edit_mode', 'builder' );
  wp_insert_post( array( 'post_title' => 'Page privative', 'post_status' => 'private' ) + $page );
  wp_insert_post( array( 'post_title' => 'Page secrète', 'post_password' => 'secret' ) + $page );` });
fs.writeFileSync(path.join(dossier, 'recette.json'), JSON.stringify(plan));
const playground = path.join(path.dirname(requerir.resolve('@wp-playground/cli/package.json')), 'wp-playground.js');
const wordpress = spawn(process.execPath, [playground, 'server', `--port=${PORT}`, `--site-url=${BASE}`, `--blueprint=${path.join(dossier, 'recette.json')}`, `--mount=${path.join(dossier, 'controle-site-fr')}:/wordpress/wp-content/plugins/controle-site-fr`, `--mount=${path.join(dossier, 'journal')}:/journal`], { stdio: ['ignore', 'pipe', 'pipe'] });
let journal = '';
const pret = new Promise((ok, non) => {
  const lire = (m) => { journal += m; if (journal.includes('Ready!')) ok(); };
  wordpress.stdout.on('data', lire);
  wordpress.stderr.on('data', lire);
  wordpress.on('exit', () => non(new Error(`WordPress ne démarre pas.\n${journal}`)));
  setTimeout(() => non(new Error(`WordPress trop long à démarrer.\n${journal}`)), 180_000).unref();
});

let navigateur;
try {
  await pret;
  navigateur = await chromium.launch({ args: [`--host-resolver-rules=MAP ${NOM}:443 127.0.0.1:${porte.address().port}`], env: { ...process.env, ...Object.fromEntries(['no_proxy', 'NO_PROXY'].map((n) => [n, [process.env[n], NOM].filter(Boolean).join(',')])) } });
  const contexte = await navigateur.newContext({ viewport: captures ? { width: 1280, height: 1000 } : { width: 1440, height: 900 }, locale: 'fr-FR', ignoreHTTPSErrors: true, deviceScaleFactor: captures ? 2 : 1, reducedMotion: 'reduce' });
  // Sur les photos, rien de propre à ce WordPress d'essai : les mises à jour en attente sont cachées.
  if (captures) await contexte.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.head.append(Object.assign(document.createElement('style'), { textContent: '#wp-admin-bar-updates, #wpfooter, .update-plugins { display: none !important }' })); }));
  const page = await contexte.newPage();
  page.setDefaultTimeout(30_000);
  const erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.goto(`${BASE}/wp-login.php`);
  await page.fill('#user_login', 'admin');
  await page.fill('#user_pass', 'password');
  await page.click('#wp-submit');
  await page.waitForLoadState();

  // --- Le contrôleur officiel de l'annuaire, dans un WordPress à lui : en partant, il retire un fichier que WordPress cherche encore un instant ---
  if (annuaire) {
    await page.goto(`${BASE}/wp-admin/tools.php?page=plugin-check&plugin=controle-site-fr/controle-site-fr.php`);
    for (const c of await page.locator('#wpbody-content input[type=checkbox][name*=categories], #wpbody-content input[type=checkbox][name*=types]').all()) await c.check();
    await page.locator('#plugin-check__submit').click();
    await page.getByText(/Checks complete/).first().waitFor({ timeout: 150_000 });
    const avis = (await page.locator('#plugin-check__results tbody tr').allInnerTexts()).filter((t) => /ERROR|WARNING/.test(t));
    const conclusion = await page.getByText(/Checks complete/).first().innerText();
    verifier(!avis.length && /No errors found/.test(conclusion), `contrôleur officiel de WordPress : ${conclusion}${avis.map((t) => `\n    ${t.replace(/\s+/g, ' ').slice(0, 300)}`).join('')}`);
  } else await essayer();

  async function essayer() {
    const accessible = async (ou) => {
      await page.evaluate(AXE);
      const { violations } = await page.evaluate(() => globalThis.axe.run(document.getElementById('controle-site-fr'), { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'], rules: { region: { enabled: false } } }));
      verifier(!violations.length, `accessibilité : ${ou}${violations.map((v) => `\n    ${v.id} : ${v.nodes[0].target} ${v.nodes[0].failureSummary}`).join('')}`);
    };
    const photo = async (nom, cible = page, options = {}) => { if (captures) await cible.screenshot({ path: path.join(captures, `${nom}.png`), ...options }); };
    const brut = () => page.evaluate(async () => {
      const tout = [];
      for (const t of ['pages', 'posts']) for (const c of await globalThis.wp.apiFetch({ path: `/wp/v2/${t}?context=edit&per_page=50&status=any&orderby=id` })) tout.push([c.id, c.title.raw, c.content.raw]);
      return JSON.stringify(tout);
    });
    const debordement = (onglet) => onglet.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

    // --- Tout le site ---
    await page.goto(ECRAN);
    await page.getByRole('button', { name: 'Relire le site' }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await accessible('le départ');
    await photo('depart');
    const avant = await brut();
    await page.getByRole('button', { name: 'Relire le site' }).click();
    await page.locator('#verdict-du-rapport').waitFor();
    const constats = await page.locator('.constat h3').allInnerTexts();
    for (const attendu of ['Texte de brouillon oublié', 'SIREN ou SIRET dont la clé', 'Lien interne cassé', 'Mentions légales sans hébergeur', 'Espace ordinaire avant']) verifier(constats.some((c) => c.startsWith(attendu)), `trouvé : ${attendu}`);
    verifier(!constats.some((c) => /^Bouton sans nom/.test(c)), 'le thème de WordPress n’est pas accusé à tort');
    verifier(await page.locator('.modifier').count() > 0, 'chaque faute mène à la page à modifier');
    await page.waitForTimeout(1500);
    await accessible('le rapport');
    if (captures) {
      await page.setViewportSize({ width: 1280, height: 1240 });
      await page.locator('.copie.prete').waitFor();
      await page.waitForTimeout(1500);
      await page.evaluate(() => { document.activeElement?.blur(); globalThis.scrollTo({ top: 0, behavior: 'instant' }); });
      await photo('rapport');
      await page.setViewportSize({ width: 1280, height: 1000 });
    }

    // --- La typographie ---
    await page.getByRole('button', { name: 'Préparer les corrections' }).click();
    await page.locator('.soin-pages').waitFor();
    await accessible('les corrections');
    await photo('typographie', page.locator('.soin'));
    const choisies = await page.locator('.soin-pages > li').count();
    verifier(choisies > 2 && !(await page.locator('.soin-pages').innerText()).includes('Page construite'), 'une page faite avec un constructeur n’est pas corrigée pour rien');
    perdre = !captures; // WordPress enregistre, mais le navigateur ne le saura pas
    await page.getByRole('button', { name: /^Enregistrer les corrections/ }).click();
    await page.getByText('C’est enregistré').waitFor();
    verifier(!perdre && (await page.locator('.soin-etat').innerText()).includes(`sur ${choisies}\u00a0pages`), 'une réponse perdue n’est pas prise pour un échec');
    verifier(await page.locator('.soin-ratees').count() === 0, `chaque correction se voit sur la page affichée${(await page.locator('.soin-ratees').allInnerTexts()).map((t) => `\n    ${t}`)}`);
    verifier((await page.locator('.soin-etat').innerText()).includes('L’ancien texte reste dans les révisions'), 'l’ancien texte est gardé en révision');
    verifier(await brut() !== avant, 'les corrections sont dans WordPress');
    await page.getByRole('button', { name: 'Annuler ces corrections' }).click();
    await page.getByText('Annulé').waitFor();
    verifier(await brut() === avant, 'l’annulation rend le texte d’avant, à la lettre près');

    // --- Un brouillon, depuis la liste des pages ---
    await page.goto(`${BASE}/wp-admin/edit.php?post_type=page`);
    await page.goto(await page.locator('.controle-site-fr a[aria-label*="Tarifs 2027"]').getAttribute('href'));
    await page.locator('#verdict-du-rapport').waitFor();
    const relireSeule = (titre) => page.locator(`.controle-site-fr a[aria-label*="${titre}"]`);
    verifier(/Tarifs 2027 \(brouillon\)/.test(await page.locator('.rapport-tete').innerText()), 'un brouillon se relit seul');
    if (!captures) {
      await page.goto(`${BASE}/wp-admin/edit.php?post_type=page`);
      verifier(await relireSeule('Page secrète').count() === 0, 'une page derrière un mot de passe ne propose pas d’être relue');
      await page.goto(await relireSeule('Page privative').getAttribute('href'));
      await page.locator('#verdict-du-rapport').waitFor();
      verifier(/Page privative \(privé\)/.test(await page.locator('.rapport-tete').innerText()), 'une page privée se relit seule');
    }

    // --- Sur un téléphone ---
    const taille = { width: 360, height: 780 };
    const mobile = captures ? await (await navigateur.newContext({ viewport: taille, locale: 'fr-FR', ignoreHTTPSErrors: true, deviceScaleFactor: 3, reducedMotion: 'reduce', storageState: await contexte.storageState() })).newPage() : page;
    await mobile.setViewportSize(taille);
    await mobile.goto(ECRAN);
    await mobile.getByRole('button', { name: 'Relire le site' }).waitFor();
    verifier(await debordement(mobile) <= 0, 'rien ne déborde sur un téléphone : le départ');
    await mobile.getByRole('button', { name: 'Relire le site' }).click();
    await mobile.locator('#verdict-du-rapport').waitFor();
    verifier(await debordement(mobile) <= 0, 'rien ne déborde sur un téléphone : le rapport');
    await photo('telephone', mobile);
    if (captures) {
      await mobile.getByRole('button', { name: 'Préparer les corrections' }).click();
      await mobile.locator('.soin-pages').waitFor();
      await photo('typographie-telephone', mobile.locator('.soin'));
    }

    verifier(!erreurs.length, `aucune erreur de script${erreurs.map((e) => `\n    ${e}`).join('')}`);
    const php = (fs.existsSync(erreursPhp) ? fs.readFileSync(erreursPhp, 'utf8') : '').split('\n').filter((l) => l.includes('plugins/controle-site-fr'));
    verifier(!php.length, `aucune erreur PHP${php.map((l) => `\n    ${l.slice(0, 300)}`).join('')}`);
  }
} finally {
  await navigateur?.close();
  wordpress.kill();
  porte.close();
  porte.closeAllConnections();
  fs.rmSync(dossier, { recursive: true, force: true });
}
console.log(defauts.length ? `${defauts.length} défaut(s)` : 'L’extension marche dans WordPress.');
process.exit(defauts.length ? 1 : 0);

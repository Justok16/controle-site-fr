// Après une mise en ligne, prévient les moteurs de recherche : IndexNow (Bing, Yandex, Seznam…) pour les pages changées, WebSub (Google, lecteurs de flux) pour le fil des nouveautés.
// node scripts/annoncer.mjs [--attendre]. Ni clé secrète ni compte. --attendre : patiente jusqu'à ce que le site en ligne porte la dernière nouveauté.
// Sources : https://www.indexnow.org/documentation et https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap (« you can use WebSub »).
import { setTimeout as attendre } from 'node:timers/promises';
import { SITE, adressePublique } from '../src/adresse.js';
import { FIL, HUB, NOUVEAUTES, fil } from '../site/nouveautes.js';

const CLE = '0f5f999a157d72d35f8d44348b0f14d3'; // publique : c'est le nom d'un fichier du site, il prouve que l'annonce vient de nous
const lire = async (adresse) => { const r = await fetch(adresse, { cache: 'no-store', signal: AbortSignal.timeout(20_000) }); if (!r.ok) throw new Error(`${adresse} : ${r.status}`); return r.text(); };

const [derniere] = NOUVEAUTES;
const enLigne = async () => await lire(`${SITE}${FIL}`) === fil(SITE, adressePublique);
if (process.argv.includes('--attendre')) for (let i = 0; i < 20 && !await enLigne().catch(() => false); i++) await attendre(15_000);
if (!await enLigne()) throw new Error('Le site en ligne ne porte pas encore la dernière nouveauté.');

const changees = [...(await lire(`${SITE}sitemap.xml`)).matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)/g)].filter(([, , jour]) => jour >= derniere.date).map(([, adresse]) => adresse);
const envois = [
  ['WebSub', HUB, { headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ 'hub.mode': 'publish', 'hub.url': `${SITE}${FIL}` }) }],
  ...(changees.length ? [['IndexNow', 'https://api.indexnow.org/indexnow', { headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(SITE).host, key: CLE, keyLocation: `${SITE}${CLE}.txt`, urlList: changees }) }]] : []),
];
for (const [nom, adresse, demande] of envois) {
  const r = await fetch(adresse, { method: 'POST', signal: AbortSignal.timeout(20_000), ...demande });
  console.log(`${nom} : ${r.status}${nom === 'IndexNow' ? `, ${changees.length} page(s)` : ''}`);
  if (!r.ok) process.exitCode = 1;
}

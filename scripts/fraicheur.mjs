// Relit les sources citées par le site : node scripts/fraicheur.mjs [--sortie rapport.md]
// Une adresse d'hébergeur qui change, un lien officiel cassé, une étude qui vieillit : tout est signalé, rien n'est corrigé tout seul.
// Lancé chaque mois par .github/workflows/fraicheur.yml, qui ouvre une demande si le rapport n'est pas vide.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import he from 'he';
import { controlerDossier, controlerLiensExternes } from '../src/index.js';
import { construire } from '../site/construire.js';

export const normaliser = (t) => he.decode(t.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-').replace(/\s+/g, ' ').toLowerCase();
export const ageEnJours = (date, aujourdhui = new Date()) => Math.floor((aujourdhui - new Date(`${date}T00:00:00Z`)) / 864e5);

const telecharger = (url) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; controle-site-fr/fraicheur; +https://controle-site-fr.vercel.app/)', 'accept-language': 'fr,en;q=0.5' } });

async function lireSource(h) {
  try {
    const r = await telecharger(h.source);
    if (r.status === 404 || r.status === 410) return { h, etat: 'disparue', detail: `erreur ${r.status}` };
    if (!r.ok) return { h, etat: 'illisible', detail: `erreur ${r.status}` };
    const texte = normaliser(await r.text());
    if (!texte.includes(normaliser(h.temoin))) return { h, etat: texte.length < 1500 ? 'illisible' : 'changee', detail: `« ${h.temoin} » ne figure plus dans la page` };
    if (h.telephone) {
      const page = h.sourceTelephone ? normaliser(await (await telecharger(h.sourceTelephone)).text()) : texte;
      if (!page.replace(/[ .-]/g, '').includes(h.telephone.replace(/[ .-]/g, '').replace(/^0/, ''))) return { h, etat: 'changee', detail: `le numéro ${h.telephone} n'est plus publié sur ${h.sourceTelephone || 'cette page'}` };
    }
    return { h, etat: 'juste' };
  } catch (e) { return { h, etat: 'illisible', detail: e.cause?.code || e.name }; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { liste, verifie } = JSON.parse(fs.readFileSync(new URL('../site/hebergeurs.json', import.meta.url), 'utf8'));
  const resultats = await Promise.all(liste.map(lireSource));
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'fraicheur-'));
  const { infos } = await construire(dossier);
  const { problemes = [] } = await controlerLiensExternes(controlerDossier(dossier));
  fs.rmSync(dossier, { recursive: true, force: true });
  const casses = [...new Map(problemes.filter((p) => p.regle === 'liens/externe-introuvable').map((p) => [p.extrait || p.message, p])).values()];

  for (const r of resultats) console.log(`${r.etat.padEnd(10)} ${r.h.nom}${r.detail ? ` : ${r.detail}` : ''}`);
  console.log(`${casses.length} lien(s) externe(s) cassé(s).`);

  const lignes = [];
  const partie = (titre, elements) => { if (elements.length) lignes.push(`### ${titre}`, '', ...elements.map((e) => `- ${e}`), ''); };
  partie('Adresses d’hébergeurs à revoir', resultats.filter((r) => ['disparue', 'changee'].includes(r.etat)).map((r) => `**${r.h.nom}** : ${r.detail}. Source : ${r.h.source}`));
  partie('Liens cassés du site', casses.map((p) => `\`${p.fichier}\` : ${p.message} ${p.extrait || ''}`));
  const vieux = [];
  if (ageEnJours(verifie) > 180) vieux.push(`Les coordonnées des hébergeurs datent du ${verifie} : les relire une par une.`);
  if (ageEnJours(infos.etude.date) > 365) vieux.push(`L’étude date du ${infos.etude.date} : la refaire, ou dire son âge.`);
  partie('Données qui vieillissent', vieux);
  if (lignes.length) partie('Pages que le contrôle n’a pas pu lire (à ouvrir à la main)', resultats.filter((r) => r.etat === 'illisible').map((r) => `${r.h.nom} (${r.detail}) : ${r.h.source}`));

  const i = process.argv.indexOf('--sortie');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], lignes.join('\n'));
  else if (lignes.length) console.log(`\n${lignes.join('\n')}`);
}

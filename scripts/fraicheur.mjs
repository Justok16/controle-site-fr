// Relit les sources citées par le site : node scripts/fraicheur.mjs [--sortie rapport.md]
// Une adresse d'hébergeur qui change, un lien officiel cassé, une étude qui vieillit : tout est signalé, rien n'est corrigé tout seul.
// Lancé chaque lundi par .github/workflows/fraicheur.yml, qui ouvre une demande si le rapport n'est pas vide.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { decode } from 'he';
import { controlerDossier, controlerLiensExternes } from '../src/index.js';
import { construire } from '../site/construire.js';
import { enTexte } from '../serveur/reseau.js';
import { SITE, SERVICE } from '../src/adresse.js';
import { versionsDeWordPress } from '../wordpress/fabriquer.js';

export const normaliser = (t) => decode(t.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/[‐‑–]/g, '-').replace(/\s+/g, ' ').toLowerCase();
export const ageEnJours = (date, aujourdhui = new Date()) => Math.floor((aujourdhui - new Date(`${date}T00:00:00Z`)) / 864e5);

const telecharger = (url) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': `Mozilla/5.0 (compatible; controle-site-fr/fraicheur; +${SITE})`, 'accept-language': 'fr,en;q=0.5' } });

const texteDe = async (r) => normaliser(enTexte(new Uint8Array(await r.arrayBuffer()), r.headers.get('content-type')));

async function lireSource(h) {
  try {
    const r = await telecharger(h.source);
    if (r.status === 404 || r.status === 410) return { h, etat: 'disparue', detail: `erreur ${r.status}` };
    if (!r.ok) return { h, etat: 'illisible', detail: `erreur ${r.status}` };
    const texte = await texteDe(r);
    if (!texte.includes(normaliser(h.temoin))) return { h, etat: texte.length < 1500 ? 'illisible' : 'changee', detail: `« ${h.temoin} » ne figure plus dans la page` };
    if (h.telephone) {
      const page = h.sourceTelephone ? await texteDe(await telecharger(h.sourceTelephone)) : texte;
      if (!page.replace(/[ .-]/g, '').includes(h.telephone.replace(/[ .-]/g, '').replace(/^0/, ''))) return { h, etat: 'changee', detail: `le numéro ${h.telephone} n'est plus publié sur ${h.sourceTelephone || 'cette page'}` };
    }
    return { h, etat: 'juste' };
  } catch (e) { return { h, etat: 'illisible', detail: e.cause?.code || e.name }; }
}

/** Les mots repris d'une page officielle (noms de boutons, montants, durées) y figurent-ils encore ? */
export async function lireMots({ source, temoins }, lire = telecharger) {
  try {
    const r = await lire(source);
    if (r.status === 404 || r.status === 410) return { etat: 'disparue', detail: `erreur ${r.status}` };
    if (!r.ok) return { etat: 'illisible', detail: `erreur ${r.status}` };
    const texte = await texteDe(r);
    const absents = temoins.filter((t) => !texte.includes(normaliser(t)));
    if (!absents.length) return { etat: 'juste' };
    return { etat: texte.length < 1500 ? 'illisible' : 'changee', detail: `ne contient plus ${absents.map((t) => `« ${t} »`).join(', ')}` };
  } catch (e) { return { etat: 'illisible', detail: e.cause?.code || e.name }; }
}

/** Le serveur pour assistants IA répond-il, avec tous ses outils ? */
async function serveurVivant() {
  try {
    const r = await fetch(`${SERVICE}mcp`, { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }) });
    const outils = new Set((await r.text()).match(/"name":"[a-z_]+"/g));
    return outils.size >= 7 ? '' : `répond ${r.status} avec ${outils.size} outil(s)`;
  } catch (e) { return `ne répond pas (${e.cause?.code || e.name})`; }
}

/** La fiche de l'annuaire officiel MCP est-elle active, et celle de server.json ? */
export async function lireAnnuaire({ name, version }, lire = telecharger) {
  try {
    const r = await lire(`https://registry.modelcontextprotocol.io/v0.1/servers/${encodeURIComponent(name)}/versions/latest`);
    if (r.status === 404) return 'fiche absente de l’annuaire officiel : relancer « Inscription à l’annuaire MCP »';
    if (!r.ok) return '';
    const { server, _meta } = await r.json();
    const etat = _meta?.['io.modelcontextprotocol.registry/official']?.status;
    if (etat !== 'active') return `fiche de l’annuaire officiel : état « ${etat} »`;
    return server.version === version ? '' : `annuaire officiel en version ${server.version}, dépôt en ${version} : relancer « Inscription à l’annuaire MCP »`;
  } catch { return ''; }
}

/** L'extension a-t-elle été essayée avec le dernier WordPress ? Sinon l'annuaire le dit à tout le monde. */
export async function lireWordPress(essaye, lire = telecharger) {
  try {
    const r = await lire('https://api.wordpress.org/core/version-check/1.7/');
    if (!r.ok) return '';
    const courante = (await r.json()).offers[0].current.split('.').slice(0, 2).join('.');
    return courante === essaye ? '' : `WordPress ${courante} est sorti, l’extension a été essayée avec ${essaye} : lancer « npm run wordpress » dans interface/, puis mettre à jour « Tested up to » (readme.txt, fiche-francaise.txt) et les captures`;
  } catch { return ''; }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { liste, verifie } = JSON.parse(fs.readFileSync(new URL('../site/hebergeurs.json', import.meta.url), 'utf8'));
  const { liste: officielles } = JSON.parse(fs.readFileSync(new URL('../site/sources.json', import.meta.url), 'utf8'));
  const fiche = JSON.parse(fs.readFileSync(new URL('../server.json', import.meta.url), 'utf8'));
  const [resultats, mots, serveur, annuaire, wordpress] = await Promise.all([Promise.all(liste.map(lireSource)), Promise.all(officielles.map(async (s) => ({ s, ...await lireMots(s) }))), serveurVivant(), lireAnnuaire(fiche), lireWordPress(versionsDeWordPress().essaye)]);
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'fraicheur-'));
  const { infos } = await construire(dossier);
  const { problemes = [] } = await controlerLiensExternes(controlerDossier(dossier));
  fs.rmSync(dossier, { recursive: true, force: true });
  const casses = [...new Map(problemes.filter((p) => p.regle === 'liens/externe-introuvable').map((p) => [p.extrait || p.message, p])).values()];

  for (const r of resultats) console.log(`${r.etat.padEnd(10)} ${r.h.nom}${r.detail ? ` : ${r.detail}` : ''}`);
  for (const r of mots) console.log(`${r.etat.padEnd(10)} ${r.s.nom}${r.detail ? ` : ${r.detail}` : ''}`);
  console.log(`serveur MCP : ${serveur || 'répond'}`);
  console.log(`annuaire MCP : ${annuaire || 'rien à signaler'}`);
  console.log(`WordPress : ${wordpress || 'rien à signaler'}`);
  console.log(`${casses.length} lien(s) externe(s) cassé(s).`);

  const lignes = [];
  const partie = (titre, elements) => { if (elements.length) lignes.push(`### ${titre}`, '', ...elements.map((e) => `- ${e}`), ''); };
  partie('Adresses d’hébergeurs à revoir', resultats.filter((r) => ['disparue', 'changee'].includes(r.etat)).map((r) => `**${r.h.nom}** : ${r.detail}. Source : ${r.h.source}`));
  partie('Pages officielles qui ont changé', mots.filter((r) => ['disparue', 'changee'].includes(r.etat)).map((r) => `**${r.s.nom}** : ${r.detail}. Revoir \`${r.s.page}\`. Source : ${r.s.source}`));
  partie('Serveur pour assistants IA', [serveur && `${SERVICE}mcp ${serveur}`, annuaire].filter(Boolean));
  partie('Extension WordPress', [wordpress].filter(Boolean));
  partie('Liens cassés du site', casses.map((p) => `\`${p.fichier}\` : ${p.message} ${p.extrait || ''}`));
  const vieux = [];
  if (ageEnJours(verifie) > 180) vieux.push(`Les coordonnées des hébergeurs datent du ${verifie} : les relire une par une.`);
  if (ageEnJours(infos.etude.date) > 365) vieux.push(`L’étude date du ${infos.etude.date} : la refaire, ou dire son âge.`);
  partie('Données qui vieillissent', vieux);
  if (lignes.length) partie('Pages que le contrôle n’a pas pu lire (à ouvrir à la main)', [...resultats, ...mots].filter((r) => r.etat === 'illisible').map((r) => `${(r.h || r.s).nom} (${r.detail}) : ${(r.h || r.s).source}`));

  const i = process.argv.indexOf('--sortie');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], lignes.join('\n'));
  else if (lignes.length) console.log(`\n${lignes.join('\n')}`);
}

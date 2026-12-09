// controle-site-fr : contrôle qualité d'un site statique en français.
import fs from 'node:fs';
import path from 'node:path';
import { lirePage } from './page.js';
import typographie from './regles/typographie.js';
import structure from './regles/structure.js';
import brouillon from './regles/brouillon.js';
import images from './regles/images.js';
import liens from './regles/liens.js';
import telephone from './regles/telephone.js';
import formulaires from './regles/formulaires.js';
import legal from './regles/legal.js';
import referencement from './regles/referencement.js';

export const REGLES = [structure, typographie, brouillon, images, liens, telephone, formulaires, legal, referencement];
export const NIVEAUX = ['alerte', 'avertissement', 'info'];
const DOSSIERS_IGNORES = new Set(['node_modules', '.git', '.github', '.vscode']);
export const FICHIER_CONFIG = '.controle-site-fr.json';

/** Retire les « / » de fin sans expression régulière (évite un ralentissement sur un chemin piégé). */
function sansBarresFinales(texte) {
  let fin = texte.length;
  while (fin > 0 && texte[fin - 1] === '/') fin--;
  return texte.slice(0, fin);
}

function estIgnoree(regle, ignorer) {
  return ignorer.some((motif) => regle === motif || regle.startsWith(`${motif}/`));
}

function listerPages(dossier, exclure, relatif = '') {
  const pages = [];
  for (const entree of fs.readdirSync(path.join(dossier, relatif), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const chemin = path.posix.join(relatif, entree.name);
    if (exclure.some((motif) => chemin === motif || chemin.startsWith(`${sansBarresFinales(motif)}/`))) continue;
    if (entree.isDirectory()) {
      if (!DOSSIERS_IGNORES.has(entree.name)) pages.push(...listerPages(dossier, exclure, chemin));
    } else if (/\.html?$/i.test(entree.name)) pages.push(chemin);
  }
  return pages;
}

export function lireConfiguration(dossier) {
  const chemin = path.join(dossier, FICHIER_CONFIG);
  if (!fs.existsSync(chemin)) return {};
  try {
    return JSON.parse(fs.readFileSync(chemin, 'utf8'));
  } catch (erreur) {
    throw new Error(`${FICHIER_CONFIG} illisible : ${erreur.message}`);
  }
}

/** Contrôle une seule page donnée sous forme de texte HTML (sans accès aux fichiers). */
export function controlerHtml(html, options = {}) {
  const ignorer = options.ignorer || [];
  const page = lirePage(html, options.fichier || 'page.html');
  const problemes = [];
  const signaler = (p) => {
    if (!estIgnoree(p.regle, ignorer)) problemes.push({ fichier: page.fichier, ...p });
  };
  for (const regle of REGLES) regle.page?.(page, signaler, { racine: null, options });
  return trier(problemes);
}

/** Contrôle toutes les pages HTML d'un dossier. */
export function controlerDossier(dossier, options = {}) {
  const racine = path.resolve(dossier);
  if (!fs.existsSync(racine) || !fs.statSync(racine).isDirectory()) throw new Error(`Dossier introuvable : ${dossier}`);
  const config = { ...lireConfiguration(racine), ...options };
  const ignorer = [...(lireConfiguration(racine).ignorer || []), ...(options.ignorer || [])];
  const exclure = [...(lireConfiguration(racine).exclure || []), ...(options.exclure || [])];

  const pages = listerPages(racine, exclure).map((fichier) => lirePage(fs.readFileSync(path.join(racine, fichier), 'utf8'), fichier));
  const contexte = { racine, options: config, pageParChemin: new Map(pages.map((p) => [path.join(racine, p.fichier), p])) };
  const problemes = [];
  for (const page of pages) {
    const signaler = (p) => {
      if (!estIgnoree(p.regle, ignorer)) problemes.push({ fichier: page.fichier, ...p });
    };
    for (const regle of REGLES) regle.page?.(page, signaler, contexte);
  }
  const signalerSite = (p) => {
    if (!estIgnoree(p.regle, ignorer)) problemes.push(p);
  };
  for (const regle of REGLES) regle.site?.(pages, signalerSite, contexte);

  const tries = trier(problemes);
  return { dossier: racine, pages: pages.map((p) => p.fichier), problemes: tries, total: compter(tries) };
}

export function compter(problemes) {
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  return total;
}

function trier(problemes) {
  return problemes.sort((a, b) => a.fichier.localeCompare(b.fichier) || (a.ligne || 0) - (b.ligne || 0) || NIVEAUX.indexOf(a.niveau) - NIVEAUX.indexOf(b.niveau));
}

export { rapportTexte, rapportGithub, rapportSarif } from './rapport.js';
export { controlerLiensExternes, listerLiensExternes, verifierAdresse } from './externes.js';

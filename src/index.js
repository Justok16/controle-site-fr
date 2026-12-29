// controle-site-fr : contrôle qualité d'un site statique en français.
import fs from 'node:fs';
import path from 'node:path';
import { lirePage, resumerPage } from './page.js';
import typographie from './regles/typographie.js';
import structure from './regles/structure.js';
import brouillon from './regles/brouillon.js';
import orthographe from './regles/orthographe.js';
import images from './regles/images.js';
import liens from './regles/liens.js';
import telephone from './regles/telephone.js';
import formulaires from './regles/formulaires.js';
import legal from './regles/legal.js';
import referencement from './regles/referencement.js';
import accessibilite from './regles/accessibilite.js';
import viePrivee from './regles/vie-privee.js';

export const REGLES = [structure, typographie, brouillon, orthographe, images, liens, telephone, formulaires, viePrivee, accessibilite, legal, referencement];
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

/** Problème désactivé par un commentaire <!-- controle-site-fr … --> dans la page ? */
function desactive(page, probleme) {
  return page.directives.some((d) => {
    const concerne = d.regles.length === 0 || estIgnoree(probleme.regle, d.regles);
    return concerne && (d.type === 'ignorer-fichier' || d.ligne === (probleme.ligne ?? 1));
  });
}

/** Range les problèmes d'une page, sauf ceux qu'on a demandé d'ignorer. depuis : la ligne où commence le texte en faute. */
const creerSignaler = (page, ignorer, sortie) => ({ depuis, ...p }) => {
  if (estIgnoree(p.regle, ignorer) || desactive(page, p) || (depuis && desactive(page, { ...p, ligne: depuis }))) return;
  sortie.push({ fichier: page.fichier, ...p });
};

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

const CLES_CONFIG = { $schema: 'string', ignorer: 'liste', exclure: 'liste', professionnel: 'boolean', externe: 'boolean', externesIgnores: 'liste', orthographe: 'boolean', motsAcceptes: 'liste' };

/** Vérifie un objet de réglages : renvoie la liste des problèmes (clé inconnue, mauvais type). */
export function verifierConfiguration(config) {
  const erreurs = [];
  if (!config || typeof config !== 'object' || Array.isArray(config)) return [`${FICHIER_CONFIG} doit contenir un objet JSON { … }.`];
  for (const [cle, valeur] of Object.entries(config)) {
    const attendu = CLES_CONFIG[cle];
    if (!attendu) {
      const proche = Object.keys(CLES_CONFIG).find((k) => k.toLowerCase() === cle.toLowerCase() || k.startsWith(cle.slice(0, 4)));
      erreurs.push(`réglage inconnu « ${cle} »${proche ? ` (vouliez-vous dire « ${proche} » ?)` : ''}.`);
    } else if (attendu === 'liste' ? !(Array.isArray(valeur) && valeur.every((v) => typeof v === 'string')) : typeof valeur !== attendu) {
      erreurs.push(`« ${cle} » doit être ${attendu === 'liste' ? 'une liste de textes ["…"]' : attendu === 'boolean' ? 'true ou false' : 'un texte'}.`);
    }
  }
  return erreurs;
}

export function lireConfiguration(dossier) {
  const chemin = path.join(dossier, FICHIER_CONFIG);
  if (!fs.existsSync(chemin)) return {};
  try {
    const config = JSON.parse(fs.readFileSync(chemin, 'utf8'));
    const erreurs = verifierConfiguration(config);
    if (erreurs.length) throw new Error(`${FICHIER_CONFIG} : ${erreurs.join(' ')}`);
    return config;
  } catch (erreur) {
    if (erreur instanceof SyntaxError) throw new Error(`${FICHIER_CONFIG} illisible : ${erreur.message}`, { cause: erreur });
    throw erreur;
  }
}

/** Contrôle une seule page donnée sous forme de texte HTML (sans accès aux fichiers). */
export function controlerHtml(html, options = {}) {
  const ignorer = options.ignorer || [];
  const page = lirePage(html, options.fichier || 'page.html');
  const problemes = [];
  const signaler = creerSignaler(page, ignorer, problemes);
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

  // Une seule page entière en mémoire à la fois : on la contrôle, on garde son résumé, puis on la lâche.
  const fichiers = listerPages(racine, exclure);
  const contexte = { racine, options: config, ancresAVerifier: [] };
  const problemes = [];
  const pages = [];
  for (const fichier of fichiers) {
    const page = lirePage(fs.readFileSync(path.join(racine, fichier), 'utf8'), fichier);
    const signaler = creerSignaler(page, ignorer, problemes);
    for (const regle of REGLES) regle.page?.(page, signaler, contexte);
    pages.push(resumerPage(page));
  }
  const pageDe = new Map(pages.map((p) => [p.fichier, p]));
  // Ancres vers une autre page : vérifiées maintenant que toutes les pages sont lues.
  const idsDe = new Map(pages.map((p) => [path.join(racine, p.fichier), p.ids]));
  for (const { fichier, cible, ancre, probleme } of contexte.ancresAVerifier) {
    const ids = idsDe.get(cible);
    if (ids && !ids.has(ancre) && !estIgnoree(probleme.regle, ignorer) && !desactive(pageDe.get(fichier), probleme)) problemes.push({ fichier, ...probleme });
  }
  const signalerSite = (p) => {
    const page = pageDe.get(p.fichier);
    if (!estIgnoree(p.regle, ignorer) && !(page && desactive(page, p))) problemes.push(p);
  };
  for (const regle of REGLES) regle.site?.(pages, signalerSite, contexte);

  const tries = trier(problemes);
  return { dossier: racine, pages: fichiers, problemes: tries, total: compter(tries) };
}

export function compter(problemes) {
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  return total;
}

function trier(problemes) {
  return problemes.sort((a, b) => a.fichier.localeCompare(b.fichier) || (a.ligne || 0) - (b.ligne || 0) || NIVEAUX.indexOf(a.niveau) - NIVEAUX.indexOf(b.niveau));
}

export { rapportTexte, rapportGithub, rapportSarif, rapportMarkdown, rapportJunit, rapportGitlab } from './rapport.js';
export { corrigerHtml, corrigerTexte } from './corriger.js';
export { CATALOGUE } from './catalogue.js';
export { chargerOrthographe } from './orthographe.js';
export { controlerLiensExternes, listerLiensExternes, verifierAdresse } from './externes.js';

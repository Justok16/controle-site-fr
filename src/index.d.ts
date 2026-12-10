// Types de l'API de controle-site-fr (pour TypeScript et l'autocomplétion des éditeurs).

export type Niveau = 'alerte' | 'avertissement' | 'info';

export interface Probleme {
  /** Fichier concerné, relatif au dossier contrôlé (ex. `contact/index.html`, `robots.txt`). */
  fichier: string;
  /** Identifiant de la règle, sous la forme `famille/regle` (ex. `liens/page-introuvable`). */
  regle: string;
  niveau: Niveau;
  ligne?: number;
  message: string;
  extrait?: string;
  aide?: string;
}

export interface Total {
  alerte: number;
  avertissement: number;
  info: number;
}

export interface Resultat {
  /** Chemin absolu du dossier contrôlé. */
  dossier: string;
  /** Pages HTML contrôlées, relatives au dossier. */
  pages: string[];
  problemes: Probleme[];
  total: Total;
  /** Présent après controlerLiensExternes. */
  externes?: { adresses: number; cassees: number };
}

export interface Options {
  /** Règles ou familles de règles à ignorer (ex. `['typo', 'liens/http']`). */
  ignorer?: string[];
  /** Dossiers ou fichiers à ne pas contrôler, relatifs au dossier. */
  exclure?: string[];
  /** `false` pour un site de particulier : pas de contrôle des mentions légales. */
  professionnel?: boolean;
  /** Correcteur renvoyé par `chargerOrthographe()` : active la règle `orthographe/mot-inconnu`. */
  orthographe?: Correcteur;
  /** Mots justes absents du dictionnaire (noms propres, termes du métier). */
  motsAcceptes?: string[];
}

/** Correcteur d'orthographe (nspell avec le dictionnaire français). */
export interface Correcteur {
  correct(mot: string): boolean;
  suggest(mot: string): string[];
}

/** Charge le dictionnaire français (paquets facultatifs dictionary-fr et nspell, à installer à part). */
export function chargerOrthographe(): Promise<Correcteur>;

export interface OptionsHtml {
  ignorer?: string[];
  /** Nom de fichier affiché dans les problèmes (défaut : `page.html`). */
  fichier?: string;
  professionnel?: boolean;
  orthographe?: Correcteur;
  motsAcceptes?: string[];
}

export interface ReponseHttp {
  code?: number;
  erreur?: string;
}

export interface OptionsExternes {
  ignorer?: string[];
  /** Domaines à ne pas interroger (ex. `['linkedin.com']`). */
  externesIgnores?: string[];
  /** Nombre maximal de requêtes simultanées (défaut : 8). */
  parallele?: number;
  /** Délai maximal par requête, en millisecondes (défaut : 10000). */
  delai?: number;
  /** En-tête User-Agent envoyé aux sites. */
  agent?: string;
  /** Remplace la vérification réseau (utile pour les tests). */
  verifier?: (adresse: string, options: OptionsExternes) => Promise<ReponseHttp>;
}

export interface Regle {
  nom: string;
  page?: (page: unknown, signaler: (p: Omit<Probleme, 'fichier'>) => void, contexte: unknown) => void;
  site?: (pages: unknown[], signaler: (p: Probleme) => void, contexte: unknown) => void;
}

export const REGLES: Regle[];
/** Catalogue des règles : niveau, description en français et en anglais, référence (WCAG, loi). */
export const CATALOGUE: Record<string, { niveau: Niveau; fr: string; en: string; ref?: string }>;
export const NIVEAUX: Niveau[];
export const FICHIER_CONFIG: '.controle-site-fr.json';

/** Contrôle toutes les pages HTML d'un dossier (hors ligne). */
export function controlerDossier(dossier: string, options?: Options): Resultat;
/** Contrôle une seule page donnée sous forme de texte HTML (sans accès aux fichiers). */
export function controlerHtml(html: string, options?: OptionsHtml): Probleme[];
/** Lit le fichier `.controle-site-fr.json` du dossier, s'il existe. */
export function lireConfiguration(dossier: string): Record<string, unknown>;
/** Vérifie un objet de réglages ; renvoie la liste des problèmes (vide si tout va bien). */
export function verifierConfiguration(config: unknown): string[];
export function compter(problemes: Probleme[]): Total;

/** Ajoute les liens externes cassés au résultat (se connecte à internet). */
export function controlerLiensExternes(resultat: Resultat, options?: OptionsExternes): Promise<Resultat>;
export function listerLiensExternes(pages: unknown[]): Map<string, { fichier: string; ligne: number; brute: string }[]>;
export function verifierAdresse(adresse: string, options?: OptionsExternes): Promise<ReponseHttp>;

/** Corrige la typographie française d'une page (espaces insécables, guillemets « », points de suspension). */
export function corrigerHtml(html: string): { html: string; corrections: number };
/** Corrige la typographie d'un texte brut (déjà décodé). */
export function corrigerTexte(texte: string): string;

export function rapportTexte(resultat: Resultat, options?: { couleur?: boolean; niveauMin?: Niveau }): string;
export function rapportGithub(resultat: Resultat, options?: { niveauMin?: Niveau; dossier?: string }): string;
/** Rapport Markdown (résumé GitHub Actions, commentaire de demande de fusion). */
export function rapportMarkdown(resultat: Resultat, options?: { niveauMin?: Niveau; max?: number }): string;
/** Rapport JUnit XML (Jenkins, GitLab, Azure DevOps, CircleCI). */
export function rapportJunit(resultat: Resultat, options?: { niveauMin?: Niveau }): string;
/** Problème au format GitLab Code Quality (Code Climate). */
export interface ProblemeGitlab {
  type: 'issue';
  check_name: string;
  description: string;
  categories: string[];
  severity: 'major' | 'minor' | 'info';
  fingerprint: string;
  location: { path: string; lines: { begin: number } };
}
/** Rapport GitLab Code Quality : problèmes affichés dans les demandes de fusion. */
export function rapportGitlab(resultat: Resultat, options?: { niveauMin?: Niveau; dossier?: string }): ProblemeGitlab[];
/** Rapport au format SARIF 2.1.0 (GitHub Code scanning, GitLab, éditeurs). */
export function rapportSarif(resultat: Resultat, options?: { dossier?: string; version?: string }): object;

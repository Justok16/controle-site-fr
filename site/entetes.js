// Ce que l'hébergeur des pages (Cloudflare Pages) ajoute à chaque réponse : fabriqué dans web/_headers et web/_redirects.
// Le contrôle de l'interface et les tests lisent la même liste.
import { SERVICE } from '../src/adresse.js';

export const ENTETES = {
  'Content-Security-Policy': `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self' ${new URL(SERVICE).origin}; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests`,
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
};

/**
 * La feuille où s'affiche la page relue (/feuille), dans un cadre du rapport : seulement ses images, ses styles et ses polices.
 * Aucun script, aucun formulaire, aucun cadre : le site relu ne peut rien exécuter chez nous. Seul notre propre site peut l'encadrer.
 */
export const ENTETES_FEUILLE = {
  ...ENTETES,
  'Content-Security-Policy': "default-src 'none'; img-src https: http: data: blob:; style-src https: http: blob: 'unsafe-inline'; font-src https: http: data: blob:; base-uri https: http:; form-action 'none'; frame-ancestors 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'SAMEORIGIN',
  'X-Robots-Tag': 'noindex',
};
export const FEUILLE = '/feuille';
export const entetesDe = (chemin) => (chemin.replace(/\.html$/, '') === FEUILLE ? ENTETES_FEUILLE : ENTETES);

const AN = 'public, max-age=31536000, immutable';
const bloc = (adresse, entetes) => `${adresse}\n${Object.entries(entetes).map(([nom, valeur]) => `  ${nom}: ${valeur}`).join('\n')}\n`;

/** Scripts et styles portent une empreinte (?v=…) : ils peuvent rester un an en mémoire. */
export const fichierEntetes = () => [
  bloc('/*', ENTETES),
  ...['/*.js', '/*.css', '/polices/*'].map((a) => bloc(a, { 'Cache-Control': AN })),
  ...['/apercus/*', '/medias/*', '/icone*'].map((a) => bloc(a, { 'Cache-Control': 'public, max-age=86400' })),
  // Le WordPress d'essai (playground.wordpress.net) vient chercher l'extension ici depuis le navigateur.
  bloc('/wordpress/*', { 'Access-Control-Allow-Origin': '*' }),
  // « ! » retire d'abord l'en-tête de toutes les pages : deux politiques de sécurité s'additionneraient.
  `${FEUILLE}\n${Object.entries(ENTETES_FEUILLE).filter(([nom, valeur]) => ENTETES[nom] !== valeur).map(([nom, valeur]) => `${nom in ENTETES ? `  ! ${nom}\n` : ''}  ${nom}: ${valeur}`).join('\n')}\n`,
  bloc('https://controle-site-fr.pages.dev/*', { 'X-Robots-Tag': 'noindex' }), // l'adresse technique ne double pas la vraie
].join('\n');

/** Google relit ce fichier à son adresse exacte. L'adresse /mcp essayée sur les pages mène au moteur. */
export const fichierRenvois = () => ['/google360237d9edfa9282.html /google360237d9edfa9282 200', `/mcp ${SERVICE}mcp 308`].join('\n') + '\n';

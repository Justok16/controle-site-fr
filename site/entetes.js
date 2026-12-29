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

const AN = 'public, max-age=31536000, immutable';
const bloc = (adresse, entetes) => `${adresse}\n${Object.entries(entetes).map(([nom, valeur]) => `  ${nom}: ${valeur}`).join('\n')}\n`;

/** Scripts et styles portent une empreinte (?v=…) : ils peuvent rester un an en mémoire. */
export const fichierEntetes = () => [
  bloc('/*', ENTETES),
  ...['/*.js', '/*.css', '/polices/*'].map((a) => bloc(a, { 'Cache-Control': AN })),
  ...['/apercus/*', '/icone*'].map((a) => bloc(a, { 'Cache-Control': 'public, max-age=86400' })),
  bloc('https://controle-site-fr.pages.dev/*', { 'X-Robots-Tag': 'noindex' }), // l'adresse technique ne double pas la vraie
].join('\n');

/** Google relit ce fichier à son adresse exacte. L'adresse /mcp essayée sur les pages mène au moteur. */
export const fichierRenvois = () => ['/google360237d9edfa9282.html /google360237d9edfa9282 200', `/mcp ${SERVICE}mcp 308`].join('\n') + '\n';

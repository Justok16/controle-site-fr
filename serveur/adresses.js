// Les adresses citées par une page : lesquelles suivre, lesquelles laisser. Sans internet ni Node : sert au serveur et à l'extension WordPress.
import { lirePage } from '../src/page.js';
import { estCache } from '../src/nom.js';

export const SORTES = [
  ['a[href]', 'href', { regle: 'liens/page-introuvable', message: 'Lien cassé : la page ou le fichier n’existe pas' }],
  ['img[src]', 'src', { regle: 'images/fichier-absent', message: 'Le fichier de l’image est introuvable' }],
  ['link[rel~="stylesheet"], link[rel~="icon"]', 'href', { regle: 'liens/fichier-introuvable', message: 'Fichier appelé par la page mais introuvable' }],
  ['script[src]', 'src', { regle: 'liens/fichier-introuvable', message: 'Fichier appelé par la page mais introuvable' }],
];
// Ouvrir ces adresses ferait quelque chose (vider un panier, fermer une session). « /cdn-cgi/ » : adresses e-mail cachées par Cloudflare, jamais ouvertes telles quelles.
export const A_NE_PAS_OUVRIR = /\/cdn-cgi\/|\/(?:logout|deconnexion|wp-login|wp-admin)\b|[?&](?:add-to-cart|remove_item|action|logout|delete)=/i;

/** Un fichier, pas une page. */
export const FICHIER = /\.(?:pdf|jpe?g|png|gif|webp|avif|svg|ico|bmp|zip|rar|7z|docx?|xlsx?|pptx?|od[tsp]|mp[34]|m4[av]|mov|avi|webm|ogg|wav|css|m?js|json|xml|txt|csv|ics|vcf|apk|exe|dmg|woff2?|ttf|eot)$/i;
// Boutons de partage et de connexion : ils ouvrent une fenêtre, ils ne mènent pas à une page.
const PARTAGE = /\/(?:sharer|share|intent|pin\/create|login|signin|oauth)\b|shareArticle|^https?:\/\/(?:wa\.me|api\.whatsapp\.com|t\.me)\//i;
const SUIVI = /^(?:utm_\w+|fbclid|gclid|msclkid|mc_cid|mc_eid|_ga)$/i;

export const hote = (url) => url.hostname.toLowerCase().replace(/^www\./, '');
export const disparue = (r) => r?.code === 404 || r?.code === 410;

/** La même page, qu'elle soit écrite avec ou sans www, « / » final, ancre ou code de suivi. */
export function cle(adresse) {
  const url = new URL(adresse);
  const reste = [...url.searchParams].filter(([k]) => !SUIVI.test(k)).map(([k, v]) => `${k}=${v}`).join('&');
  return hote(url) + (url.pathname.replace(/\/+$/, '') || '/') + (reste ? `?${reste}` : '');
}

/** « /index.html » et « / » mènent presque toujours à la même page : leur clé commune. À confirmer en comparant ce qu'elles disent. */
export const cleDuDossier = (adresse) => cle(adresse).replace(/\/(?:index|default)\.(?:html?|php|aspx?)(?=$|\?)/i, '').replace(/^([^/?]+)(?=$|\?)/, '$1/');

/** Toutes les adresses citées par une page : [{ adresse, interne, page, regle, ligne, extrait, texte }]. */
export function liensDe(html, base) {
  const page = lirePage(html);
  const depart = new URL(base);
  const ancrage = page.un('base[href]')?.getAttribute('href');
  const reference = ancrage && URL.canParse(ancrage, base) ? new URL(ancrage, base) : depart;
  const trouves = new Map();
  for (const [selecteur, attribut, { regle }] of SORTES) {
    for (const element of page.tous(selecteur)) {
      const extrait = (element.getAttribute(attribut) || '').trim();
      if (!extrait || /^(?:#|data:|javascript:|mailto:|tel:|sms:|blob:|about:)/i.test(extrait) || estCache(element)) continue;
      let url;
      try { url = new URL(extrait, reference); } catch { continue; }
      if (!/^https?:$/.test(url.protocol) || A_NE_PAS_OUVRIR.test(url.href)) continue;
      url.hash = '';
      const interne = hote(url) === hote(depart);
      if (!interne && PARTAGE.test(url.href)) continue;
      if (trouves.has(url.href)) continue;
      const lien = regle === 'liens/page-introuvable';
      trouves.set(url.href, { adresse: url.href, interne, regle, page: lien && interne && !FICHIER.test(url.pathname), ligne: page.ligne(element), extrait, texte: lien ? element.text.replace(/\s+/g, ' ').trim().slice(0, 80) : '' });
    }
  }
  return [...trouves.values()];
}

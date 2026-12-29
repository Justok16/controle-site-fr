// Point d'entrée de la version en ligne.
import { controlerDossier, controlerHtml, compter } from '../../src/index.js';
import { lirePage, MENTIONS } from '../../src/page.js';
import { vider, deposer } from './fs-navigateur.js';
import { EXPLICATIONS } from '../explications.js';

const encodeur = new TextEncoder();

/** fichiers : [{ chemin: 'index.html', octets: Uint8Array }] */
export function controlerFichiers(fichiers, options = {}) {
  vider();
  for (const f of fichiers) deposer(`/site/${f.chemin}`, f.octets);
  return controlerDossier('/site', options);
}

export function controlerTexte(html, options = {}) {
  const problemes = controlerHtml(html, options);
  return { pages: ['page.html'], problemes, total: compter(problemes) };
}

/**
 * Mentions légales d'un site en ligne : seulement les règles « legal », sur la page trouvée depuis l'accueil.
 * html vaut null quand aucun lien n'a été trouvé.
 */
export function controlerMentions(accueil, html) {
  vider();
  deposer('/site/index.html', encodeur.encode(accueil));
  if (html !== null) deposer('/site/mentions-legales.html', encodeur.encode(html));
  return controlerDossier('/site').problemes.filter((p) => p.regle.startsWith('legal/') && (html === null || p.fichier === 'mentions-legales.html' || p.regle === 'legal/numero-absent'));
}

/** Adresse de la page de mentions légales citée par une page, ou null. */
export function lienMentions(html, base) {
  for (const a of lirePage(html).tous('a[href]')) {
    const adresse = a.getAttribute('href').trim();
    if (/^(?:#|javascript:|mailto:|tel:)/i.test(adresse)) continue;
    let url;
    try { url = new URL(adresse, base); } catch { continue; }
    let chemin = url.pathname;
    try { chemin = decodeURIComponent(chemin).normalize('NFC'); } catch { /* adresse mal encodée : gardée telle quelle */ }
    if (MENTIONS.test(chemin) || MENTIONS.test(a.text.replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é'))) return url.href;
  }
  return null;
}

export { siretValide, sirenValide } from '../../src/regles/legal.js';
export { robotsBloqueTout } from '../../src/regles/referencement.js';
export { corrigerHtml, corrigerTexte } from '../../src/corriger.js';
export { CATALOGUE, ancre } from '../../src/catalogue.js';
export { EXPLICATIONS };

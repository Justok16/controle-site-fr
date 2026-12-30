import { lirePage, MENTIONS } from '../../../src/page.js';

/** « /mentions-legales », « /fr/informations-legales.php », « /legal/ » : la page de mentions elle-même, pas un guide ou un générateur qui en parle. */
export const estPageDeMentions = (chemin) => /(?:^|\/)(?:(?:mentions?|informations?|infos?|notices?)[-_ ]*l[eé]gales?|legal(?:[-_ ]?(?:notice|mentions?))?)(?:\.\w+)?\/?$/i.test(chemin);

/** Adresse de la page de mentions légales citée par une page, ou null. La vraie page passe avant une page dont le nom ou le lien en parle. */
export function lienMentions(html, base) {
  let approchante = null;
  for (const a of lirePage(html).tous('a[href]')) {
    const adresse = a.getAttribute('href').trim();
    if (/^(?:#|javascript:|mailto:|tel:)/i.test(adresse)) continue;
    let url;
    try { url = new URL(adresse, base); } catch { continue; }
    let chemin = url.pathname;
    try { chemin = decodeURIComponent(chemin).normalize('NFC'); } catch { /* adresse mal encodée : gardée telle quelle */ }
    if (MENTIONS.test(chemin) || MENTIONS.test(a.text.replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é'))) {
      if (estPageDeMentions(chemin)) return url.href;
      approchante ??= url.href;
    }
  }
  return approchante;
}

/** La page est-elle bien une page de mentions ? Un lien « Mentions légales » peut mener à l'accueil d'un autre site,
 *  comme celui de la Direction de l'information légale et administrative, éditeur de Service Public. */
export function parleDeMentions(html, adresse) {
  const page = lirePage(html);
  let chemin = new URL(adresse).pathname;
  try { chemin = decodeURIComponent(chemin).normalize('NFC'); } catch { /* adresse mal encodée : gardée telle quelle */ }
  // Un titre qui n'en parle pas (« RGPD », nom de l'entreprise) n'empêche pas la page de donner les mentions : la loi demande ces mots-là.
  if (/(?:direct(?:eur|rice)|responsable)[^.:;!?]{0,30}publication|h[ée]berg(?:eur|ement|é)[^.!?]{0,40}(?: par |:|soci[ée]t[ée])/i.test(page.texteSuivi())) return true;
  return [chemin, page.un('title')?.text, ...page.tous('h1, h2').map((t) => t.text)].some((t) => MENTIONS.test((t || '').replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é').replace(/information l[ée]gale et administrative/gi, '')));
}

/** Ne garde que les règles légales, sur la page de mentions (ou l'absence de page). */
export const seulementLegal = (problemes, sansPage) => problemes.filter((p) => p.regle.startsWith('legal/') && (sansPage || p.fichier === 'mentions-legales.html' || p.regle === 'legal/numero-absent'));

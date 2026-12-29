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

/** Ne garde que les règles légales, sur la page de mentions (ou l'absence de page). */
export const seulementLegal = (problemes, sansPage) => problemes.filter((p) => p.regle.startsWith('legal/') && (sansPage || p.fichier === 'mentions-legales.html' || p.regle === 'legal/numero-absent'));

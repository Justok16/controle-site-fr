// Numéros de téléphone français affichés mais non cliquables.
import { passages } from '../chercher.js';
import { aPourAncetre, extrait } from '../page.js';

const NUMERO = /(?:(?:\+|00)33[ .]?[1-9]|0[1-9])(?:[ .]?\d{2}){4}(?!\d)/gu;
/** Un chiffre ou un « + » juste devant : c'est le milieu d'un nombre plus long. */
const COUPE = /[\d+]$/;

/** « Fax : 05 45 … » : personne n'appelle un fax d'un geste. */
const FAX = /(?:fax|t[ée]l[ée]copie(?:ur)?)[\s\u00a0\u202f]*[:.]?[\s\u00a0\u202f]*$/i;

export default {
  nom: 'telephone',
  page(page, signaler) {
    for (const [i, { texte, noeud }] of page.textes.entries()) {
      for (const m of passages(NUMERO, texte, COUPE)) {
        const cliquable = aPourAncetre(noeud, (e) => e.rawTagName?.toLowerCase() === 'a' && /^tel:/i.test(e.getAttribute('href') || ''));
        const avant = `${m.index < 20 ? (page.textes[i - 1]?.texte || '').slice(-20) : ''}${texte.slice(0, m.index)}`;
        if (!cliquable && !FAX.test(avant.slice(-40))) {
          signaler({ regle: 'telephone/non-cliquable', niveau: 'info', ...page.ou(noeud, texte, m.index), message: 'Numéro de téléphone non cliquable : sur téléphone, le client ne peut pas appeler d’un geste.', extrait: extrait(texte, m.index), aide: 'L’entourer d’un lien <a href="tel:+33…">.' });
        }
      }
    }
  },
};

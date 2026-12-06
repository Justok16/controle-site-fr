// Numéros de téléphone français affichés mais non cliquables.
import { aPourAncetre, extrait } from '../page.js';

const NUMERO = /(?<![\d+])(?:(?:\+|00)33[ .]?[1-9]|0[1-9])(?:[ .]?\d{2}){4}(?!\d)/gu;

export default {
  nom: 'telephone',
  page(page, signaler) {
    for (const { texte, noeud } of page.textes) {
      NUMERO.lastIndex = 0;
      let m;
      while ((m = NUMERO.exec(texte))) {
        const cliquable = aPourAncetre(noeud, (e) => e.rawTagName?.toLowerCase() === 'a' && /^tel:/i.test(e.getAttribute('href') || ''));
        if (!cliquable) {
          signaler({ regle: 'telephone/non-cliquable', niveau: 'info', ligne: page.ligne(noeud), message: 'Numéro de téléphone non cliquable : sur téléphone, le client ne peut pas appeler d’un geste.', extrait: extrait(texte, m.index), aide: 'L’entourer d’un lien <a href="tel:+33…">.' });
        }
      }
    }
  },
};

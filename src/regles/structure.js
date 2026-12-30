// Langue, titre, description, affichage sur téléphone, titres de page.
import { horsIndex } from './referencement.js';

/** <h1> présent dans le code mais absent de l'arbre : la balise n'est pas refermée. */
const H1_OUVERT = /<h1[\s>]/i;
const HORS_PAGE = /<!--[\s\S]*?-->|<(script|style|noscript|template|textarea)\b[\s\S]*?<\/\1\s*>/gi;

export default {
  nom: 'page',
  page(page, signaler) {
    if (!page.un('html')) return; // fragment de page : rien à dire
    if (!page.langue) {
      signaler({ regle: 'page/langue', niveau: 'alerte', ligne: 1, message: 'La balise <html> n’a pas d’attribut lang.', aide: 'Écrire <html lang="fr"> : les lecteurs d’écran et Google en ont besoin.' });
    }
    if (!page.un('meta[charset]') && !page.tous('meta[http-equiv]').some((m) => /charset=/i.test(m.getAttribute('content') || ''))) {
      signaler({ regle: 'page/encodage', niveau: 'avertissement', ligne: 1, message: 'Encodage non déclaré : les accents peuvent s’afficher de travers.', aide: 'Ajouter <meta charset="utf-8"> au début de <head>.' });
    }
    if (!page.un('meta[name="viewport" i]')) {
      signaler({ regle: 'page/telephone', niveau: 'alerte', ligne: 1, message: 'Pas de balise viewport : la page s’affichera en tout petit sur téléphone.', aide: 'Ajouter <meta name="viewport" content="width=device-width, initial-scale=1">.' });
    }

    const titre = page.un('title');
    const texteTitre = (titre?.text || '').replace(/\s+/g, ' ').trim();
    if (!texteTitre) {
      signaler({ regle: 'page/titre', niveau: 'alerte', ligne: titre ? page.ligne(titre) : 1, message: 'La page n’a pas de titre (<title>).' });
    } else if (texteTitre.length > 65) {
      signaler({ regle: 'page/titre-long', niveau: 'info', ligne: page.ligne(titre), message: `Titre de ${texteTitre.length} caractères : Google le coupe vers 60.`, extrait: texteTitre });
    }

    const description = page.un('meta[name="description" i]');
    const texteDescription = (description?.getAttribute('content') || '').trim();
    // La description ne sert qu'à Google : inutile sur une page qu'il ne doit pas lire (noindex, page d'erreur).
    if (horsIndex(page)) {
      /* rien */
    } else if (!texteDescription) {
      signaler({ regle: 'page/description', niveau: 'avertissement', ligne: description ? page.ligne(description) : 1, message: 'Pas de description pour les moteurs de recherche (meta description).' });
    } else if (texteDescription.length > 160) {
      signaler({ regle: 'page/description-longue', niveau: 'info', ligne: page.ligne(description), message: `Description de ${texteDescription.length} caractères : elle sera coupée vers 155.` });
    }

    const h1 = page.tous('h1');
    if (h1.length === 0 && H1_OUVERT.test(page.html.replace(HORS_PAGE, ' '))) {
      signaler({ regle: 'page/h1', niveau: 'avertissement', ligne: 1, message: 'Le titre principal (<h1>) n’est jamais refermé : tout ce qui suit est lu comme un titre.', aide: 'Ajouter </h1> à la fin du titre.' });
    } else if (h1.length === 0) {
      signaler({ regle: 'page/h1', niveau: 'avertissement', ligne: 1, message: 'Aucun titre principal (<h1>) dans la page.' });
    } else if (h1.length > 1) {
      signaler({ regle: 'page/h1-multiple', niveau: 'info', ligne: page.ligne(h1[1]), message: `${h1.length} titres principaux (<h1>) : un seul suffit.` });
    }
  },

  site(pages, signaler) {
    const parTitre = new Map();
    for (const page of pages) {
      const titre = page.titre;
      if (!titre) continue;
      if (!parTitre.has(titre)) parTitre.set(titre, []);
      parTitre.get(titre).push(page.fichier);
    }
    for (const [titre, fichiers] of parTitre) {
      for (const fichier of fichiers.slice(1)) {
        signaler({ regle: 'page/titre-en-double', niveau: 'avertissement', fichier, ligne: 1, message: `Même titre que ${fichiers[0]} : chaque page doit avoir le sien.`, extrait: titre });
      }
    }
  },
};

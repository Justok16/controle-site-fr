// Typographie française : espaces insécables, guillemets, points de suspension.
import { extrait } from '../page.js';

const INSECABLE = '  ';

export default {
  nom: 'typo',
  page(page, signaler) {
    if (page.langue && !page.langue.startsWith('fr')) return;
    for (const { texte, noeud } of page.textes) {
      const ligne = page.ligne(noeud);
      let m;

      // « Bonjour! » : aucune espace avant un signe double.
      const colle = new RegExp(`([^\\s!?${INSECABLE}])([;!?»]|:(?!\\/\\/))(?=\\s|$|[»)"'’.,])`, 'gu');
      while ((m = colle.exec(texte))) {
        if (m[2] === ':' && /\d/.test(m[1]) && /^\d/.test(texte.slice(m.index + 2))) continue;
        if (/[:;]/.test(m[2]) && /^[-(]/.test(m[1])) continue; // frimousses :-) ;-)
        signaler({
          regle: 'typo/espace-avant-ponctuation',
          niveau: 'avertissement',
          ligne,
          message: `Il manque une espace insécable avant « ${m[2]} ».`,
          extrait: extrait(texte, m.index + 1),
          aide: 'Écrire &nbsp; (ou &#8239; pour une espace fine) avant : ; ! ? et ».',
        });
      }

      // « Bonjour ! » avec une espace ordinaire : le signe peut passer seul à la ligne.
      const ordinaire = /[ \t\n]([;:!?»])(?=\s|$|[»)"'’])/gu;
      while ((m = ordinaire.exec(texte))) {
        signaler({
          regle: 'typo/espace-insecable',
          niveau: 'info',
          ligne,
          message: `Espace ordinaire avant « ${m[1]} » : le signe peut se retrouver seul en début de ligne.`,
          extrait: extrait(texte, m.index + 1),
          aide: 'Remplacer l’espace par &nbsp;.',
        });
      }

      // « texte : espace insécable après le guillemet ouvrant.
      const ouvrant = new RegExp(`«(?![${INSECABLE}])`, 'gu');
      while ((m = ouvrant.exec(texte))) {
        const suite = texte.slice(m.index + 1);
        if (!suite) continue; // le texte continue dans une autre balise : « <strong>…
        if (/^\s/.test(suite)) {
          signaler({
            regle: 'typo/espace-insecable',
            niveau: 'info',
            ligne,
            message: 'Espace ordinaire après « « » : le guillemet peut se retrouver seul en fin de ligne.',
            extrait: extrait(texte, m.index),
            aide: 'Écrire «&nbsp;texte&nbsp;».',
          });
          continue;
        }
        signaler({
          regle: 'typo/espace-apres-guillemet',
          niveau: 'avertissement',
          ligne,
          message: 'Il manque une espace insécable après « « ».',
          extrait: extrait(texte, m.index),
          aide: 'Écrire «&nbsp;texte&nbsp;».',
        });
      }

      // "texte" : guillemets droits.
      const droits = /(=?)"[^"\n]{1,200}"/gu;
      while ((m = droits.exec(texte))) {
        if (m[1]) continue; // attribut="…" : du code collé dans le texte, pas une citation
        signaler({
          regle: 'typo/guillemets-droits',
          niveau: 'info',
          ligne,
          message: 'Guillemets droits : en français, on écrit « … ».',
          extrait: extrait(texte, m.index),
        });
      }

      // ... au lieu de …
      const suspension = /(?<!\.)\.\.\.(?!\.)/gu;
      while ((m = suspension.exec(texte))) {
        signaler({
          regle: 'typo/points-de-suspension',
          niveau: 'info',
          ligne,
          message: 'Trois points séparés : utiliser le caractère « … ».',
          extrait: extrait(texte, m.index),
        });
      }
    }
  },
};

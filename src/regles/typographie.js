// Typographie française : espaces insécables, guillemets, points de suspension.
import { passages } from '../chercher.js';
import { extrait } from '../page.js';

const INSECABLE = '  ';

const EN_LIGNE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'em', 'font', 'i', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'u']);

/** Le paragraphe, la cellule ou le titre qui contient ce morceau de texte. */
function bloc(noeud) {
  let n = noeud;
  while (n && EN_LIGNE.has((n.rawTagName || '').toLowerCase())) n = n.parentNode;
  return n;
}

export default {
  nom: 'typo',
  page(page, signaler) {
    if (page.langue && !page.langue.startsWith('fr')) return;
    // Guillemets ouverts dans chaque bloc. Un « » » que rien n'ouvre n'est pas un guillemet :
    // fil d'Ariane (« Accueil » Services »), « Lire la suite » »…
    const ouverts = new Map();
    for (const { texte, noeud, parent } of page.textes) {
      const contenant = bloc(parent);
      const deja = ouverts.get(contenant) || 0;
      const solde = (fin) => deja + (texte.slice(0, fin).match(/«/g) || []).length - (texte.slice(0, fin).match(/»/g) || []).length;
      ouverts.set(contenant, Math.max(0, solde(texte.length)));
      let m;

      // « Bonjour! » : aucune espace avant un signe double.
      const colle = new RegExp(`([^\\s!?${INSECABLE}])([;!?»]|:(?!\\/\\/))(?=\\s|$|[»)"'’.,])`, 'gu');
      while ((m = colle.exec(texte))) {
        if (m[2] === '»' && solde(m.index + 1) < 1) continue;
        if (m[2] === ':' && /\d/.test(m[1]) && /^\d/.test(texte.slice(m.index + 2))) continue;
        if (/[:;]/.test(m[2]) && /^[-(]/.test(m[1])) continue; // frimousses :-) ;-)
        signaler({
          regle: 'typo/espace-avant-ponctuation',
          niveau: 'avertissement',
          ...page.ou(noeud, texte, m.index + 1),
          message: `Il manque une espace insécable avant « ${m[2]} ».`,
          extrait: extrait(texte, m.index + 1),
          aide: 'Écrire &nbsp; (ou &#8239; pour une espace fine) avant : ; ! ? et ».',
        });
      }

      // « Bonjour ! » avec une espace ordinaire : le signe peut passer seul à la ligne.
      const ordinaire = /[ \t\n]([;:!?](?=\s|$|[»)"'’])|»)/gu;
      while ((m = ordinaire.exec(texte))) {
        if (m[1] === '»' && solde(m.index) < 1) continue;
        signaler({
          regle: 'typo/espace-insecable',
          niveau: 'info',
          ...page.ou(noeud, texte, m.index + 1),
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
            ...page.ou(noeud, texte, m.index),
            message: 'Espace ordinaire après « « » : le guillemet peut se retrouver seul en fin de ligne.',
            extrait: extrait(texte, m.index),
            aide: 'Écrire «&nbsp;texte&nbsp;».',
          });
          continue;
        }
        signaler({
          regle: 'typo/espace-apres-guillemet',
          niveau: 'avertissement',
          ...page.ou(noeud, texte, m.index),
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
          ...page.ou(noeud, texte, m.index),
          message: 'Guillemets droits : en français, on écrit « … ».',
          extrait: extrait(texte, m.index),
        });
      }

      // ... au lieu de …
      for (const s of passages(/\.\.\.(?!\.)/gu, texte, /\.$/)) {
        signaler({
          regle: 'typo/points-de-suspension',
          niveau: 'info',
          ...page.ou(noeud, texte, s.index),
          message: 'Trois points séparés : utiliser le caractère « … ».',
          extrait: extrait(texte, s.index),
        });
      }
    }
  },
};

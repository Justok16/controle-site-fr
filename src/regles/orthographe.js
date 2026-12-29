// Mots absents du dictionnaire français (seulement avec --orthographe).
// Un dictionnaire ne connaît ni les noms propres ni tous les termes de métier : simple conseil, jamais une alerte.
import { extrait } from '../page.js';

// Mots justes des métiers du bâtiment absents du dictionnaire Hunspell (vérifié avec dictionary-fr 3.0.0).
const METIERS = new Set(['démoussage', 'démousser', 'démoussant', 'hydrofugation', 'remaniage', 'abergement', 'placo', 'carport']);

const caches = new WeakMap(); // correcteur → Map(mot → suggestions ou null si le mot est juste)

function verifier(correcteur, mot) {
  if (!caches.has(correcteur)) caches.set(correcteur, new Map());
  const cache = caches.get(correcteur);
  if (cache.has(mot)) return cache.get(mot);
  const juste = (m) => correcteur.correct(m);
  let ok = METIERS.has(mot) || METIERS.has(mot.replace(/s$/, '')) || juste(mot);
  // Mot composé : chaque partie connue suffit (« éco-responsable », « micro-entreprise »).
  if (!ok && mot.includes('-')) ok = mot.split('-').every((p) => p.length < 3 || juste(p) || juste(p.replace(/'$/, '')));
  // Élision rare que le dictionnaire ne connaît pas en entier (« qu'artisan ») : la partie après l'apostrophe suffit.
  if (!ok && mot.includes("'")) ok = juste(mot.slice(mot.lastIndexOf("'") + 1));
  const resultat = ok ? null : correcteur.suggest(mot).slice(0, 3);
  cache.set(mot, resultat);
  return resultat;
}

export default {
  nom: 'orthographe',
  page(page, signaler, contexte) {
    const correcteur = contexte.options?.orthographe;
    if (!correcteur || typeof correcteur.correct !== 'function') return;
    if (page.langue && !page.langue.startsWith('fr')) return;
    const acceptes = new Set((contexte.options.motsAcceptes || []).map((m) => m.toLowerCase().replace(/’/g, "'")));
    const vus = new Set();
    for (const { texte, noeud } of page.textes) {
      const morceaux = texte.replace(/’/g, "'").matchAll(/\S+/g);
      for (const m of morceaux) {
        const mot = m[0].replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
        if (/^[(«"]?\.\p{L}/u.test(m[0])) continue; // extension de fichier : « .ics », « .pdf »
        // Noms propres, sigles, adresses, nombres, alphabet phonétique : laissés de côté.
        if (mot.length < 3 || /[^a-zàâäçéèêëîïôöùûüÿœæ'-]/u.test(mot) || vus.has(mot) || acceptes.has(mot)) continue;
        vus.add(mot);
        const suggestions = verifier(correcteur, mot);
        if (!suggestions) continue;
        signaler({
          regle: 'orthographe/mot-inconnu',
          niveau: 'info',
          ...page.ou(noeud, texte, m.index),
          message: `Mot inconnu du dictionnaire : « ${mot} »${suggestions.length ? ` (peut-être : ${suggestions.join(', ')})` : ''}.`,
          extrait: extrait(texte.replace(/’/g, "'"), m.index),
          aide: 'Si le mot est juste (nom propre, terme du métier), l’ajouter à « motsAcceptes » dans .controle-site-fr.json.',
        });
      }
    }
  },
};

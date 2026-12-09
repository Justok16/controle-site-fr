// Point d'entrée de la version en ligne.
import { controlerDossier, controlerHtml, compter } from '../src/index.js';
import { vider, deposer } from './fs-navigateur.js';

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

export { siretValide, sirenValide } from '../src/regles/legal.js';
export { robotsBloqueTout } from '../src/regles/referencement.js';
export { corrigerHtml, corrigerTexte } from '../src/corriger.js';
export { CATALOGUE, URL_DOC, ancre } from '../src/catalogue.js';

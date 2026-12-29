// Point d'entrée de la version en ligne.
import { controlerDossier, controlerHtml, compter } from '../../src/index.js';
import { seulementLegal } from './communs/lien-mentions.js';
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
  return seulementLegal(controlerDossier('/site').problemes, html === null);
}

export { lienMentions } from './communs/lien-mentions.js';
export { siretValide, sirenValide } from '../../src/regles/legal.js';
export { robotsBloqueTout } from '../../src/regles/referencement.js';
export { corrigerHtml, corrigerTexte } from '../../src/corriger.js';
export { CATALOGUE, ancre } from '../../src/catalogue.js';
export { EXPLICATIONS };

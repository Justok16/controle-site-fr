// Point d'entrée de la version en ligne.
import { controlerDossier, controlerHtml, compter } from '../../src/index.js';
import { lirePage } from '../../src/page.js';
import { seulementLegal } from './communs/lien-mentions.js';
import { vider, deposer } from './fs-navigateur.js';
import { CATALOGUE as REGLES } from '../../src/catalogue.js';
import { EXPLICATIONS as DU_CODE } from '../explications.js';
import { EN_LIGNE, EXPLICATIONS_EN_LIGNE } from '../regles-en-ligne.js';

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
export function controlerMentions(accueil, html, options = {}) {
  vider();
  deposer('/site/index.html', encodeur.encode(accueil));
  if (html !== null) deposer('/site/mentions-legales.html', encodeur.encode(html));
  return seulementLegal(controlerDossier('/site', options).problemes, html === null);
}

/** Le texte qu'un visiteur peut lire, sans les scripts ni les balises. */
export const texteDe = (html) => lirePage(html).texteSuivi().replace(/\s+/g, ' ').trim();

export { estPageDeMentions, lienMentions, parleDeMentions } from './communs/lien-mentions.js';
export { siretValide, sirenValide } from '../../src/regles/legal.js';
export { robotsBloqueTout } from '../../src/regles/referencement.js';
export { corrigerHtml, corrigerTexte } from '../../src/corriger.js';
export { ancre } from '../../src/catalogue.js';
export { resumer } from './communs/resumer.js';
export { bilanRetractation, sansRetractation } from './communs/retractation.js';
export { bilanUnion } from './communs/retractation-ue.js';
export const CATALOGUE = { ...REGLES, ...EN_LIGNE };
export const EXPLICATIONS = { ...DU_CODE, ...EXPLICATIONS_EN_LIGNE };

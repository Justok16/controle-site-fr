// Petits outils d'affichage communs aux scripts du site.
import { selon } from './langue.js';
import { morceaux } from './texte.js';

export const el = (nom, classe, ...contenu) => {
  const e = document.createElement(nom);
  if (classe) e.className = classe;
  e.append(...contenu.filter((c) => c !== undefined && c !== null && c !== false && c !== ''));
  return e;
};
const SVG = 'http://www.w3.org/2000/svg';
export const svg = (nom, attributs = {}, ...enfants) => {
  const e = document.createElementNS(SVG, nom);
  for (const [cle, valeur] of Object.entries(attributs)) e.setAttribute(cle, valeur);
  e.append(...enfants);
  return e;
};
/** Générateurs : ce qui reste à remplir, sans couper « e-mail » en deux sur un téléphone. */
export function direManques(ou, manques, complet) {
  ou.className = `verdict${manques.length ? '' : ' bon'}`;
  ou.replaceChildren(...(manques.length ? ['Il reste à remplir\u00a0: ', ...`${manques.join(', ')}.`.split(/(\S*-\S*)/).map((t, i) => (i % 2 ? el('span', 'uni', t) : t))] : [complet]));
}
export const accord = (n, un, plusieurs = `${un}s`) => `${n}\u00a0${n > 1 ? plusieurs : un}`;

/** Élément rempli d'un texte des règles : la prose est bien ponctuée, le code reste tel quel. */
export const prose = (nom, classe, texte, typo) => el(nom, classe, ...morceaux(texte).map((m) => (m.code ? el('code', '', m.texte) : typo(m.texte))));

export function bouton(texte, action, classe = '') {
  const b = el('button', classe, texte);
  b.type = 'button';
  b.addEventListener('click', () => action(b));
  return b;
}
export const confirmer = (b, texte) => {
  const avant = b.dataset.nom || b.textContent;
  b.dataset.nom = avant;
  b.textContent = texte;
  setTimeout(() => { b.textContent = avant; }, 1800);
};
export const copier = async (b, texte, fait = selon('Copié', 'Copied', 'Copiado', 'Kopiert')) => { try { await navigator.clipboard.writeText(texte); confirmer(b, fait); } catch { confirmer(b, selon('Copie impossible', 'Could not copy', 'No se ha podido copiar', 'Kopieren nicht möglich')); } };
export function telecharger(nom, texte, type) {
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([texte], { type }));
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/**
 * Lit un service qui répond ligne par ligne (une ligne = un objet JSON) et appelle recevoir pour chacun, dans l'ordre.
 * Une erreur claire du serveur est rendue telle quelle ({ clair: true }). Si recevoir rend false, la lecture s'arrête là.
 */
export async function lireAuFilDeLEau(adresse, recevoir, signal) {
  const reponse = await fetch(adresse, { signal });
  if (!reponse.ok) {
    const { erreur } = await reponse.json().catch(() => ({}));
    throw Object.assign(new Error(erreur || selon('Impossible de lire ce site.', 'This site cannot be read.', 'Esta web no se puede leer.', 'Diese Website lässt sich nicht lesen.')), { clair: Boolean(erreur) });
  }
  const lecteur = reponse.body.getReader();
  const decodeur = new TextDecoder();
  let reste = '';
  for (;;) {
    const { done, value } = await lecteur.read();
    reste += done ? decodeur.decode() : decodeur.decode(value, { stream: true });
    const lignes = reste.split('\n');
    reste = lignes.pop();
    for (const ligne of lignes) if (ligne && await recevoir(JSON.parse(ligne)) === false) { await lecteur.cancel(); return; }
    if (done) break;
  }
}

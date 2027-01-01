// Un bilan se lit point par point : ce qui va, ce qui ne va pas, et quoi faire. Commun aux pages qui répondent à une seule question.
import { el } from './dom.js';
import { selon } from './langue.js';

const ETAT = { bon: selon('En ordre', 'In order'), info: selon('À savoir', 'Good to know'), avertissement: selon('À corriger', 'To fix'), alerte: selon('À corriger', 'To fix') };
const DEUX_POINTS = selon(' :', ':');

/** points : [{ etat, nom, texte }]. suite(point) rend ce qui s'ajoute après le texte : un lien, par exemple. */
export const listeDePoints = (points, suite = () => []) => el('ul', 'casses points', ...points.map((p) => el('li', 'casse', el('span', `etat ${p.etat}`, ETAT[p.etat]), el('div', '', el('h3', 'point', p.nom), el('p', 'point-texte', p.texte, ...suite(p))))));

export const aCorriger = (points) => points.filter((p) => p.etat === 'alerte' || p.etat === 'avertissement' || p.regle).length;

export const bilanEnTexte = (titre, points) => [titre, '', ...points.map((p) => `- ${p.etat === 'bon' ? 'OK' : ETAT[p.etat]}${DEUX_POINTS} ${p.nom}. ${p.texte}`)].join('\n');

// Ce que dit l'annuaire officiel des entreprises, en une phrase. Commun à la page « Vérifier un SIRET » et au serveur MCP.
import { enToutesLettres } from './dates.js';

const jour = (date) => (typeof date === 'string' && /^\d{4}-\d\d-\d\d/.test(date) ? ` le ${enToutesLettres(date.slice(0, 10), 'UTC')}` : '');
export const grouper = (n) => (n.length === 14 ? n.replace(/^(\d{3})(\d{3})(\d{3})(\d{5})$/, '$1 $2 $3 $4') : n.replace(/^(\d{3})(\d{3})(\d{3})$/, '$1 $2 $3'));

export function phraseEntreprise(e) {
  if (!e.trouvee) return 'L’annuaire public des entreprises ne connaît pas ce numéro. L’entreprise est peut-être « non diffusible », ou toute neuve. Sinon, vérifiez le numéro sur un document officiel.';
  if (!e.active) return `${e.nom} : entreprise fermée${jour(e.fermee)}, d’après l’annuaire public des entreprises.`;
  if (e.etablissementFerme) return `${e.nom} est en activité, mais ce SIRET est celui d’un ancien local, fermé${jour(e.etablissementFerme)}.${e.siege ? ` SIRET du siège actuel : ${grouper(e.siege)}.` : ''}`;
  return `${e.nom} : entreprise en activité, d’après l’annuaire public des entreprises.${e.adresse ? ` Adresse : ${e.adresse}.` : ''}`;
}

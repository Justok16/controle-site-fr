// L'entreprise derrière un SIRET ou un SIREN, dans l'annuaire officiel de l'État (données publiques, sans clé) :
// https://recherche-entreprises.api.gouv.fr/docs/ ; règles : https://recherche-entreprises.api.gouv.fr/openapi.json (7 demandes par seconde au plus)
import { siretValide, sirenValide } from '../src/regles/legal.js';
import { AGENT } from './reseau.js';

export { estHebergeur, numerosDe } from '../site/scripts/communs/numeros.js';

const API = 'https://recherche-entreprises.api.gouv.fr/search?per_page=1&q=';
const ESPACES = /[\s.\u00a0\u202f-]/g;
/**
 * Rend null si l'annuaire ne répond pas, { numero, trouvee: false } si le numéro n'y est pas, sinon
 * { numero, trouvee, nom, active, fermee (date), siege, adresse, etablissementFerme (date ou true) }.
 */
export async function chercherEntreprise(demande, { appeler = fetch, delai = 5000 } = {}) {
  const numero = String(demande).replace(ESPACES, '');
  if (!(numero.length === 14 ? siretValide(numero) : sirenValide(numero))) return null;
  try {
    const reponse = await appeler(API + numero, { signal: AbortSignal.timeout(delai), headers: { 'user-agent': AGENT, accept: 'application/json' } });
    if (!reponse.ok) return null;
    const { results } = await reponse.json();
    const e = results?.find((r) => r.siren === numero.slice(0, 9));
    if (!e) return { numero, trouvee: false };
    const siege = e.siege || {};
    const lieu = numero.length === 14 ? [...(e.matching_etablissements || []), siege].find((l) => l.siret === numero) : siege;
    return {
      numero, trouvee: true,
      nom: e.nom_raison_sociale || e.nom_complet || '',
      active: e.etat_administratif === 'A',
      fermee: e.date_fermeture || null,
      siege: siege.siret || null,
      adresse: lieu?.adresse || null,
      etablissementFerme: numero.length === 14 && lieu?.etat_administratif === 'F' ? lieu.date_fermeture || true : null,
    };
  } catch {
    return null;
  }
}

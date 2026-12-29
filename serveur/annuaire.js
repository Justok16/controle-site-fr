// L'entreprise derrière un SIRET ou un SIREN, dans l'annuaire officiel de l'État (données publiques, sans clé) :
// https://recherche-entreprises.api.gouv.fr/docs/ ; règles : https://recherche-entreprises.api.gouv.fr/openapi.json (7 demandes par seconde au plus)
import { siretValide, sirenValide } from '../src/regles/legal.js';
import { AGENT } from './reseau.js';

const API = 'https://recherche-entreprises.api.gouv.fr/search?per_page=1&q=';
const ESPACES = /[\s.\u00a0\u202f-]/g;
const NUMERO = /\b(SIRET|SIREN|R\.?\s?C\.?\s?S)\b[^\d]{0,40}((?:\d[ .\u00a0\u202f]?){13}\d|(?:\d[ .\u00a0\u202f]?){8}\d)(?![ .\u00a0\u202f]?\d)/giu;

// Les hébergeurs cités dans les mentions légales : leur SIRET n'est pas celui du site.
const HEBERGEURS = /\b(?:OVH|O2SWITCH|IONOS|1&1|GANDI|ONLINE|SCALEWAY|IKOULA|LIGNE WEB SERVICES|LWS|PLANETHOSTER|INFOMANIAK|HOSTINGER|SOLOCAL|AMEN|NUXIT|NFRANCE|PHPNET|WEBLOY|ALWAYSDATA|GOOGLE|AMAZON|MICROSOFT|WIX|ORANGE|SFR|FREE|CLARANET|ECRITEL|OXEVA|OCTOPUCE|SYSTONIC|HAISOFT|EASYHOSTER|WEB4ALL|CELEONET|ADISTA)\b/i;
export const estHebergeur = (nom) => HEBERGEURS.test(nom);

/** Les numéros bien formés cités dans un texte, sans doublon : un SIRET remplace le SIREN de la même entreprise. */
export function numerosDe(texte) {
  const trouves = new Set();
  for (const m of texte.matchAll(NUMERO)) {
    const n = m[2].replace(/\D/g, '');
    if (n.length === 14 ? siretValide(n) : sirenValide(n)) trouves.add(n);
  }
  const sirets = [...trouves].filter((n) => n.length === 14);
  return [...sirets, ...[...trouves].filter((n) => n.length === 9 && !sirets.some((s) => s.startsWith(n)))];
}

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

// Les numéros d'entreprise cités dans un texte. Commun au navigateur (verifier-mentions.js) et au serveur (serveur/annuaire.js).
import { sirensDeTva, sirenValide, siretsIsoles, siretValide } from '../../../src/regles/legal.js';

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
  for (const n of [...siretsIsoles(texte), ...sirensDeTva(texte)]) trouves.add(n);
  const sirets = [...trouves].filter((n) => n.length === 14);
  return [...sirets, ...[...trouves].filter((n) => n.length === 9 && !sirets.some((s) => s.startsWith(n)))];
}

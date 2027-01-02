import { SITE } from '../src/adresse.js';

/** Les pages et le moteur n'ont pas la même adresse : le navigateur demande une autorisation, donnée à notre site seulement. */
export const autoriserLeSite = (res) => res.setHeader('access-control-allow-origin', new URL(SITE).origin);

// Ce que tous les services en ligne ont en commun : une seule adresse demandée, jamais mise en cache, jamais indexée.
export function preparer(req, res, type = 'application/json; charset=utf-8') {
  autoriserLeSite(res);
  res.setHeader('content-type', type);
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-robots-tag', 'noindex');
  const refuser = (code, erreur) => { res.setHeader('content-type', 'application/json; charset=utf-8'); res.status(code).end(JSON.stringify({ erreur })); return {}; };
  if (req.method !== 'GET') return refuser(405, 'Méthode refusée.');
  const parametres = new URL(req.url, 'http://x').searchParams;
  const demande = String(parametres.get('url') || '').trim();
  if (!demande || demande.length > 2000) return refuser(400, 'Indiquez l’adresse à contrôler.');
  return { demande, parametres };
}

/** Un service simple : une adresse en entrée, un objet JSON en sortie, ou une erreur claire. */
export const service = (travail) => async function handler(req, res) {
  const { demande, parametres } = preparer(req, res);
  if (!demande) return undefined;
  try {
    return res.status(200).end(JSON.stringify(await travail(demande, parametres)));
  } catch (erreur) {
    return res.status(422).end(JSON.stringify({ erreur: erreur.message }));
  }
};

/** Deux façons d'écrire la même adresse (« Durand.fr », « https://durand.fr/ ») ne font qu'une lecture. */
export function cleDAdresse(demande) {
  try {
    const url = new URL(/^https?:/i.test(demande) ? demande : `https://${demande}`);
    return `${/^http:/i.test(demande) ? 'http ' : ''}${url.host}${url.pathname}${url.search}`;
  } catch { return demande; }
}

// Un même site n'est pas relu dix fois par minute à travers nous. Mémoire courte, propre à chaque machine : rien n'est écrit.
const MINUTE = 60_000;
const PAR_MINUTE = 4;
export const TROP_SOUVENT = 'Ce site vient d’être relu plusieurs fois. Attendez une minute.';
const recents = new Map();
export function tropSouvent(adresse, maintenant = Date.now()) {
  let nom;
  try { nom = new URL(/^https?:/i.test(adresse) ? adresse : `https://${adresse}`).hostname.toLowerCase().replace(/^www\./, ''); } catch { return false; }
  for (const [n, dates] of recents) if (dates.every((d) => maintenant - d > MINUTE)) recents.delete(n);
  const dates = (recents.get(nom) || []).filter((d) => maintenant - d < MINUTE);
  if (dates.length >= PAR_MINUTE) return true;
  recents.set(nom, [...dates, maintenant]);
  return false;
}

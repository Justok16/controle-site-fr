// L'entreprise derrière un SIRET ou un SIREN, dans l'annuaire officiel de l'État. Voir serveur/annuaire.js
import { chercherEntreprise } from '../serveur/annuaire.js';
import { autoriserLeSite } from '../serveur/service.js';

export default async function handler(req, res) {
  autoriserLeSite(res);
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('x-robots-tag', 'noindex');
  const numero = String(new URL(req.url, 'http://x').searchParams.get('numero') || '').replace(/\D/g, '');
  if (req.method !== 'GET' || ![9, 14].includes(numero.length)) return res.status(400).end(JSON.stringify({ erreur: 'Donnez un SIREN (9 chiffres) ou un SIRET (14 chiffres).' }));
  const entreprise = await chercherEntreprise(numero);
  if (!entreprise) {
    res.setHeader('cache-control', 'no-store');
    return res.status(503).end(JSON.stringify({ erreur: 'L’annuaire des entreprises ne répond pas pour le moment.' }));
  }
  // Une heure en mémoire chez l'hébergeur : l'annuaire de l'État limite le nombre de demandes.
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=3600');
  return res.status(200).end(JSON.stringify(entreprise));
}

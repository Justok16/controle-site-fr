// Version en ligne : vérifie les liens et les images d'UNE page publique. Voir serveur/liens.js
import { lirePageEtRobots } from './page.js';
import { verifierLiens } from '../serveur/liens.js';

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-robots-tag', 'noindex');
  if (req.method !== 'GET') return res.status(405).end(JSON.stringify({ erreur: 'Méthode refusée.' }));
  const demande = String(new URL(req.url, 'http://x').searchParams.get('url') || '').trim();
  if (!demande || demande.length > 2000) return res.status(400).end(JSON.stringify({ erreur: 'Indiquez l’adresse de la page à contrôler.' }));
  try {
    // La liste des adresses vient de la page elle-même, jamais de l'appelant : ce service ne peut pas servir à viser un autre site.
    const page = await lirePageEtRobots(demande);
    return res.status(200).end(JSON.stringify(await verifierLiens(page.html, page.url)));
  } catch (erreur) {
    return res.status(422).end(JSON.stringify({ erreur: erreur.message }));
  }
}

// Transforme une adresse relative (href, src) en chemin de fichier du site.
import path from 'node:path';
import { decoder } from './nom.js';

export function estExterne(adresse) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(adresse);
}

export function cheminLocal(adresse, fichierPage, racine) {
  if (!adresse || estExterne(adresse) || adresse.startsWith('#')) return null;
  let propre = adresse.split('#')[0].split('?')[0];
  if (!propre) return null;
  propre = decoder(propre);
  const base = propre.startsWith('/') ? racine : path.dirname(path.join(racine, fichierPage));
  const cible = path.resolve(base, propre.replace(/^\/+/, ''));
  const dossier = path.resolve(racine);
  if (cible !== dossier && !cible.startsWith(dossier.endsWith(path.sep) ? dossier : dossier + path.sep)) return null; // sort du dossier contrôlé
  return cible;
}

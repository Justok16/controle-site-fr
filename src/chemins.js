// Transforme une adresse relative (href, src) en chemin de fichier du site.
import path from 'node:path';

export function estExterne(adresse) {
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(adresse);
}

export function cheminLocal(adresse, fichierPage, racine) {
  if (!adresse || estExterne(adresse) || adresse.startsWith('#')) return null;
  let propre = adresse.split('#')[0].split('?')[0];
  if (!propre) return null;
  try {
    propre = decodeURIComponent(propre);
  } catch {
    /* adresse mal encodée : on la garde telle quelle */
  }
  const base = propre.startsWith('/') ? racine : path.dirname(path.join(racine, fichierPage));
  const cible = path.resolve(base, propre.replace(/^\/+/, ''));
  if (!cible.startsWith(path.resolve(racine))) return null; // sort du dossier contrôlé
  return cible;
}

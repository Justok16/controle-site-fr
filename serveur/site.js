// Relit un site entier à partir d'une seule adresse : ses pages, tous ses liens (vers lui-même et vers les autres sites), son hébergement, son SIRET.
// Le serveur est le facteur : il va chercher les pages et les envoie une à une. Les règles s'appliquent chez celui qui demande.
// Un visiteur poli : il s'annonce, respecte robots.txt, lit quatre pages à la fois au plus, en nombre et en temps limités. Le chemin suivi : parcours.js.
import { chercherEntreprise } from './annuaire.js';
import { controlerHebergement } from './hebergement.js';
import { parcourir } from './parcours.js';
import { adresseSure, echecHttps, enClair, interroger, lireRobots, telecharger } from './reseau.js';

const OUTILS = { adresseSure, telecharger, interroger, lireRobots, controlerHebergement, chercherEntreprise };

/** La première page. Une erreur ici devient un message à afficher. */
async function ouvrir(outils, demande, signal) {
  try {
    const url = await outils.adresseSure(demande);
    try {
      return await outils.telecharger(url, { signal });
    } catch (erreur) {
      // « www.mon-site.fr » tapé sans http : un vieux site n'a peut-être pas de https. On le lit, et le rapport le dira.
      if (/^https:/i.test(demande) || !echecHttps(erreur)) throw erreur;
      return await outils.telecharger(await outils.adresseSure(url.href.replace(/^https:/, 'http:')), { signal });
    }
  } catch (erreur) {
    throw enClair(erreur);
  }
}

/** Voir parcourir, dans parcours.js : mêmes évènements, mêmes réglages. */
export const relireSite = (demande, envoyer, { outils = OUTILS, ...reglages } = {}) => parcourir(demande, envoyer, { outils: { ...outils, ouvrir: (adresse, signal) => ouvrir(outils, adresse, signal) }, ...reglages });

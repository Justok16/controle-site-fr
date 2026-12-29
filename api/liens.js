// Version en ligne : vérifie les liens et les images d'UNE page publique. Voir serveur/liens.js
import { lirePageEtRobots } from '../serveur/reseau.js';
import { verifierLiens } from '../serveur/liens.js';
import { service } from '../serveur/service.js';

// La liste des adresses vient de la page elle-même, jamais de l'appelant : ce service ne peut pas servir à viser un autre site.
export default service(async (demande) => {
  const page = await lirePageEtRobots(demande);
  return verifierLiens(page.html, page.url);
});

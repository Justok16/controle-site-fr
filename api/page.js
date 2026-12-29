// Version en ligne : va chercher UNE page publique (et le robots.txt du site) pour la contrôler. Le contrôle lui-même se fait dans le navigateur.
import { lirePageEtRobots } from '../serveur/reseau.js';
import { service } from '../serveur/service.js';

export default service(lirePageEtRobots);

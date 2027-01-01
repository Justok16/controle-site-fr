// Pages es/boton-de-desistimiento.html et de/widerrufsbutton-pruefen.html : cherche le bouton dans une boutique, et fait vivre l'exemple.
/* global ControleSiteFr */
import { animerExemple } from './communs/exemple-retractation.js';
import { langue, selon } from './communs/langue.js';
import { installerVerificateur } from './communs/verifier-retractation.js';

installerVerificateur({
  bilan: (pages) => ControleSiteFr.bilanUnion(pages, langue()),
  mots: {
    chercher: document.getElementById('lancer').textContent,
    lecture: selon('Lecture…', 'Reading…', 'Leyendo…', 'Wird gelesen…'),
    cible: selon('#copier', '#copier', '#copiar', '#muster'),
    textes: selon('Copier les textes qui manquent', 'Copy the missing texts', 'Copiar los textos que faltan', 'Fehlende Texte kopieren'),
  },
});
animerExemple();

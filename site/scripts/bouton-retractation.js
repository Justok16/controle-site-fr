// Page bouton-retractation-obligatoire.html : cherche le lien, le formulaire et la phrase des conditions de vente, et fait vivre l'exemple de la page.
/* global ControleSiteFr */
import { el } from './communs/dom.js';
import { animerExemple } from './communs/exemple-retractation.js';
import { installerVerificateur } from './communs/verifier-retractation.js';

installerVerificateur({
  bilan: (pages) => ControleSiteFr.bilanRetractation(pages),
  mots: {
    chercher: 'Chercher le bouton', lecture: 'Lecture…', textes: 'Copier les textes qui manquent',
    complet: (adresse) => { const a = el('a', '', 'Relire tout le site'); a.href = `./?url=${encodeURIComponent(adresse)}`; return a; },
  },
});

animerExemple();

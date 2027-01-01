// Page bouton-retractation-obligatoire.html : cherche le lien, le formulaire et la phrase des conditions de vente, et fait vivre l'exemple de la page.
/* global ControleSiteFr */
import { accuse } from './communs/accuse.js';
import { el } from './communs/dom.js';
import { installerVerificateur } from './communs/verifier-retractation.js';

const $ = (id) => document.getElementById(id);

installerVerificateur({
  bilan: (pages) => ControleSiteFr.bilanRetractation(pages),
  mots: {
    chercher: 'Chercher le bouton', lecture: 'Lecture…', vide: 'Écrivez d’abord l’adresse de votre boutique, par exemple www.ma-boutique.fr', textes: 'Copier les textes qui manquent',
    complet: (adresse) => { const a = el('a', '', 'Relire tout le site'); a.href = `./?url=${encodeURIComponent(adresse)}`; return a; },
  },
});

// --- L'exemple : ce que voit le client. Rien ne quitte la page. ---
const champ = (id) => $(id).value.trim().replace(/\s+/g, ' ');
$('vers-renoncer').addEventListener('click', (ev) => {
  ev.preventDefault();
  $('renoncer').scrollIntoView({ block: 'center' });
  $('d-nom').focus({ preventScroll: true });
});
$('d-confirmer').addEventListener('click', () => {
  const maintenant = new Date();
  const jour = maintenant.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ').replace(/ /g, '\u00a0');
  const heure = `${maintenant.getHours()}\u00a0h\u00a0${String(maintenant.getMinutes()).padStart(2, '0')}`;
  const texte = accuse({ nom: champ('d-nom') || '…', commande: champ('d-commande') || '…', courriel: champ('d-courriel') || '…', jour, heure, retour: 'notre atelier', boutique: 'Durand Céramique' });
  $('d-accuse').replaceChildren(...texte.split('\n\n').map((p) => el('p', '', ...p.split('\n').flatMap((l, i) => (i ? [document.createElement('br'), l] : [l])))));
  $('d-accuse').classList.remove('recu');
  void $('d-accuse').offsetWidth; // relance l'arrivée du message à chaque confirmation
  $('d-accuse').classList.add('recu');
  $('d-accuse').scrollIntoView({ block: 'nearest' });
});

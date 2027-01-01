// L'exemple des pages sur le bouton de rétractation : le lien mène au formulaire, le formulaire écrit l'accusé de réception. Rien ne quitte la page.
import { ACCUSES } from './accuse.js';
import { el } from './dom.js';
import { langue, selon } from './langue.js';

const $ = (id) => document.getElementById(id);
const champ = (id) => $(id).value.trim().replace(/\s+/g, ' ') || '…';

/** Un cercle ne peut pas entourer deux lignes sans barrer les mots : le crayon fait alors un trait dans la marge. */
export function entourer(lien) {
  const mesurer = () => lien.parentElement.classList.toggle('deux-lignes', lien.getClientRects().length > 1);
  mesurer();
  addEventListener('resize', mesurer);
  document.fonts?.ready.then(mesurer);
  return mesurer;
}

/** La date et l'heure, comme on les écrit dans la langue de la page. */
function maintenant() {
  const d = new Date();
  const jour = d.toLocaleDateString(selon('fr-FR', 'en-GB', 'es-ES', 'de-DE'), { day: 'numeric', month: 'long', year: 'numeric' });
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return { jour: (langue() === 'fr' ? jour.replace(/^1 /, '1er ') : jour).replace(/ /g, '\u00a0'), heure: langue() === 'fr' ? `${d.getHours()}\u00a0h\u00a0${minutes}` : `${d.getHours()}:${minutes}` };
}

/** Attend dans la page : #demonstration (data-boutique, data-retour), #vers-renoncer, #d-nom, #d-commande, #d-courriel, #d-confirmer, #d-accuse. */
export function animerExemple() {
  const { boutique, retour } = $('demonstration').dataset;
  entourer($('vers-renoncer'));
  $('vers-renoncer').addEventListener('click', (ev) => {
    ev.preventDefault();
    $('d-nom').closest('section').scrollIntoView({ block: 'center' });
    $('d-nom').focus({ preventScroll: true });
  });
  $('d-confirmer').addEventListener('click', () => {
    const texte = ACCUSES[langue()]({ nom: champ('d-nom'), commande: champ('d-commande'), courriel: champ('d-courriel'), ...maintenant(), retour, boutique });
    const accuse = $('d-accuse');
    accuse.replaceChildren(...texte.split('\n\n').map((p) => el('p', '', ...p.split('\n').flatMap((l, i) => (i ? [document.createElement('br'), l] : [l])))));
    accuse.classList.remove('recu');
    void accuse.offsetWidth; // relance l'arrivée du message à chaque confirmation
    accuse.classList.add('recu');
    accuse.scrollIntoView({ block: 'nearest' });
  });
}

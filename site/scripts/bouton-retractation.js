// Page bouton-retractation-obligatoire.html : cherche le lien, le formulaire et la phrase des conditions de vente, et fait vivre l'exemple de la page.
/* global ControleSiteFr */
import { accuse } from './communs/accuse.js';
import { accord, bouton, copier, el } from './communs/dom.js';
import { INJOIGNABLE, ecranDeLecture, sansRapport, suivreSite } from './communs/lecture.js';
import { chargerMoteur } from './communs/moteur.js';
import { bilanEnTexte, listeDePoints } from './communs/points.js';
import { creerReleve } from './communs/relire-site.js';

const $ = (id) => document.getElementById(id);
const zone = $('resultat');
const annonce = $('annonce');
let lecture = null;

function montrer(noeud, cible) {
  zone.replaceChildren(noeud);
  zone.hidden = false;
  zone.scrollIntoView({ block: 'start' });
  cible.focus({ preventScroll: true });
}
const feuille = (...contenu) => el('div', 'cadre', el('div', 'feuille rapport-liens', ...contenu));
function erreur(message, conseil) {
  const p = el('p', 'erreur', message);
  p.setAttribute('role', 'alert');
  montrer(feuille(p, conseil && el('p', '', conseil)), zone);
}
function occuper(oui) {
  $('lancer').disabled = oui;
  $('lancer').textContent = oui ? 'Lecture…' : 'Chercher le bouton';
}

async function chercher(adresse) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de votre boutique, par exemple www.ma-boutique.fr');
  lecture?.abort();
  const arret = new AbortController();
  lecture = arret;
  let releve = null;
  const ecran = ecranDeLecture(adresse, () => arret.abort());
  montrer(ecran.noeud, ecran.titre);
  annonce.textContent = 'Lecture de la boutique en cours.';
  occuper(true);
  try {
    await chargerMoteur();
    releve = creerReleve(ControleSiteFr);
    await suivreSite(adresse, { releve, ecran, signal: arret.signal, garder: () => false, mode: 'vente' });
  } catch (e) {
    if (lecture !== arret) return undefined;
    const message = sansRapport(e, releve?.pages.length || 0);
    if (message) return erreur(message, e.name === 'AbortError' ? '' : /40[13]|429/.test(message) ? 'Beaucoup de boutiques refusent les robots qu’elles ne connaissent pas. Vérifiez alors vous-même les quatre étapes de la page.' : '');
  } finally {
    if (lecture === arret) { lecture = null; occuper(false); }
  }
  const { pages, sources, titre, fin } = releve.rapport();
  if (!pages.length) return erreur(INJOIGNABLE);
  const { verdict, points, trouve } = ControleSiteFr.bilanRetractation(pages.map((p) => ({ url: p.url, html: sources[p.url] || '' })));
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
  history.replaceState(null, '', partage);
  const h2 = el('h2', '', verdict);
  h2.tabIndex = -1;
  const site = el('a', '', titre);
  site.href = pages[0].url; site.target = '_blank'; site.rel = 'noopener';
  const complet = el('a', '', 'Relire tout le site');
  complet.href = `./?url=${encodeURIComponent(adresse)}`;
  const textes = el('a', 'bouton plein', 'Copier les textes qui manquent');
  textes.href = '#copier';
  montrer(feuille(
    el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', site, `, ${accord(pages.length, 'page lue', 'pages lues')}${fin ? '' : ', lecture arrêtée avant la fin'}.`))),
    listeDePoints(points), trouve === false && el('p', 'boutons', textes),
    el('div', 'outils-rapport', el('div', 'actions',
      bouton('Copier le bilan', (b) => copier(b, bilanEnTexte(`${verdict} : ${titre}`, points))),
      bouton('Imprimer ou PDF', () => window.print()),
      bouton('Copier le lien', (b) => copier(b, partage, 'Lien copié')),
      complet)),
  ), h2);
  annonce.textContent = `Terminé. ${verdict}.`;
  return undefined;
}

$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); chercher($('url').value.trim()); });
const partagee = new URLSearchParams(location.search).get('url');
if (partagee) { $('url').value = partagee.slice(0, 2000); chercher($('url').value.trim()); }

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

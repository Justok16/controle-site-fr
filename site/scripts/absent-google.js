// Page mon-site-n-apparait-pas-sur-google.html : relit le site, dit ce qui le ferme à Google, puis mène à la recherche « site: » qui répond à la vraie question.
/* global ControleSiteFr */
import { accord, bouton, copier, el } from './communs/dom.js';
import { bilanGoogle, refusGoogle, verdictGoogle } from './communs/bilan-google.js';
import { INJOIGNABLE, ecranDeLecture, sansRapport, suivreSite } from './communs/lecture.js';
import { chargerMoteur } from './communs/moteur.js';
import { aCorriger, bilanEnTexte, listeDePoints } from './communs/points.js';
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
  $('lancer').textContent = oui ? 'Lecture…' : 'Trouver la cause';
}

/** La suite dépend de ce que Google répond : on ouvre la recherche, et chaque réponse mène à la bonne partie de la page. */
function suite(domaine, faute) {
  const bloc = $('et-maintenant').content.cloneNode(true);
  const lien = bloc.querySelector('[data-recherche]');
  lien.href = `https://www.google.com/search?q=${encodeURIComponent(`site:${domaine}`)}`;
  lien.querySelector('span').textContent = `site:${domaine}`;
  bloc.querySelector(`[data-si="${faute ? 'rien' : 'faute'}"]`).remove();
  return bloc;
}

async function chercher(adresse) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de votre site, par exemple www.mon-site.fr');
  lecture?.abort();
  const arret = new AbortController();
  lecture = arret;
  let releve = null;
  const ecran = ecranDeLecture(adresse, () => arret.abort());
  montrer(ecran.noeud, ecran.titre);
  annonce.textContent = 'Lecture du site en cours.';
  occuper(true);
  try {
    await chargerMoteur();
    releve = creerReleve(ControleSiteFr);
    await suivreSite(adresse, { releve, ecran, signal: arret.signal, garder: () => false, mode: 'google' });
  } catch (e) {
    if (lecture !== arret) return undefined;
    const message = sansRapport(e, releve?.pages.length || 0);
    if (message) return erreur(...(e.name === 'AbortError' ? [message] : refusGoogle(message)));
  } finally {
    if (lecture === arret) { lecture = null; occuper(false); }
  }
  const { pages, problemes, sources, titre, fin } = releve.rapport();
  if (!pages.length) return erreur(INJOIGNABLE);
  // Sans la fin de la lecture, ni robots.txt ni plan du site : on ne conclut pas à moitié.
  if (!fin) return erreur('La lecture s’est arrêtée avant la fin : il manque le fichier robots.txt. Relancez-la pour avoir le bilan.');
  const html = sources[pages[0].url] || '';
  const points = bilanGoogle({ pages, html, texte: ControleSiteFr.texteDe(html), fin, fermee: problemes.some((p) => p.regle === 'en-ligne/accueil-noindex') });
  const verdict = verdictGoogle(points);
  const domaine = new URL(pages[0].url).hostname.replace(/^www\./, '');
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
  history.replaceState(null, '', partage);
  const h2 = el('h2', '', verdict);
  h2.tabIndex = -1;
  const site = el('a', '', titre);
  site.href = pages[0].url; site.target = '_blank'; site.rel = 'noopener';
  const complet = el('a', '', 'Relire tout le site');
  complet.href = `./?url=${encodeURIComponent(adresse)}`;
  montrer(feuille(
    el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', site, `, ${accord(pages.length, 'page lue', 'pages lues')}.`))),
    listeDePoints(points), suite(domaine, aCorriger(points) > 0),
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

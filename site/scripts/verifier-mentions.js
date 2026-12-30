// Page verifier-mentions-legales.html : trouve la page de mentions à partir de l'adresse du site, la relit, puis demande l'entreprise à l'annuaire de l'État.
/* global ControleSiteFr */
import { SERVICE } from '../../src/adresse.js';
import { accord, bouton, copier, el } from './communs/dom.js';
import { aCorriger, bilanEnTexte, bilanMentions, TROP_COURT } from './communs/bilan-mentions.js';
import { numerosDe } from './communs/numeros.js';

const $ = (id) => document.getElementById(id);
const zone = $('resultat');
let ticket = 0;

const lien = (adresse, texte) => { const a = el('a', '', texte); a.href = adresse; return a; };
const dehors = (adresse) => { const a = lien(adresse, adresse.replace(/^https?:\/\//, '').replace(/\/$/, '')); a.target = '_blank'; a.rel = 'noopener'; return a; };

async function demander(chemin) {
  const reponse = await fetch(`${SERVICE}api/${chemin}`);
  const donnees = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(donnees.erreur || 'Impossible de lire ce site pour le moment. Réessayez dans un instant.');
  return donnees;
}
const lire = (url) => demander(`page?url=${encodeURIComponent(url)}`);

function occuper(oui) {
  $('lancer').disabled = oui;
  $('lancer').textContent = oui ? 'Lecture…' : 'Vérifier les mentions';
}
function montrer(...contenu) {
  zone.replaceChildren(...contenu);
  zone.hidden = false;
}
function erreur(message) {
  const p = el('p', 'erreur', message);
  p.setAttribute('role', 'alert');
  montrer(p);
  zone.scrollIntoView({ block: 'center' });
}

const ETAT = { bon: 'En ordre', info: 'À savoir', avertissement: 'À corriger', alerte: 'À corriger' };
const ligne = (p) => el('li', 'casse', el('span', `etat ${p.etat}`, ETAT[p.etat]), el('div', '', el('h3', 'point', p.nom), el('p', 'point-texte', p.texte, p.page && ' ', p.page && lien(p.page.replace(/\.html$/, ''), 'Copier l’adresse de l’hébergeur'), p.page && '.')));

function presenter({ titre, phrase, points = [], url, demande }) {
  const enOrdre = points.length > 0 && !aCorriger(points);
  const h2 = el('h2', '', titre);
  h2.tabIndex = -1;
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(demande)}`;
  history.replaceState(null, '', partage);
  const aRelire = points.length > 0 && $('a-relire').content.cloneNode(true);
  const generer = lien('generateur-mentions-legales', 'Générer une page à jour');
  generer.className = enOrdre ? '' : 'bouton plein';
  montrer(
    el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', ...phrase))),
    ...(points.length ? [el('ul', 'casses points', ...points.map(ligne)), aRelire] : []),
    el('div', 'outils-rapport', el('div', 'actions', generer,
      points.length > 0 && bouton('Copier le bilan', (b) => copier(b, bilanEnTexte(url, points))),
      points.length > 0 && bouton('Imprimer ou PDF', () => window.print()),
      bouton('Copier le lien', (b) => copier(b, partage, 'Lien copié')),
      lien(`./?url=${encodeURIComponent(demande)}`, 'Relire tout le site'))),
  );
  $('annonce').textContent = `Terminé. ${titre}.`;
  zone.scrollIntoView({ block: 'start' });
  h2.focus({ preventScroll: true });
}

async function verifier(demande) {
  if (!demande) return erreur('Écrivez d’abord l’adresse de votre site, par exemple www.mon-site.fr');
  const mien = ++ticket;
  const professionnel = !$('personnel').checked;
  const etape = el('p', 'etape', 'J’ouvre la page.');
  montrer(el('h2', '', 'Lecture en cours'), etape);
  zone.scrollIntoView({ block: 'start' });
  $('annonce').textContent = 'Lecture en cours.';
  occuper(true);
  try {
    const accueil = await lire(demande);
    const adresse = ControleSiteFr.lienMentions(accueil.html, accueil.url);
    // Une adresse de page de mentions donnée directement : c'est elle qu'il faut lire, pas le lien de son menu.
    const memePage = ControleSiteFr.estPageDeMentions(new URL(accueil.url).pathname) || (adresse ? adresse.split('#')[0] === accueil.url.split('#')[0] : ControleSiteFr.parleDeMentions(accueil.html, accueil.url));
    if (!adresse && !memePage) {
      if (mien === ticket) presenter({ demande, titre: 'Aucune page de mentions trouvée', phrase: ['Le code de ', dehors(accueil.url), ' ne contient aucun lien « Mentions légales ». Si vous en voyez un à l’écran, un script l’ajoute sans doute après coup : collez alors l’adresse de la page de mentions elle-même. Sinon, créez la page et mettez son lien en bas de toutes les autres.'] });
      return undefined;
    }
    etape.textContent = 'Page de mentions trouvée, je la lis.';
    const legale = memePage ? accueil : await lire(adresse).catch((e) => { throw new Error(`La page de mentions existe, mais elle n’a pas pu être lue. ${e.message}`); });
    if (!memePage && !ControleSiteFr.parleDeMentions(legale.html, legale.url)) {
      if (mien === ticket) presenter({ demande, titre: 'Le lien mène à une autre page', phrase: ['Le lien « Mentions légales » du site ouvre ', dehors(legale.url), ', qui ne ressemble pas à une page de mentions. Si elles sont ailleurs, collez leur adresse exacte.'] });
      return undefined;
    }
    const texte = ControleSiteFr.texteDe(legale.html);
    if (texte.length < TROP_COURT) {
      if (mien === ticket) presenter({ demande, titre: 'Page trouvée, mais illisible pour l’outil', phrase: ['Le code de ', dehors(legale.url), ' ne contient presque pas de texte. Un script l’écrit sans doute après l’ouverture de la page. L’outil ne peut donc rien conclure : comparez-la vous-même avec la liste plus bas.'] });
      return undefined;
    }
    const problemes = ControleSiteFr.controlerMentions(accueil.html, legale.html, { professionnel });
    const numeros = professionnel ? numerosDe(`${texte} ${memePage ? '' : ControleSiteFr.texteDe(accueil.html)}`).slice(0, 3) : [];
    if (numeros.length) etape.textContent = 'Je cherche l’entreprise dans l’annuaire de l’État.';
    const entreprises = await Promise.all(numeros.map((n) => demander(`entreprise?numero=${n}`).catch(() => null)));
    if (mien !== ticket) return undefined;
    const points = bilanMentions({ problemes, texte, professionnel, entreprises });
    const n = aCorriger(points);
    presenter({ demande, url: legale.url, points, titre: n ? accord(n, 'point à corriger', 'points à corriger') : 'Rien à corriger parmi les points vérifiés', phrase: ['Page relue : ', dehors(legale.url), '.'] });
  } catch (e) {
    if (mien === ticket) erreur(e.message || 'Impossible de lire ce site pour le moment. Réessayez dans un instant.');
  } finally {
    if (mien === ticket) occuper(false);
  }
  return undefined;
}

$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); verifier($('url').value.trim()); });
const partagee = new URLSearchParams(location.search).get('url');
if (partagee) { $('url').value = partagee.slice(0, 2000); verifier($('url').value.trim()); }

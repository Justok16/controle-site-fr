// Page verifier-liens-casses.html : parcourt le site, montre les liens cassés au fur et à mesure, puis le bilan.
import { SERVICE } from '../../src/adresse.js';
import { accord, bouton, copier, el, lireAuFilDeLEau, telecharger } from './communs/dom.js';
import { enCsv, enTexte, erreurDe } from './communs/liens-texte.js';
import { nomDePage } from './communs/relire-site.js';

const $ = (id) => document.getElementById(id);
const zone = $('resultat');
const annonce = $('annonce');
const PAR_LOT = 3;
let lecture = null;

const QUOI = { 'images/fichier-absent': 'image', 'liens/fichier-introuvable': 'fichier', 'referencement/plan-page-introuvable': 'plan du site' };

function versLaPage(adresse, texte = nomDePage(adresse)) {
  const a = el('a', '', texte);
  a.href = adresse;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

function citation(c) {
  const li = el('li', '', versLaPage(c.page));
  if (c.texte) li.append(', dans le lien « ', el('q', '', c.texte), ' »');
  else if (c.ligne) li.append(`, ligne\u00a0${c.ligne}`);
  return li;
}

/** Un lien cassé : l'erreur, l'adresse, puis les pages où le corriger. */
function ligne(c) {
  const premieres = c.citations.slice(0, PAR_LOT);
  const reste = c.citations.slice(PAR_LOT);
  const ou = el('ul', 'citations', ...premieres.map(citation));
  const corps = el('div', '', el('p', 'adresse-cassee', versLaPage(c.adresse, c.adresse), QUOI[c.regle] && el('span', 'discret', ` (${QUOI[c.regle]})`)), ou);
  if (reste.length) {
    const suite = el('details', '', el('summary', '', `${reste.length > 1 ? 'Et' : 'Et sur'} ${accord(reste.length, 'autre page', 'autres pages')}`));
    suite.addEventListener('toggle', () => suite.append(el('ul', 'citations', ...reste.map(citation))), { once: true });
    corps.append(suite);
  }
  return el('li', 'casse', el('span', 'etat alerte', erreurDe(c)), corps);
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
function occuper(oui) {
  $('lancer').disabled = oui;
  $('lancer').textContent = oui ? 'Lecture…' : 'Chercher les liens cassés';
}

function bilan({ casses, fin, depart, pages, partage }) {
  const titre = el('h2', '', casses.length ? accord(casses.length, 'lien cassé', 'liens cassés') : fin ? 'Aucun lien cassé trouvé' : 'Aucun lien cassé pour l’instant');
  titre.tabIndex = -1;
  const url = fin?.url || depart?.url || '';
  const phrases = [];
  if (depart?.renvoi) phrases.push(`L’adresse demandée renvoie vers ${new URL(depart.url).hostname}.`);
  if (fin) phrases.push(`${accord(fin.pages, 'page lue', 'pages lues')}${!fin.complet && fin.connues > fin.pages ? ` sur ${fin.connues} trouvées` : ''}, ${accord(fin.liens.verifies, 'lien vérifié', 'liens vérifiés')}${fin.liens.trouves > fin.liens.verifies ? ` sur ${fin.liens.trouves}` : ''}, dont ${fin.liens.externes} vers d’autres sites.`);
  else phrases.push(`Lecture arrêtée après ${accord(pages, 'page', 'pages')}.`);
  if (fin?.bloque) phrases.push('Le fichier robots.txt interdit la lecture automatique : l’outil s’est arrêté à la première page.');
  const tete = el('div', 'rapport-tete', el('div', '', titre, el('p', 'discret', url && versLaPage(url, url.replace(/^https?:\/\//, '').replace(/\/$/, '')), url && '. ', phrases.join(' '))));
  const complet = el('a', '', 'Relire tout le reste : textes, images, mentions légales');
  complet.href = `./?url=${encodeURIComponent($('url').value.trim())}`;
  const actions = el('div', 'actions',
    casses.length > 0 && bouton('Copier la liste', (b) => copier(b, enTexte(casses))),
    casses.length > 0 && bouton('Télécharger pour Excel', () => telecharger('liens-casses.csv', enCsv(casses), 'text/csv;charset=utf-8')),
    casses.length > 0 && bouton('Imprimer ou PDF', () => window.print()),
    bouton('Copier le lien', (b) => copier(b, partage, 'Lien copié')), complet);
  casses.sort((a, b) => b.fois - a.fois);
  const groupes = [['Dans votre site', casses.filter((c) => !c.externe)], ['Vers d’autres sites', casses.filter((c) => c.externe)]].filter(([, l]) => l.length);
  montrer(tete, el('div', 'outils-rapport', actions), ...groupes.flatMap(([nom, l]) => [el('h3', 'groupe', nom), el('ul', 'casses', ...l.map(ligne))]));
  annonce.textContent = `Terminé. ${titre.textContent}.`;
  zone.scrollIntoView({ block: 'start' });
  titre.focus({ preventScroll: true });
}

async function chercher(adresse) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de votre site, par exemple www.mon-site.fr');
  lecture?.abort();
  const arret = new AbortController();
  lecture = arret;
  const casses = [];
  let pages = 0, depart = null, fin = null;

  const titre = el('h2', '', 'Lecture en cours');
  titre.tabIndex = -1;
  const etape = el('p', 'etape', 'J’ouvre la page d’accueil.');
  const barre = el('progress', 'avance');
  barre.max = 100;
  barre.setAttribute('aria-label', 'Avancement');
  const liste = el('ul', 'casses');
  montrer(el('div', 'lecture-tete', el('div', '', titre, etape), bouton('Arrêter ici', () => arret.abort(), 'bouton')), barre, liste);
  zone.scrollIntoView({ block: 'start' });
  titre.focus({ preventScroll: true });
  annonce.textContent = 'Lecture du site en cours.';
  occuper(true);

  try {
    await lireAuFilDeLEau(`${SERVICE}api/site?mode=liens&url=${encodeURIComponent(adresse)}`, (e) => {
      if (e.type === 'depart') depart = e;
      else if (e.type === 'page') { pages++; etape.textContent = `Page ${pages} : ${nomDePage(e.url)}`; barre.value = Math.min(40, (40 * pages) / Math.min(depart?.limite || 60, e.connues)); }
      else if (e.type === 'liens') { etape.textContent = `${accord(e.verifies, 'lien vérifié', 'liens vérifiés')} sur ${e.total}.`; barre.value = 40 + (60 * e.verifies) / e.total; }
      else if (e.type === 'constat' && e.code !== undefined) { casses.push(e); liste.append(ligne(e)); }
      else if (e.type === 'fin') fin = e;
      else if (e.type === 'erreur') throw Object.assign(new Error(e.message), { clair: true });
    }, arret.signal);
  } catch (e) {
    if (lecture !== arret) return undefined;
    if (!pages) return erreur(e.name === 'AbortError' ? 'Lecture arrêtée avant la première page.' : e.clair ? e.message : 'Impossible de lire ce site pour le moment. Réessayez dans un instant.');
  } finally {
    if (lecture === arret) { lecture = null; occuper(false); }
  }
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
  history.replaceState(null, '', partage);
  return bilan({ casses, fin, depart, pages, partage });
}

$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); chercher($('url').value.trim()); });
const partagee = new URLSearchParams(location.search).get('url');
if (partagee) { $('url').value = partagee.slice(0, 2000); chercher($('url').value.trim()); }

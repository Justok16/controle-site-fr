// Page tester-accessibilite-site.html : relit le site, ne garde que l'accessibilité, puis dit ce qu'aucun robot ne voit.
/* global ControleSiteFr */
import { RGAA } from '../accessibilite.js';
import { accord, el } from './communs/dom.js';
import { INJOIGNABLE, ecranDeLecture, sansRapport, suivreSite } from './communs/lecture.js';
import { chargerMoteur } from './communs/moteur.js';
import { fabriquerRapport } from './communs/rapport.js';
import { creerReleve } from './communs/relire-site.js';

const $ = (id) => document.getElementById(id);
const zone = $('resultat');
const annonce = $('annonce');
const garder = (p) => p.regle in RGAA;
let lecture = null;

function montrer(noeud, cible, replier = true) {
  document.body.classList.toggle('en-rapport', replier);
  zone.replaceChildren(noeud);
  zone.hidden = false;
  zone.scrollIntoView({ block: 'start' });
  cible.focus({ preventScroll: true });
}
function erreur(message) {
  const p = el('p', 'erreur', message);
  p.setAttribute('role', 'alert');
  montrer(el('div', 'cadre', p), zone, false);
}
function occuper(oui) {
  $('lancer').disabled = oui;
  $('lancer').textContent = oui ? 'Lecture…' : 'Tester le site';
}
function recommencer() {
  $('url').value = '';
  scrollTo({ top: 0 });
  $('url').focus({ preventScroll: true });
}

function dire({ alerte, avertissement, info }) {
  if (alerte) return `${accord(alerte, 'obstacle', 'obstacles')} à lever`;
  if (avertissement) return `Aucun obstacle, ${accord(avertissement, 'point', 'points')} à vérifier`;
  return info ? `Aucun obstacle, ${accord(info, 'conseil')}` : 'Aucun défaut parmi les points testés';
}

async function tester(adresse) {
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
    await suivreSite(adresse, { releve, ecran, signal: arret.signal, garder, pagesSeules: true });
  } catch (e) {
    if (lecture !== arret) return undefined;
    const message = sansRapport(e, releve?.pages.length || 0);
    if (message) return erreur(message);
  } finally {
    if (lecture === arret) { lecture = null; occuper(false); }
  }
  const { pages, problemes: tous, sources, titre } = releve.rapport();
  if (!pages.length) return erreur(INJOIGNABLE);
  const problemes = tous.filter(garder);
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
  history.replaceState(null, '', partage);
  const complet = el('a', '', 'Relire tout le reste');
  complet.href = `./?url=${encodeURIComponent(adresse)}`;
  const { noeud, titre: h2 } = fabriquerRapport({
    problemes, total, pages, titre, partage, recommencer, dire, enLigne: true, apres: [complet],
    note: `${accord(pages.length, 'page relue', 'pages relues')}. Un robot ne voit qu’une partie des obstacles : la suite se vérifie à la main, plus bas.`,
    source: (f) => sources[f] || '',
    critere: (regle) => `, et RGAA, critère ${RGAA[regle]}`,
    complement: $('a-la-main').content.cloneNode(true),
  });
  montrer(noeud, h2);
  annonce.textContent = `Test terminé. ${h2.textContent}.`;
  return undefined;
}

$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); tester($('url').value.trim()); });
const partagee = new URLSearchParams(location.search).get('url');
if (partagee) { $('url').value = partagee.slice(0, 2000); tester($('url').value.trim()); }

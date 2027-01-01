// L'écran « Outils > Contrôle du site » de WordPress : choisir quoi relire, lire, montrer le rapport, corriger la typographie.
// Tout se passe dans le navigateur de la personne connectée. Les règles et le rapport sont ceux de controle-site.dig16.fr.
/* global wp */
import { SITE } from '../../src/adresse.js';
import { parcourir } from '../../serveur/parcours.js';
import * as moteur from '../../site/scripts/entree.js';
import { accord, el } from '../../site/scripts/communs/dom.js';
import { enToutesLettres } from '../../site/scripts/communs/dates.js';
import { ecranDeLecture } from '../../site/scripts/communs/lecture.js';
import { fabriquerRapport } from '../../site/scripts/communs/rapport.js';
import { creerReleve, nomDePage, phraseIllisibles } from '../../site/scripts/communs/relire-site.js';
import { soigner } from './soin.js';
import { facteur } from './facteur.js';

globalThis.ControleSiteFr = moteur; // le rapport le lit ici, comme sur notre site

const FEUILLETS_MAX = 60;
const LIENS_MAX = 1500;
const DUREE_MAX = 30 * 60_000;
const donnees = window.controleSiteFr;
const hote = document.getElementById('controle-site-fr');

// Dans sa propre bulle : les styles de l'administration ne déforment pas le rapport, et les nôtres ne sortent pas.
const bulle = hote.attachShadow({ mode: 'open' });
const style = el('link');
style.rel = 'stylesheet';
style.href = donnees.style;
const page = el('div', 'extension');
page.hidden = true;
style.addEventListener('load', () => { page.hidden = false; });
style.addEventListener('error', () => { page.hidden = false; });
const annonce = el('p', 'hors-vue');
annonce.setAttribute('role', 'status');
bulle.append(style, page, annonce);

const parAdresse = new Map(donnees.contenus.map((c) => [c.url, c]));
const sansBarre = (a) => a.replace(/\/+$/, '');
const parAdresseNue = new Map(donnees.contenus.map((c) => [sansBarre(c.url), c]));
const contenuDe = (adresse) => parAdresse.get(adresse) || parAdresseNue.get(sansBarre(adresse));
const nommer = (adresse) => {
  if (sansBarre(adresse) === sansBarre(donnees.accueil)) return 'Accueil';
  const c = contenuDe(adresse);
  if (!c?.titre) return nomDePage(adresse);
  return c.etat ? `${c.titre} (${c.etat})` : c.titre;
};
const lienModifier = (adresse) => {
  const c = contenuDe(adresse);
  if (!c?.modifier) return '';
  const a = el('a', 'modifier', 'Modifier');
  a.href = c.modifier;
  a.target = '_blank'; // le rapport reste ouvert
  a.setAttribute('aria-label', `Modifier ${nommer(adresse)}`);
  return a;
};
const PLURIELS = { alerte: ['alerte', 'alertes'], avertissement: ['point à vérifier', 'points à vérifier'], info: ['conseil', 'conseils'] };
/** La dernière relecture de tout le site, gardée dans ce navigateur seulement. */
const memoire = {
  lire: () => { try { return JSON.parse(localStorage.getItem('controle-site-fr')); } catch { return null; } },
  ecrire: (total) => { try { localStorage.setItem('controle-site-fr', JSON.stringify({ ...total, le: Date.now() })); } catch { /* navigation privée */ } },
};
const pause = () => new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)));

function montrer(noeud, cible) {
  page.replaceChildren(noeud);
  cible?.focus({ preventScroll: true });
  hote.scrollIntoView({ block: 'start' });
}

// --- Quoi relire ---
function caseACocher(nom, texte, cochee, aide) {
  const c = el('input');
  c.type = 'checkbox';
  c.checked = cochee;
  c.name = nom;
  return { c, noeud: el('label', 'coche', c, el('span', '', ...[texte].flat(), aide && el('small', '', aide))) };
}

/** Ce que le rapport montrera : deux fautes courantes, écrites puis corrigées. */
function exemple() {
  const ligne = (ou, ...quoi) => el('li', '', el('div', 'ou', ou), el('div', 'quoi', ...quoi));
  const trait = (sorte, nom, ...contenu) => el('p', `epreuve-ligne ${sorte}`, el('span', 'epreuve-nom', nom), el('code', '', ...contenu));
  const mot = (texte) => el('mark', '', texte);
  const espace = () => el('mark', '', el('span', 'insecable', '\u00a0'));
  const liste = el('ul', 'occurrences depart-exemple',
    ligne('Tarifs', trait('faute', 'Écrit', 'Un devis', mot(' ? '), 'Appelez-nous', mot(' !')), trait('mieux', 'À écrire', 'Un devis', espace(), '? Appelez-nous', espace(), '!')),
    ligne('Contact', trait('faute', 'Écrit', 'href="', mot('/contcat'), '"'), trait('mieux', 'Constat', 'Lien cassé (erreur 404)')));
  liste.setAttribute('aria-hidden', 'true'); // une illustration : le texte au-dessus dit la même chose
  return liste;
}

function depart(message) {
  const offerts = donnees.contenus.filter((c) => !c.seul);
  const publies = (type) => offerts.filter((c) => c.type === type && !c.brouillon).length;
  const types = donnees.types.filter((t) => publies(t.type)).map((t) => {
    const n = publies(t.type);
    const reste = t.total > n ? `Les ${n} plus récents, sur ${t.total}.` : '';
    return { type: t.type, ...caseACocher(t.type, [el('b', '', String(n)), ` ${(n > 1 ? t.nom : t.un).toLowerCase()}`], ['page', 'post'].includes(t.type) || n <= 50, reste) };
  });
  const brouillons = offerts.filter((c) => c.brouillon);
  const lesBrouillons = brouillons.length ? caseACocher('brouillons', [el('b', '', String(brouillons.length)), brouillons.length > 1 ? ' brouillons' : ' brouillon'], false, 'Relus avec votre connexion, avant leur publication.') : null;
  const ailleurs = caseACocher('ailleurs', 'Vérifier aussi les liens vers d’autres sites', true, 'WordPress demande à chaque adresse citée par vos pages si elle répond encore.');
  const cache = caseACocher('cache', 'Mon site n’est pas encore ouvert au public', false, 'Ses pages sont alors lues avec votre connexion, au lieu d’être lues comme un visiteur.');
  const lancer = el('button', 'bouton plein', 'Relire le site');
  lancer.type = 'submit';
  const erreur = el('p', 'erreur', message || '');
  erreur.setAttribute('role', 'alert');
  erreur.hidden = !message;
  const groupe = (titre, ...choix) => { const f = el('fieldset', '', el('legend', '', titre), ...choix.filter(Boolean).map((x) => x.noeud)); return f; };
  const formulaire = el('form', 'depart-choix', erreur, groupe('À relire', ...types, lesBrouillons), groupe('Comment', ailleurs, cache), el('p', 'depart-lancer', lancer));
  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const voulus = new Set(types.filter((t) => t.c.checked).map((t) => t.type));
    const choisis = offerts.filter((c) => (c.brouillon ? lesBrouillons?.c.checked : voulus.has(c.type)));
    relire({ choisis, ailleurs: ailleurs.c.checked, cache: cache.c.checked });
  });
  const titre = el('h2', '', 'Relisez votre site avant vos visiteurs');
  titre.tabIndex = -1;
  const avant = memoire.lire();
  const derniere = avant && el('p', 'depart-avant main', `${enToutesLettres(new Date(avant.le)).replace(/ \d{4}$/, '')}\u00a0: ${Object.entries(PLURIELS).filter(([n]) => avant[n]).map(([n, mots]) => accord(avant[n], ...mots)).join(', ') || 'rien à corriger'}.`);
  const enLigne = el('a', '', new URL(SITE).host);
  enLigne.href = SITE;
  enLigne.target = '_blank';
  const noeud = el('div', 'cadre', el('div', 'feuille depart', el('div', 'depart-mots', el('p', 'depart-site', donnees.nom || new URL(donnees.accueil).host), titre,
    el('p', 'chapo', 'Liens cassés, mentions légales, images sans description, formulaires, référencement, typographie\u00a0: chaque faute est montrée à sa place, avec la correction.'),
    el('p', 'discret', 'Votre navigateur lit les pages et les corrige ici. Rien n’est enregistré, aucun texte ne part vers un autre service.'), derniere || exemple()), formulaire),
  el('p', 'pied-extension', 'Le même outil existe pour un site qui n’est pas dans WordPress\u00a0: ', enLigne, '. Gratuit et libre.'));
  return { noeud, titre };
}
const revenir = (message) => { const { noeud, titre } = depart(message); montrer(noeud, titre); };

// --- La lecture ---
let enCours = null;
let voir = null; // rend la page telle qu'elle s'affiche, lue comme pendant la dernière lecture

/** Un autre site répond-il encore ? WordPress pose la question, le navigateur n'en a pas le droit. */
const demanderA = async (adresse, signal) => {
  try {
    return await wp.apiFetch({ path: '/controle-site-fr/v1/lien', method: 'POST', data: { adresse }, signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    return { code: 0 }; // adresse refusée ou réponse perdue : on ne conclut pas
  }
};

const POURQUOI = {
  ailleurs: () => `Votre administration est sur ${location.origin} et votre site sur ${new URL(donnees.accueil).origin} : le navigateur refuse de lire l’un depuis l’autre. Dans Réglages > Général, les deux adresses doivent être les mêmes.`,
  refus: (code) => `La page d’accueil répond par une erreur ${code}. Si votre site n’est pas encore ouvert au public, cochez la case ci-dessous et recommencez.`,
  autre: () => 'La page d’accueil ne répond pas. Ouvrez-la dans un autre onglet, puis recommencez.',
};

async function relire({ choisis, ailleurs, cache, seule }) {
  if (new URL(donnees.accueil).origin !== location.origin) { revenir(POURQUOI.ailleurs()); return; }
  enCours?.abort();
  const arret = new AbortController();
  enCours = arret;
  const premiere = seule ? seule.url : donnees.accueil;
  const releve = creerReleve(moteur);
  const ecran = ecranDeLecture(donnees.nom || 'le site', () => arret.abort());
  montrer(ecran.noeud, ecran.titre);
  annonce.textContent = 'Lecture du site en cours.';
  const outils = facteur({ base: donnees.accueil, avecConnexion: (a) => cache || Boolean(contenuDe(String(a))?.brouillon), demanderA });
  voir = async (c) => (await outils.telecharger(c.url)).texte;
  const debut = Date.now();
  const compte = { liens: 0 };
  const recevoir = async (e) => {
    const lue = releve.recevoir(e);
    if (lue) {
      lue.nom = nommer(lue.url);
      ecran.planche.attendre(Math.min(FEUILLETS_MAX, e.connues));
      if (releve.pages.length <= FEUILLETS_MAX) ecran.planche.poser(lue, lue.problemes);
      ecran.dire(`Page ${releve.pages.length} sur ${e.connues}\u00a0: ${lue.nom}`);
      await pause();
    }
    if (e.type === 'liens') { compte.liens = e.verifies; if (e.total) ecran.dire(`${accord(e.verifies, 'lien vérifié', 'liens vérifiés')} sur ${e.total}.`); }
    if (e.type === 'fin') compte.liens = e.liens.verifies;
  };
  try {
    await parcourir(premiere, recevoir, {
      outils,
      signal: arret.signal,
      choisies: seule ? [] : choisis.map((c) => c.url),
      plans: donnees.plan ? [donnees.plan] : null,
      autresSites: ailleurs,
      parallele: 4,
      pages: donnees.contenus.length + 1,
      liens: LIENS_MAX,
      octets: Infinity,
      budget: DUREE_MAX,
    });
  } catch (e) {
    if (enCours !== arret) return; // une autre lecture a pris la place
    if (!releve.pages.length) { revenir(e.name === 'AbortError' ? '' : e.code ? POURQUOI.refus(e.code) : POURQUOI.autre()); return; }
  }
  if (enCours !== arret) return;
  enCours = null;
  afficher(releve, { secondes: Math.max(1, Math.round((Date.now() - debut) / 1000)), liens: compte.liens, arrete: arret.signal.aborted, ferme: outils.estFerme() && !seule?.brouillon, seule });
}

const relireUneSeule = (seule) => relire({ seule, choisis: [], ailleurs: true });

// --- Le rapport ---
const gravite = (problemes) => problemes.reduce((n, p) => n + { alerte: 1e4, avertissement: 100, info: 1 }[p.niveau], 0);

function afficher(releve, { secondes, liens, arrete, ferme, seule }) {
  const { sources, pages, problemes: tous, fin, url, nonRelues } = releve.rapport();
  for (const p of pages) p.titre = p.nom; // le titre donné dans WordPress suffit sous chaque feuillet
  // Une seule page relue : ce qui concerne tout le site (plan, robots.txt) n'est pas le sujet.
  const problemes = seule ? tous.filter((p) => p.fichier === url && !p.site) : tous;
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  // Les feuillets des pages les plus en faute d'abord, s'il y en a trop pour la table.
  const choisies = pages.length <= FEUILLETS_MAX ? pages : [pages[0], ...pages.slice(1).sort((a, b) => gravite(b.problemes) - gravite(a.problemes)).slice(0, FEUILLETS_MAX - 1)];
  if (fin && !seule) memoire.ecrire(total);
  const note = `${accord(pages.length, 'page relue', 'pages relues')}, ${accord(liens, 'lien vérifié', 'liens vérifiés')}, en\u00a0${secondes}\u00a0s.${arrete ? ' Lecture arrêtée avant la fin.' : fin?.interrompu ? ' La lecture s’est arrêtée au bout d’une demi-heure, avant la fin.' : ''} ${phraseIllisibles(fin?.illisibles, nommer)}${ferme ? ' Votre site ne répond pas à un visiteur : il a été lu avec votre connexion.' : ''}${choisies.length < pages.length ? ` La planche montre les ${FEUILLETS_MAX} pages les plus en faute.` : ''}`;
  const { noeud, titre } = fabriquerRapport({
    problemes, total, pages: choisies, note, vus: fin && !seule ? [] : null, enLigne: true,
    titre: seule ? nommer(url) : new URL(donnees.accueil).host,
    lien: url,
    source: (f) => sources[f] || '',
    geste: lienModifier, nommer, base: SITE, nonRelues, sesPolices: true,
    feuille: (cadre) => { cadre.srcdoc = '<!doctype html><html><head></head><body></body></html>'; },
    recommencer: () => revenir(), refaire: seule ? 'Relire tout le site' : 'Relire à nouveau', quoi: seule ? 'cette page' : 'ce site',
  });
  const soin = donnees.corriger && soigner({ problemes, contenuDe, nommer, recommencer: () => (seule ? relireUneSeule(seule) : revenir()), apparence: donnees.apparence, voir });
  if (soin) noeud.querySelector('.outils-rapport').before(soin);
  montrer(el('div', 'rapport', noeud), titre);
  annonce.textContent = `Rapport prêt. ${titre.textContent}.`;
}

const choisi = donnees.choisi && donnees.contenus.find((c) => c.id === donnees.choisi);
if (choisi) relireUneSeule(choisi);
else { const { noeud } = depart(donnees.choisi ? 'Cette page ne peut pas être relue : elle est dans la corbeille, ou un mot de passe la protège.' : ''); page.replaceChildren(noeud); }

// La copie corrigée : la vraie page du site relu, le crayon rouge sur chaque faute, et les annotations dans la marge.
/* global ControleSiteFr */
import { ANNOTATIONS } from './annotations.js';
import { bouton, el } from './dom.js';
import { motFautif } from './passage.js';
import { ouvrirLaPage } from './vraie-page.js';

const TAILLES = { ordinateur: 1280, telephone: 390 };
const MARQUES_MAX = 24;
const MARQUES_BIEN = 12; // en dessous, on montre aussi les fautes répétées
const PAR_REGLE = { alerte: 5, avertissement: 3, info: 2 };
const RANG = { alerte: 0, avertissement: 1, info: 2 };
const typo = (t) => ControleSiteFr.corrigerTexte(t);
const petitEcran = () => matchMedia('(max-width: 51.99rem)').matches;
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Les fautes à dessiner : les plus graves d'abord, sans répéter vingt fois la même, puis numérotées de haut en bas. */
export function choisirMarques(fautes, places) {
  const vues = new Map();
  const prises = new Set();
  const gardees = [];
  const rangees = fautes.map((_, n) => n).filter((i) => places[i]).sort((a, b) => RANG[fautes[a].niveau] - RANG[fautes[b].niveau] || a - b);
  const prendre = (accepter) => {
    for (const i of rangees) {
      const [f, place] = [fautes[i], places[i]];
      const cle = `${f.regle} ${place.numero} ${Math.round(place.x)} ${Math.round(place.y)}`;
      if (prises.has(cle) || !accepter(f)) continue;
      vues.set(f.regle, (vues.get(f.regle) || 0) + 1);
      prises.add(cle);
      gardees.push({ ...f, faute: i, place });
    }
  };
  prendre((f) => gardees.length < MARQUES_MAX && (vues.get(f.regle) || 0) < PAR_REGLE[f.niveau]);
  prendre(() => gardees.length < MARQUES_BIEN);
  gardees.sort((a, b) => a.place.y - b.place.y || a.place.x - b.place.x);
  return gardees.map((m, i) => ({ ...m, numero: i + 1 }));
}

/**
 * fautesDe(page) : les fautes de cette page, avec leur ligne. source(url) : son code. versLaCorrection(regle) : la montre dans le rapport.
 * Rend { noeud, montrer(page) }. Le bloc se cache de lui-même si la page ne peut pas être montrée.
 */
export function copieCorrigee({ fautesDe, source, local, versLaCorrection }) {
  const cadre = el('iframe');
  cadre.title = 'Aperçu de la page relue';
  cadre.tabIndex = -1;
  cadre.inert = true; // le clavier passe au-dessus, dans tous les navigateurs
  cadre.setAttribute('aria-hidden', 'true'); // tout ce qu'il montre se lit dans la marge et dans les corrections
  cadre.setAttribute('sandbox', 'allow-same-origin'); // sans « allow-scripts » : rien du site relu ne s'exécute
  // Ses images arrivent sans cookie, là où le navigateur le permet. Les fichiers d'un dossier, eux, ne se liraient plus.
  if (!local) cadre.setAttribute('credentialless', '');
  const fenetre = el('div', 'copie-fenetre', cadre);
  const longueur = el('div', 'copie-longueur', fenetre);
  const page = el('div', 'copie-page', longueur);
  const attente = el('p', 'copie-attente main', 'Je recopie la page…');
  const marge = el('ol', 'copie-notes');
  const titre = el('h3', '');
  const ici = el('p', 'copie-ici');
  ici.setAttribute('role', 'status');
  const precedente = bouton('Précédente', () => aller(rang - 1), 'bouton');
  const suivante = bouton('Suivante', () => aller(rang + 1), 'bouton');
  const reste = el('p', 'legende');
  const tailles = el('div', 'copie-tailles');
  tailles.setAttribute('role', 'group');
  tailles.setAttribute('aria-label', 'Taille de l’écran');
  const parTaille = Object.fromEntries([['ordinateur', 'Ordinateur'], ['telephone', 'Téléphone']].map(([cle, nom]) => [cle, bouton(nom, () => { if (taille !== cle) { taille = cle; mettreEnPlace(); } })]));
  tailles.append(...Object.values(parTaille));
  const pas = el('div', 'copie-pas', precedente, ici, suivante);
  const noeud = el('section', 'copie', el('div', 'copie-tete', titre, tailles), el('div', 'copie-feuille', page, el('div', 'copie-marge', marge), attente), pas, reste);
  noeud.setAttribute('aria-label', 'La page corrigée');

  let taille = petitEcran() ? 'telephone' : 'ordinateur';
  let vue = null;
  let fautes = [];
  let marques = [];
  let rang = 0;
  let echelle = 1;
  let arret = null;

  const suivre = () => { vue?.aller(page.scrollTop / echelle); marge.style.transform = `translateY(${-page.scrollTop}px)`; };
  page.addEventListener('scroll', suivre, { passive: true });
  // La molette traverse la page tant qu'on n'a pas cliqué dessus : le rapport ne reste jamais coincé.
  page.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') page.classList.add('saisie'); });
  page.addEventListener('pointerleave', () => page.classList.remove('saisie'));

  /** Chaque annotation en face de sa faute ; quand elles se gênent, la suivante descend d'un cran. */
  const ranger = () => {
    let libre = 0;
    marques.forEach((m, i) => {
      const li = marge.children[i];
      const haut = Math.max(libre, m.place.y * echelle - 6);
      li.style.top = `${haut}px`;
      libre = haut + li.offsetHeight + 4;
    });
    longueur.style.height = `${Math.max(vue.hauteur() * echelle, petitEcran() ? 0 : libre)}px`;
  };

  let arrivee = 0; // l'heure où le glissement vers une faute sera fini
  function aller(i, bouger = true, glisser = !calme()) {
    rang = Math.min(Math.max(0, i), marques.length - 1);
    const m = marques[rang];
    [...marge.children].forEach((li, j) => { li.classList.toggle('actif', j === rang); li.firstChild.setAttribute('aria-expanded', String(j === rang)); });
    ranger();
    vue.montrer(rang);
    ici.textContent = `${rang + 1} sur ${marques.length}`;
    precedente.disabled = rang === 0;
    suivante.disabled = rang === marques.length - 1;
    if (!bouger) return;
    if (glisser) arrivee = performance.now() + 900;
    page.scrollTo({ top: Math.max(0, (m.place.y + Math.min(m.place.h, 200) / 2) * echelle - page.clientHeight * 0.42), behavior: glisser ? 'smooth' : 'auto' });
  }

  function mettreEnPlace() {
    for (const [cle, b] of Object.entries(parTaille)) b.setAttribute('aria-pressed', String(cle === taille));
    const large = TAILLES[taille];
    echelle = Math.min(1, page.clientWidth / large);
    cadre.style.width = `${large}px`;
    cadre.style.height = `${page.clientHeight / echelle}px`;
    cadre.style.transform = `scale(${echelle})`;
    fenetre.style.height = `${page.clientHeight}px`;
    fenetre.style.width = `${large * echelle}px`;
    if (!vue) return;
    vue.aller(0);
    const places = vue.places();
    marques = choisirMarques(fautes, places);
    if (!marques.length) { noeud.hidden = true; return; }
    vue.tracer(marques, echelle);
    marge.replaceChildren(...marques.map((m, i) => {
      const b = bouton('', () => aller(i), 'copie-note');
      b.append(el('span', 'copie-numero', String(m.numero)), el('span', 'main', typo(ANNOTATIONS[m.regle] || m.message)));
      const suite = el('div', 'copie-suite', el('p', '', typo(m.message)), bouton('Comment corriger', () => versLaCorrection(m.regle), 'lien'));
      b.addEventListener('focus', () => { marge.parentNode.scrollTop = 0; if (b.matches(':focus-visible') && rang !== i) aller(i); });
      return el('li', m.niveau, b, suite);
    }));
    const ailleurs = fautes.length - new Set(marques.map((m) => m.faute)).size;
    const apercu = local ? '' : 'Aperçu sans les scripts du site : ses polices et ses animations peuvent changer.';
    const autres = ailleurs ? `${ailleurs > 1 ? `${ailleurs} autres remarques sur cette page, invisibles à l’écran ou déjà montrées, sont` : 'Une autre remarque sur cette page, invisible à l’écran ou déjà montrée, est'} dans la liste. ` : '';
    reste.textContent = autres + apercu;
    pas.hidden = marques.length < 2;
    page.scrollTop = 0;
    aller(0, marques[0].place.y * echelle > page.clientHeight * 0.8, false);
  }

  const lever = () => { attente.hidden = true; noeud.classList.add('prete'); };
  async function charger(laPage) {
    arret?.abort();
    arret = new AbortController();
    const { signal } = arret;
    vue = null;
    noeud.hidden = false;
    noeud.classList.remove('prete');
    attente.hidden = false;
    marge.replaceChildren();
    reste.textContent = '';
    fautes = fautesDe(laPage).slice(0, 400).map((f) => ({ ...f, precis: (t) => motFautif(f.regle, t, ControleSiteFr.corrigerTexte) }));
    titre.textContent = typo(laPage.nom === 'Accueil' || /^index\.html?$/i.test(laPage.nom) ? 'La page d’accueil, corrigée' : `La page ${laPage.nom}, corrigée`);
    mettreEnPlace();
    await new Promise((ok) => { cadre.addEventListener('load', ok, { once: true }); cadre.src = 'feuille'; });
    if (signal.aborted) return;
    try {
      const ouverte = await ouvrirLaPage(cadre, { html: source(laPage.url), url: laPage.url, fautes, local, signal, bouge: () => vue && remettre() });
      if (signal.aborted) return;
      if (!ouverte) { noeud.hidden = true; return; }
      vue = ouverte;
      mettreEnPlace();
      lever();
    } catch { if (!signal.aborted) noeud.hidden = true; }
  }

  /** La fenêtre a changé de largeur, ou une image est arrivée : on mesure à nouveau, sans perdre la faute regardée. */
  function remettre() {
    const avant = marques[rang];
    const ecart = avant && page.scrollTop - avant.place.y * echelle;
    mettreEnPlace();
    const i = marques.findIndex((m) => m.faute === avant?.faute);
    if (i < 0) return;
    const enRoute = performance.now() < arrivee;
    aller(i, enRoute, false);
    if (!enRoute) page.scrollTop = marques[i].place.y * echelle + ecart;
  }
  let largeur = 0;
  let minuteur = 0;
  new ResizeObserver(() => {
    if (!vue || noeud.hidden || page.clientWidth === largeur) return;
    const premiere = !largeur;
    largeur = page.clientWidth;
    if (premiere) return;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => vue && remettre(), 150);
  }).observe(page);

  // La page n'est demandée que lorsqu'on approche du bloc : un rapport lu en diagonale ne charge rien de plus.
  let voulue = null;
  const guet = new IntersectionObserver((vus) => {
    if (!voulue || !vus.some((v) => v.isIntersecting)) return;
    const laPage = voulue;
    voulue = null;
    charger(laPage);
  }, { rootMargin: '500px' });
  guet.observe(noeud);
  return {
    noeud,
    montrer(laPage) {
      if (!source(laPage.url)) { noeud.hidden = true; return; }
      noeud.hidden = false;
      voulue = laPage;
      guet.unobserve(noeud);
      guet.observe(noeud);
    },
  };
}

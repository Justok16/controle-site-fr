// La copie corrigée : la vraie page du site relu, le crayon rouge sur chaque faute, et les annotations dans la marge.
/* global ControleSiteFr */
import { ANNOTATIONS } from './annotations.js';
import { bouton, el, svg } from './dom.js';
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
 * feuille(cadre) : ouvre la feuille blanche où la page se dessine ; la nôtre, avec sa politique de sécurité, sauf dans WordPress.
 * sesPolices : la page prend ses polices là où elle les demande. C'est le cas dans WordPress, où la personne regarde son propre site ; chez nous, celles de Google viennent d'ailleurs.
 * Rend { noeud, montrer(page, suivantes) }. Si rien ne se voit sur la page, la suivante est essayée ; sans suivante, la page reste, propre, et la marge le dit.
 */
export function copieCorrigee({ fautesDe, source, local, versLaCorrection, sesPolices = false, feuille = (cadre) => { cadre.src = 'feuille'; } }) {
  const cadre = el('iframe');
  cadre.title = 'Aperçu de la page relue';
  cadre.tabIndex = -1;
  cadre.inert = true; // le clavier passe au-dessus, dans tous les navigateurs
  cadre.setAttribute('aria-hidden', 'true'); // tout ce qu'il montre se lit dans la marge et dans les corrections
  cadre.setAttribute('sandbox', 'allow-same-origin'); // sans « allow-scripts » : rien du site relu ne s'exécute
  // Ses images arrivent sans cookie, là où le navigateur le permet. Les fichiers d'un dossier, eux, ne se liraient plus.
  if (!local) cadre.setAttribute('credentialless', '');
  const fenetre = el('div', 'copie-fenetre', cadre);
  const prises = el('div', 'copie-prises'); // les numéros posés sur la page : la marge et les boutons disent la même chose au clavier
  prises.setAttribute('aria-hidden', 'true');
  const longueur = el('div', 'copie-longueur', fenetre, prises);
  const page = el('div', 'copie-page', longueur);
  const attente = el('p', 'copie-attente main');
  const marge = el('ol', 'copie-notes');
  // Un trait de crayon relie la faute regardée à son annotation.
  const trait = svg('path', { pathLength: 1 });
  const fil = svg('svg', { class: 'copie-fil', 'aria-hidden': 'true', focusable: 'false' }, trait);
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
  const noeud = el('section', 'copie', el('div', 'copie-tete', titre, tailles), el('div', 'copie-feuille', page, el('div', 'copie-marge', marge), fil, attente), pas, reste);
  noeud.setAttribute('aria-label', 'La page corrigée');

  let taille = petitEcran() ? 'telephone' : 'ordinateur';
  let vue = null;
  let fautes = [];
  let marques = [];
  let pastilles = [];
  let suivantes = []; // les pages à essayer si celle-ci n'a rien à montrer
  let choisie = false; // demandée par la personne : on la montre, même sans faute visible
  let rang = 0;
  let regardee = false; // dès qu'une faute est choisie, les autres s'effacent un peu
  let echelle = 1;
  let arret = null;

  const suivre = () => { vue?.aller(page.scrollTop / echelle); marge.style.transform = `translateY(${-page.scrollTop}px)`; fil.style.transform = `translateY(${-page.scrollTop}px)`; };
  page.addEventListener('scroll', suivre, { passive: true });
  // La molette traverse la page tant qu'on n'a pas cliqué dessus : le rapport ne reste jamais coincé.
  page.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') page.classList.add('saisie'); });
  page.addEventListener('pointerleave', () => page.classList.remove('saisie'));

  /** L'annotation regardée en face de sa faute ; celles d'avant et d'après se serrent autour. */
  const ranger = () => {
    const notes = [...marge.children];
    const place = (i) => marques[i].place.y * echelle - 6;
    const hauts = marques.map((_, i) => place(i));
    for (let i = rang - 1; i >= 0; i--) hauts[i] = Math.min(hauts[i], hauts[i + 1] - notes[i].offsetHeight - 4);
    let libre = 0;
    hauts.forEach((haut, i) => {
      hauts[i] = Math.max(libre, haut);
      notes[i].style.top = `${hauts[i]}px`;
      libre = hauts[i] + notes[i].offsetHeight + 4;
    });
    longueur.style.height = `${Math.max(vue.hauteur() * echelle, petitEcran() ? 0 : libre)}px`;
    relier(hauts[rang] + 19);
  };
  const relier = (y) => {
    const p = pastilles[rang];
    const bord = fenetre.offsetLeft;
    const [x0, y0] = [bord + (p.x + p.r) * echelle + 3, p.y * echelle];
    const x1 = page.clientWidth + 8;
    fil.style.height = longueur.style.height;
    trait.setAttribute('d', x1 - x0 < 12 ? '' : `M${x0.toFixed(1)} ${y0.toFixed(1)}C${(x0 + (x1 - x0) * 0.45).toFixed(1)} ${(y0 - 5).toFixed(1)} ${(x0 + (x1 - x0) * 0.6).toFixed(1)} ${(y + 6).toFixed(1)} ${x1} ${y.toFixed(1)}`);
    fil.classList.remove('trace');
    void fil.getBoundingClientRect();
    fil.classList.add('trace');
  };

  let arrivee = 0; // l'heure où le glissement vers une faute sera fini
  function aller(i, bouger = true, glisser = !calme(), choix = true) {
    regardee ||= choix;
    rang = Math.min(Math.max(0, i), marques.length - 1);
    const m = marques[rang];
    [...marge.children].forEach((li, j) => { li.classList.toggle('actif', j === rang); li.firstChild.setAttribute('aria-expanded', String(j === rang)); });
    ranger();
    vue.montrer(rang, regardee && marques.length > 1);
    [...prises.children].forEach((b, j) => b.classList.toggle('actif', j === rang));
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
    pastilles = vue.tracer(marques, echelle);
    prises.replaceChildren(...marques.map((m, i) => {
      const b = bouton('', () => aller(i), 'copie-prise');
      b.tabIndex = -1;
      b.style.left = `${fenetre.offsetLeft + pastilles[i].x * echelle}px`;
      b.style.top = `${pastilles[i].y * echelle}px`;
      return b;
    }));
    noeud.classList.toggle('propre', !marques.length);
    if (!marques.length) { laisserPropre(); return; }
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
    aller(0, marques[0].place.y * echelle > page.clientHeight * 0.8, false, false);
  }

  /** Aucune faute ne se voit sur cette page : elle reste telle quelle, et la marge dit pourquoi. */
  function laisserPropre() {
    const n = fautes.length;
    marge.replaceChildren(el('li', 'copie-rien', el('p', 'main', n ? 'Rien ne se voit ici.' : 'Rien à corriger ici.'), n > 0 && el('p', '', typo(n > 1 ? `Les ${n} remarques de cette page sont dans son code : elles se lisent dans la liste.` : 'La remarque de cette page est dans son code : elle se lit dans la liste.'))));
    longueur.style.height = `${vue.hauteur() * echelle}px`;
    trait.setAttribute('d', '');
    reste.textContent = local ? '' : 'Aperçu sans les scripts du site : ses polices et ses animations peuvent changer.';
    pas.hidden = true;
    page.scrollTop = 0;
  }

  const lever = () => { attente.hidden = true; noeud.classList.add('prete'); };
  /** Cette page ne donne rien : la suivante, sinon le bloc se retire. Une page demandée, elle, a droit à une réponse. */
  function renoncer() {
    if (suivantes.length) { charger(suivantes.shift()); return; }
    if (choisie) attente.textContent = 'Cette page ne s’affiche pas sans ses scripts.'; else noeud.hidden = true;
  }
  async function charger(laPage) {
    arret?.abort();
    arret = new AbortController();
    const { signal } = arret;
    vue = null;
    regardee = false;
    noeud.hidden = false;
    noeud.classList.remove('prete');
    noeud.classList.remove('propre');
    attente.hidden = false;
    attente.textContent = 'Je recopie la page…';
    marge.replaceChildren();
    prises.replaceChildren();
    trait.setAttribute('d', '');
    pas.hidden = true;
    reste.textContent = '';
    fautes = fautesDe(laPage).slice(0, 400).map((f) => ({ ...f, precis: (t) => motFautif(f.regle, t, ControleSiteFr.corrigerTexte) }));
    titre.textContent = typo(laPage.nom === 'Accueil' || /^index\.html?$/i.test(laPage.nom) ? 'La page d’accueil, corrigée' : `La page ${laPage.nom}, corrigée`);
    mettreEnPlace();
    await new Promise((ok) => { cadre.addEventListener('load', ok, { once: true }); feuille(cadre); });
    if (signal.aborted) return;
    try {
      const ouverte = await ouvrirLaPage(cadre, { html: source(laPage.url), url: laPage.url, fautes, local, sesPolices, signal, bouge: () => vue && remettre() });
      if (signal.aborted) return;
      if (!ouverte) { renoncer(); return; }
      if (suivantes.length && !choisirMarques(fautes, ouverte.places()).length) { renoncer(); return; }
      vue = ouverte;
      mettreEnPlace();
      lever();
    } catch { if (!signal.aborted) renoncer(); }
  }

  /** La fenêtre a changé de largeur, ou une image est arrivée : on mesure à nouveau, sans perdre la faute regardée. */
  function remettre() {
    if (!marques.length) { mettreEnPlace(); return; }
    const avant = marques[rang];
    const ecart = avant && page.scrollTop - avant.place.y * echelle;
    mettreEnPlace();
    const i = marques.findIndex((m) => m.faute === avant?.faute);
    if (i < 0) return;
    const enRoute = performance.now() < arrivee;
    aller(i, enRoute, false, false);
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
    /** autres : les pages à essayer ensuite si rien ne se voit sur la première. Sans elles, la page est montrée quoi qu'il arrive. */
    montrer(laPage, autres) {
      if (!source(laPage.url)) { noeud.hidden = true; return; }
      suivantes = autres ? [...autres] : [];
      choisie = !autres;
      noeud.hidden = false;
      voulue = laPage;
      guet.unobserve(noeud);
      guet.observe(noeud);
    },
  };
}

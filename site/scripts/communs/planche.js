// La planche : toutes les pages du site étalées sur la table, comme le chemin de fer d'un journal avant l'impression.
// Chaque feuillet est la silhouette de la vraie page (ses titres, ses textes, ses images, dans l'ordre),
// et chaque trait de crayon est posé à la hauteur de la vraie faute.
import { accord, bouton, el, svg } from './dom.js';
import { selon } from './langue.js';
import { raccourcir } from './passage.js';

const L = 84, H = 112, GAUCHE = 15, DROITE = 77, HAUT = 10, BAS = 105, ESPACE = 2.6;
const HAUTEUR = { n: 2.6, h1: 6, h2: 4, h3: 3, i: 13, f: 9, b: 4.6 };
const hauteurDe = (b) => (b.sorte === 't' ? 2.4 * Math.min(4, Math.max(1, Math.ceil(b.taille / 70))) : HAUTEUR[b.sorte]);
const rect = (classe, x, y, w, h, r = 0.8) => svg('rect', { class: classe, x, y: y.toFixed(1), width: w.toFixed(1), height: h.toFixed(1), rx: r });

/** Place les blocs sur la hauteur du feuillet. Une longue page est resserrée : ses titres restent, ses textes s'espacent. */
export function placer(blocs) {
  const total = blocs.reduce((s, b) => s + hauteurDe(b) + ESPACE, 0);
  const place = BAS - HAUT;
  const echelle = Math.min(1, place / (total || 1));
  let cumul = 0;
  let bas = HAUT;
  return blocs.map((b) => {
    const y = echelle === 1 ? HAUT + cumul : HAUT + cumul * echelle;
    cumul += hauteurDe(b) + ESPACE;
    const h = hauteurDe(b);
    const dessine = y >= bas - 0.01 && y + h <= BAS + 1;
    if (dessine) bas = y + h + ESPACE * 0.8;
    return { ...b, y: Math.min(y, BAS - 2), h, dessine };
  });
}

function bloc(b) {
  const large = DROITE - GAUCHE;
  if (b.sorte === 'n') {
    const n = Math.max(3, b.taille);
    return Array.from({ length: n }, (_, i) => rect('s-n', GAUCHE + (i * large) / n, b.y, large / n - 2.4, 1.8));
  }
  if (b.sorte === 'i') return [rect('s-i', GAUCHE, b.y, large, b.h, 1.2)];
  if (b.sorte === 'f') return [0, 4.8].map((d) => rect('s-f', GAUCHE, b.y + d, large, 3.4));
  if (b.sorte === 'b') return [rect('s-b', GAUCHE, b.y, 20, b.h, 1.4)];
  if (b.sorte === 't') {
    const lignes = Math.round(b.h / 2.4);
    return Array.from({ length: lignes }, (_, i) => rect('s-t', GAUCHE, b.y + i * 2.4, i === lignes - 1 ? Math.max(12, large * Math.min(1, (b.taille / 70) % 1 || 0.7)) : large, 1.1, 0.4));
  }
  return [rect(`s-${b.sorte}`, GAUCHE, b.y, Math.max(16, Math.min(large, b.taille * (b.sorte === 'h1' ? 1.9 : 1.4))), b.h, 0.6)];
}

/** Hauteur d'une faute : celle du bloc qui la contient. Un oubli (pas de titre, pas de description) se marque en haut de la feuille. */
function hauteurDeLaFaute(places, p) {
  if ((p.ligne ?? 1) <= 1) return 6;
  let trouve = null;
  for (const b of places) if (b.ligne <= p.ligne) trouve = b; else break;
  return trouve ? Math.min(BAS, trouve.y + Math.min(trouve.h, 6) + 1) : 6;
}

/** problemes : ceux de cette page, avec leur ligne. */
export function dessinerFeuillet(blocs, problemes) {
  const places = placer(blocs);
  const marques = new Map();
  for (const niveau of ['alerte', 'avertissement']) {
    for (const p of problemes) {
      if (p.niveau !== niveau) continue;
      const cran = Math.round(hauteurDeLaFaute(places, p) / 5);
      if (!marques.has(cran) && marques.size < 16) marques.set(cran, niveau);
    }
  }
  const dessin = svg('svg', { viewBox: `0 0 ${L} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
  dessin.append(svg('path', { class: 's-marge', d: `M10.5 0V${H}` }), ...places.filter((b) => b.dessine).flatMap(bloc));
  for (const [cran, niveau] of marques) {
    const y = cran * 5;
    const w = 20 + ((cran * 13) % 26);
    dessin.append(svg('path', { class: `s-crayon ${niveau}`, pathLength: 1, d: `M${GAUCHE - 1} ${y}${Array.from({ length: Math.round(w / 5) }, (_, i) => `q1.25 ${i % 2 ? 1.6 : -1.6} 2.5 0t2.5 0`).join('')}` }), svg('path', { class: `s-coche ${niveau}`, d: `M3 ${y - 1.4}h4.6` }));
  }
  return dessin;
}

/** Ce qui vaut pour tout le site : une petite pile de feuilles, et le crayon sur celle du dessus. */
function dessinerPile(problemes) {
  const pire = ['alerte', 'avertissement'].find((n) => problemes.some((p) => p.niveau === n));
  const dessin = svg('svg', { viewBox: `0 0 ${L} ${H}`, 'aria-hidden': 'true', focusable: 'false' });
  dessin.append(...[[26, 14], [19, 21], [12, 28]].map(([x, y]) => svg('rect', { class: 's-feuille', x, y, width: 46, height: 62, rx: 1.5 })), ...[38, 44, 50, 56, 62, 68].map((y, i) => rect('s-t', 21, y, [30, 24, 30, 27, 30, 16][i], 1.4, 0.5)), svg('path', { class: 's-marge', d: 'M17.5 28v62' }));
  if (pire) dessin.append(svg('path', { class: `s-crayon ${pire}`, pathLength: 1, d: 'M14 36c12-8 36-7 43 2 5 8-4 13-20 13-15 0-27-3-25-10 1-4 6-7 13-8' }));
  return dessin;
}

const RANGEE_MIN = 3; // sur un téléphone, une rangée tient trois feuillets

export const compteDe = (problemes) => problemes.reduce((n, p) => { n[p.niveau]++; return n; }, { alerte: 0, avertissement: 0, info: 0 });

/** Ce qu'il faut lire sous un feuillet : le plus grave d'abord. */
export function etatDe(problemes) {
  const n = compteDe(problemes);
  if (n.alerte) return ['alerte', accord(n.alerte, 'alerte')];
  if (n.avertissement) return ['avertissement', accord(n.avertissement, 'à vérifier', 'à vérifier')];
  if (n.info) return ['info', accord(n.info, 'conseil')];
  return ['bon', selon('En ordre', 'Read', 'Leída', 'Gelesen')];
}

/** Une longue adresse passe à la ligne après une barre, un tiret ou avant un point, pas au milieu d'un mot. */
const couper = (nom) => nom.replace(/[/_-]/g, '$&\n').replace(/\./g, '\n.').split('\n').filter(Boolean).flatMap((m, i) => (i ? [el('wbr'), m] : [m]));

/** Le titre d'une page sans le nom du site, qui revient sur toutes : « Contact - Menuiserie Durand » donne « Contact ». */
export function titresCourts(pages) {
  const morceaux = (t) => (t || '').split(/\s+[-–—|·•:]\s+|\s*[|]\s*/).map((m) => m.trim()).filter(Boolean);
  const fois = new Map();
  for (const p of pages) for (const m of new Set(morceaux(p.titre))) fois.set(m, (fois.get(m) || 0) + 1);
  return new Map(pages.map((p) => [p.url, morceaux(p.titre).find((m) => pages.length < 3 || fois.get(m) < Math.max(2, pages.length / 2)) || '']));
}
const ACCUEIL = /^(?:Accueil|index\.html?|\/)$/i;

function feuillet(page, problemes, choisir, marques = problemes, titre = '') {
  const [etat, mots] = etatDe(problemes);
  const chemin = couper(raccourcir(page.nom.replace(/(.)\/$/, '$1'), 36));
  const b = el('button', 'feuillet', el('span', 'papier', page.ensemble ? dessinerPile(problemes) : dessinerFeuillet(page.blocs, marques)), ...(titre && titre !== page.nom ? [el('span', 'feuillet-nom', titre), el('span', 'feuillet-chemin', ...chemin)] : [el('span', 'feuillet-nom', ...chemin)]), el('span', `etat ${etat}`, mots));
  b.type = 'button';
  b.title = [...new Set([page.nom, page.titre])].filter(Boolean).join('\n');
  if (choisir) {
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => choisir(page, b));
  } else b.disabled = true;
  return el('li', '', b);
}

/** La planche pendant la lecture : les feuillets arrivent un à un, à la place des feuilles blanches. */
export function plancheEnCours() {
  const liste = el('ul', 'planche en-cours');
  let attendues = 0;
  return {
    liste,
    attendre(nombre) {
      attendues = Math.max(attendues, nombre);
      while (liste.children.length < attendues) { const li = el('li', 'attente', el('span', 'papier')); li.setAttribute('aria-hidden', 'true'); liste.append(li); }
    },
    poser(page, problemes) {
      const li = feuillet(page, problemes);
      li.classList.add('pose');
      const vide = liste.querySelector('.attente');
      if (vide) vide.replaceWith(li); else liste.append(li);
    },
  };
}

/** La planche du rapport : un appui sur une page ne montre plus que ses corrections. */
export function planche(pages, problemesDe, choisir, marquesDe = problemesDe) {
  const liste = el('ul', 'planche');
  const titres = titresCourts(pages.filter((p) => !p.ensemble));
  liste.append(...pages.map((p) => feuillet(p, problemesDe(p.url), choisir, marquesDe(p.url), ACCUEIL.test(p.nom) && p.nom !== 'Accueil' ? 'Accueil' : titres.get(p.url))));
  if (pages.length <= RANGEE_MIN) return [liste];
  // Une seule rangée, pour que les corrections se lisent tout de suite. La feuille de style sait combien de feuillets y tiennent.
  liste.classList.add('repliee');
  const suite = bouton(`Voir les ${pages.filter((p) => !p.ensemble).length} pages`, () => {
    const cachee = [...liste.children].find((li) => !li.offsetParent);
    liste.classList.remove('repliee');
    suite.remove();
    cachee?.firstChild.focus({ preventScroll: true });
  }, 'bouton voir-planche');
  return [liste, suite];
}

// Corrige la typographie dans le texte d'une page WordPress, tel qu'il est enregistré : blocs, codes courts et réglages restent à l'octet près.
// Sans navigateur : testé avec Node.
import { corrigerTexte } from '../../src/corriger.js';
import { lirePage } from '../../src/page.js';

// Seuls ces blocs gardent leur texte dans le HTML. Les autres (ceux des extensions, le code, les adresses intégrées) le gardent aussi dans leurs réglages :
// corriger l'un sans l'autre ferait dire à l'éditeur que le bloc « contient du contenu invalide ».
const BLOCS_DE_TEXTE = new Set(['paragraph', 'heading', 'list', 'list-item', 'quote', 'pullquote', 'table', 'details', 'button', 'buttons', 'image', 'gallery', 'cover', 'media-text', 'group', 'columns', 'column', 'verse', 'freeform', 'footnotes']);
const BALISE_DE_BLOC = /<!--\s+(\/)?wp:([a-z][a-z0-9_/-]*)\s[\s\S]*?-->/g;
// Ce qui ne se touche pas au milieu d'un texte : [code court], adresse, entité, et ce que WordPress transforme déjà tout seul à l'affichage (" et ...).
const INTOUCHABLE = /(\[[^[\]]*\]|(?:https?:\/\/|www\.)[^\s<]+|[\w.+-]+@[\w.-]+|&(?!nbsp;|#160;|#xa0;)#?\w+;|"|\.{3})/i;
const INSECABLE = '\u00a0';
// Un code court entier, même si ses réglages contiennent des balises ou des crochets : [onglet titre="Option [A] : prix ?"].
const CODE_COURT = /\[(\/)?([a-z][\w-]*)(?:"[^"]*"|'[^']*'|[^\]"'])*\]/gi;
// Entre ces codes courts-là, du code ou une formule, pas une phrase.
const DU_CODE = new Set(['code', 'codes', 'sourcecode', 'raw', 'html', 'css', 'php', 'js', 'javascript', 'json', 'sql', 'xml', 'python', 'bash', 'shell', 'pre', 'highlight', 'latex', 'tex', 'math', 'mathjax', 'katex', 'mermaid']);
// Formules, modèles et code écrits à même le texte.
const FORMULES = /\$\$[\s\S]*?\$\$|\$latex\b[^$]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|`[^`\n]+`/g;

/** Les codes courts et les formules, cherchés dans le contenu tel qu'il est écrit : une balise peut couper leurs réglages en morceaux. */
function codes(contenu) {
  const zones = [...contenu.matchAll(FORMULES)].map((m) => [m.index, m.index + m[0].length]);
  const ouverts = new Map();
  for (const m of contenu.matchAll(CODE_COURT)) {
    const fin = m.index + m[0].length;
    const nom = m[2].toLowerCase();
    zones.push([m.index, fin]);
    if (!nom.split(/[-_]/).some((mot) => DU_CODE.has(mot))) continue;
    if (!m[1]) { if (!ouverts.has(nom)) ouverts.set(nom, m.index); } else if (ouverts.has(nom)) { zones.push([ouverts.get(nom), fin]); ouverts.delete(nom); }
  }
  return zones;
}

/** Les passages du contenu qui appartiennent à un bloc que l'on ne corrige pas : [[debut, fin]…]. */
function reserves(contenu) {
  const pile = [];
  const zones = [];
  let depuis = 0;
  const libre = () => !pile.length || BLOCS_DE_TEXTE.has(pile.at(-1));
  for (const m of contenu.matchAll(BALISE_DE_BLOC)) {
    const nom = m[2].replace(/^core\//, '').replace(/\/$/, '');
    if (!libre()) zones.push([depuis, m.index]);
    if (m[1]) { const i = pile.lastIndexOf(nom); if (i >= 0) pile.length = i; } else if (!/\/-->$/.test(m[0])) pile.push(nom);
    depuis = m.index + m[0].length;
  }
  if (!libre()) zones.push([depuis, contenu.length]);
  return zones;
}

/** Un texte écrit en HTML, sans balise. Rend le même texte s'il n'y a rien à corriger. */
function corrigerBrut(brut) {
  const lu = brut.replace(/&nbsp;|&#160;|&#xa0;/gi, INSECABLE);
  const corrige = lu.split(INTOUCHABLE).map((m, i) => (i % 2 ? m : corrigerTexte(m))).join('');
  return corrige === lu ? brut : corrige.replaceAll(INSECABLE, '&nbsp;');
}

/** Un titre : WordPress le montre parfois tel quel, l'espace y est donc écrite en vrai caractère. */
export const corrigerTitre = (titre) => { const corrige = corrigerBrut(titre); return corrige === titre ? titre : corrige.replaceAll('&nbsp;', INSECABLE); };

const lisible = (t) => t.replace(/&nbsp;|&#160;|&#xa0;/gi, INSECABLE).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[ \t\r\n]+/g, ' ').trim();

/** La page affichée porte-t-elle une des corrections ? Non : son texte vient d'ailleurs (un constructeur de pages), ou un cache montre l'ancienne. */
export function seVoit(passages, html) {
  const nouveaux = passages.flatMap(({ avant, apres }) => (apres.match(/(?:«|[\p{L}\p{N}]*)\u00a0[\p{L}\p{N}:;!?»%€]/gu) || []).filter((m) => !avant.includes(m)));
  const montre = html.replace(/&nbsp;|&#160;|&#xa0;/gi, INSECABLE);
  return !nouveaux.length || nouveaux.some((m) => montre.includes(m));
}

/** Rend { contenu, passages: [{ avant, apres }] } : le contenu corrigé, et chaque texte changé, pour le montrer avant d'enregistrer. */
export function corrigerContenu(contenu) {
  const passages = [];
  const zones = [...reserves(contenu), ...codes(contenu)].sort((a, b) => a[0] - b[0]);
  /** Le texte corrigé entre les zones réservées, qui restent à l'octet près. */
  const entre = (debut, fin) => {
    let ici = debut;
    let rendu = '';
    for (const [a, b] of zones) {
      if (b <= ici || a >= fin) continue;
      if (a > ici) rendu += corrigerBrut(contenu.slice(ici, a));
      rendu += contenu.slice(Math.max(ici, a), Math.min(b, fin));
      ici = Math.min(b, fin);
    }
    return rendu + corrigerBrut(contenu.slice(ici, fin));
  };
  const changes = [];
  for (const { noeud } of lirePage(contenu).textes) {
    const [debut, fin] = noeud.range;
    const brut = contenu.slice(debut, fin);
    if (brut !== noeud.rawText || brut.includes('<')) continue; // place incertaine : on n'y touche pas
    const corrige = entre(debut, fin);
    if (corrige === brut) continue;
    changes.push({ debut, fin, corrige });
    passages.push({ avant: lisible(brut), apres: lisible(corrige) });
  }
  let resultat = contenu;
  for (const { debut, fin, corrige } of changes.sort((a, b) => b.debut - a.debut)) resultat = resultat.slice(0, debut) + corrige + resultat.slice(fin);
  return { contenu: resultat, passages };
}

// Retrouve, dans le code d'une page, la balise qui contient chaque faute, et lui colle un repère.
// Le navigateur affiche ensuite la page : le crayon rouge sait où passer. Sans accès à la page : testé avec Node.

const VIDES = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const JETON = /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<(\/?)([a-z][\w:-]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
export const REPERE = 'data-crayon';

const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const ENTITES = { ' ': '(?:\\s|&nbsp;|&#160;|\u202f|&#8239;|&#x202f;)+', '’': '(?:’|&rsquo;|&#8217;|\')', '\'': '(?:\'|&#0?39;|&apos;|’)', '&': '(?:&amp;|&)', é: '(?:é|&eacute;)', è: '(?:è|&egrave;)', à: '(?:à|&agrave;)', ê: '(?:ê|&ecirc;)', '«': '(?:«|&laquo;)', '»': '(?:»|&raquo;)', '"': '(?:"|&quot;)', '<': '(?:<|&lt;)', '>': '(?:>|&gt;)' };
const motif = (texte) => new RegExp([...texte.replace(/\s+/g, ' ')].map((c) => ENTITES[c] || echapper(c)).join(''));

/** Le début de chaque ligne : une page peut en compter des milliers, et beaucoup de fautes. */
function debuts(html) {
  const liste = [0];
  for (let i = html.indexOf('\n'); i >= 0; i = html.indexOf('\n', i + 1)) liste.push(i + 1);
  return liste;
}

/** Où commence la faute dans le code, et si elle est écrite dans une balise ou dans le texte. */
function placeDe(html, lignes, { ligne, extrait }) {
  const debut = lignes[(ligne || 1) - 1];
  if (debut === undefined) return null;
  const cherche = String(extrait || '').replace(/^…|…$/g, '').trim();
  if (cherche.length > 1) {
    const m = motif(cherche.slice(0, 120)).exec(html.slice(debut, debut + 4000));
    if (m) return { a: debut + m.index, texte: cherche };
  }
  return { a: debut + (/\S/.exec(html.slice(debut, debut + 400))?.index || 0), texte: '' };
}

/**
 * fautes : [{ ligne, extrait }]. Rend { html, reperes } : reperes[i] = { numero, texte }, ou null si la faute n'a pas de place dans la page.
 * numero est la valeur de l'attribut data-crayon ; texte, le passage à chercher dans la balise.
 */
export function reperer(html, fautes) {
  const lignes = debuts(html);
  const places = fautes.map((f, i) => ({ i, ...(placeDe(html, lignes, f) || { a: -1 }) })).filter((p) => p.a >= 0).sort((x, y) => x.a - y.a);
  const reperes = fautes.map(() => null);
  const balises = new Map(); // position du nom de la balise → numéro
  const pile = [];
  let k = 0;
  const attribuer = (p, balise) => {
    if (!balise || balise.nom === 'html' || balise.nom === 'head' || balise.nom === 'body' || balise.tete) return;
    if (!balises.has(balise.fin)) balises.set(balise.fin, balises.size + 1);
    reperes[p.i] = { numero: balises.get(balise.fin), texte: balise.dedans ? p.texte : '' };
  };
  let tete = false;
  JETON.lastIndex = 0;
  for (let m = JETON.exec(html); m && k < places.length; m = JETON.exec(html)) {
    // Les fautes écrites dans le texte, avant cette balise : elles sont dans la dernière balise ouverte.
    while (k < places.length && places[k].a < m.index) attribuer(places[k++], pile.length && { ...pile[pile.length - 1], dedans: true });
    const nom = (m[3] || '').toLowerCase();
    const bout = m.index + m[0].length;
    if (!nom) { while (k < places.length && places[k].a < bout) k++; continue; }
    if (nom === 'head') tete = !m[2];
    if (nom === 'body') tete = false;
    const balise = { nom, fin: m.index + 1 + m[3].length, tete };
    if (!m[2]) while (k < places.length && places[k].a < bout) attribuer(places[k++], balise);
    if (m[2]) {
      const rang = pile.map((b) => b.nom).lastIndexOf(nom);
      if (rang >= 0) pile.length = rang;
    } else if (!VIDES.has(nom) && !/\/\s*$/.test(m[4])) pile.push(balise);
  }
  const coupes = [...balises].sort((x, y) => x[0] - y[0]);
  let sortie = '';
  let depuis = 0;
  for (const [position, numero] of coupes) { sortie += `${html.slice(depuis, position)} ${REPERE}="${numero}"`; depuis = position; }
  return { html: sortie + html.slice(depuis), reperes };
}

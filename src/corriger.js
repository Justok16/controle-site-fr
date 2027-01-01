// Option --corriger : corrige automatiquement la typographie française, sans toucher au reste du HTML.
import { lirePage } from './page.js';

const NBSP = '\u00a0';
const FINE = '\u202f';
const INSECABLES = `${NBSP}${FINE}`;

/** Corrige un texte déjà décodé ; renvoie le texte corrigé (identique s'il n'y a rien à faire). */
export function corrigerTexte(texte) {
  let t = texte;
  // ... → …
  t = t.replace(/\.+/gu, (points) => (points.length === 3 ? '…' : points));
  // "texte" → « texte »
  // Seulement si tous les guillemets droits forment des paires propres (1er avec 2e, 3e avec 4e…) :
  // un guillemet orphelin ou une paire vide rendrait l'appariement incertain, on ne touche alors à rien.
  const morceaux = t.split('"');
  if (morceaux.length > 1 && morceaux.length % 2 === 1) {
    const dedans = morceaux.filter((_, i) => i % 2 === 1);
    if (dedans.every((m) => m.trim() && !m.includes('\n') && m.length <= 200)) {
      t = morceaux.map((m, i) => (i % 2 === 1 ? `«${NBSP}${m.trim()}${NBSP}»` : m)).join('');
    }
  }
  // « texte : espace insécable après le guillemet ouvrant (remplace une espace ordinaire éventuelle).
  t = t.replace(new RegExp(`«[ \\t]?(?![${INSECABLES}])`, 'gu'), `«${NBSP}`);
  // Espace ordinaire avant ; : ! ? » → insécable.
  t = t.replace(/[ \t]([;:!?](?=\s|$|[»)"'’;:!?])|»)/gu, `${NBSP}$1`);
  // Aucune espace avant ; : ! ? » → insécable ajoutée (mêmes exceptions que la règle typo).
  t = t.replace(new RegExp(`([^\\s!?:;<>=${INSECABLES}])([;!?»]|:(?!\\/\\/))(?=\\s|$|[»)"'’.,])`, 'gu'), (tout, avant, signe, index, chaine) => {
    if (signe === ':' && /\d/.test(avant) && /^\d/.test(chaine.slice(index + 2))) return tout; // 9:30
    if (/[:;]/.test(signe) && /^[-(]/.test(avant)) return tout; // :-) ;-)
    return `${avant}${NBSP}${signe}`;
  });
  return t;
}

/** Réécrit un texte décodé en HTML : seuls &, <, > et les espaces insécables sont écrits en entités. */
function encoder(texte) {
  return texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;').replace(/\u202f/g, '&#8239;');
}

/**
 * Corrige la typographie d'une page HTML. Seuls les textes en français sont modifiés
 * (pas le code, les scripts, les attributs ni les passages marqués data-controle="ignorer").
 * Renvoie { html, corrections } : corrections = nombre de textes modifiés.
 */
export function corrigerHtml(html) {
  const page = lirePage(html);
  if (page.langue && !page.langue.startsWith('fr')) return { html, corrections: 0 };
  const remplacements = [];
  for (const { texte, noeud } of page.textes) {
    const corrige = corrigerTexte(texte);
    if (corrige === texte) continue;
    const [debut, fin] = noeud.range;
    if (html.slice(debut, fin) !== noeud.rawText) continue; // position incertaine : on ne touche à rien
    if (noeud.rawText.includes('<')) continue; // HTML mal formé (« <! … > », « <? ») : le navigateur ne l'affiche pas forcément comme du texte
    remplacements.push({ debut, fin, texte: encoder(corrige) });
  }
  let resultat = html;
  for (const { debut, fin, texte } of remplacements.sort((a, b) => b.debut - a.debut)) {
    resultat = resultat.slice(0, debut) + texte + resultat.slice(fin);
  }
  return { html: resultat, corrections: remplacements.length };
}

// Lecture d'une page HTML : arbre, textes visibles, numéros de ligne.
import { parse } from 'node-html-parser';
import he from 'he';

const BALISES_SANS_TEXTE = new Set(['script', 'style', 'code', 'pre', 'kbd', 'samp', 'textarea', 'noscript', 'svg', 'template']);

export function lirePage(html, fichier = 'page.html') {
  const racine = parse(html, {
    comment: false,
    blockTextElements: { script: true, style: true, pre: true, noscript: true },
  });
  const debutsDeLigne = [0];
  for (let i = 0; i < html.length; i++) if (html[i] === '\n') debutsDeLigne.push(i + 1);

  const ligne = (noeud) => {
    const position = noeud?.range?.[0] ?? 0;
    let bas = 0;
    let haut = debutsDeLigne.length - 1;
    while (bas < haut) {
      const milieu = (bas + haut + 1) >> 1;
      if (debutsDeLigne[milieu] <= position) bas = milieu;
      else haut = milieu - 1;
    }
    return bas + 1;
  };

  const htmlEl = racine.querySelector('html');
  const langue = (htmlEl?.getAttribute('lang') || '').trim().toLowerCase();

  // Textes visibles : { texte (entités décodées), noeud, parent }
  const textes = [];
  const parcourir = (noeud, ignore) => {
    for (const enfant of noeud.childNodes) {
      if (enfant.nodeType === 3) {
        if (ignore) continue;
        const texte = he.decode(enfant.rawText);
        if (texte.trim()) textes.push({ texte, noeud: enfant, parent: noeud });
      } else if (enfant.nodeType === 1) {
        const nom = (enfant.rawTagName || '').toLowerCase();
        const langueLocale = (enfant.getAttribute('lang') || '').toLowerCase();
        const saute =
          ignore ||
          BALISES_SANS_TEXTE.has(nom) ||
          enfant.getAttribute('translate') === 'no' ||
          enfant.getAttribute('data-controle') === 'ignorer' ||
          (langueLocale && !langueLocale.startsWith('fr'));
        parcourir(enfant, saute);
      }
    }
  };
  parcourir(racine, false);

  // Commentaires de désactivation : <!-- controle-site-fr ignorer-ligne-suivante liens/http, typo -->
  const directives = [];
  const motif = /<!--\s*controle-site-fr\s+(ignorer-ligne-suivante|ignorer-ligne|ignorer-fichier)\b([\s\S]*?)-->/g;
  let m;
  const ligneDe = (position) => {
    let bas = 0;
    let haut = debutsDeLigne.length - 1;
    while (bas < haut) {
      const milieu = (bas + haut + 1) >> 1;
      if (debutsDeLigne[milieu] <= position) bas = milieu;
      else haut = milieu - 1;
    }
    return bas + 1;
  };
  while ((m = motif.exec(html))) {
    const regles = m[2].split(/[\s,]+/).filter(Boolean);
    const type = m[1];
    const ligneCible = type === 'ignorer-ligne-suivante' ? ligneDe(m.index + m[0].length) + 1 : type === 'ignorer-ligne' ? ligneDe(m.index) : null;
    directives.push({ type, regles, ligne: ligneCible });
  }

  return {
    fichier,
    html,
    directives,
    racine,
    langue,
    textes,
    ligne,
    texteComplet: textes.map((t) => t.texte).join(' '),
    tous: (selecteur) => racine.querySelectorAll(selecteur),
    un: (selecteur) => racine.querySelector(selecteur),
  };
}

export function extrait(texte, index, largeur = 28) {
  const debut = Math.max(0, index - largeur);
  const fin = Math.min(texte.length, index + largeur);
  return (debut > 0 ? '…' : '') + texte.slice(debut, fin).replace(/\s+/g, ' ').trim() + (fin < texte.length ? '…' : '');
}

export function aPourAncetre(noeud, test) {
  let courant = noeud;
  while (courant) {
    if (courant.nodeType === 1 && test(courant)) return true;
    courant = courant.parentNode;
  }
  return false;
}

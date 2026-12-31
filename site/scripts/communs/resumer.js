// Ce qu'il faut retenir d'une page pour parler du site entier : titre, description, fichiers en http, et sa silhouette
// (titres, paragraphes, images, dans l'ordre) pour la dessiner en miniature.
import { lirePage } from '../../../src/page.js';
import { estCache } from '../../../src/nom.js';

const BLOCS = { H1: 'h1', H2: 'h2', H3: 'h3', H4: 'h3', P: 't', LI: 't', BLOCKQUOTE: 't', TD: 't', DT: 't', DD: 't', LABEL: 't', IMG: 'i', PICTURE: 'i', VIDEO: 'i', IFRAME: 'i', FORM: 'f', BUTTON: 'b' };
const SAUTES = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'HEAD']);
const PASSIFS = [['script[src]', 'src'], ['link[rel~="stylesheet"]', 'href'], ['iframe[src]', 'src'], ['img[src]', 'src']];

/** Une consigne « robots » (balise ou en-tête) cache-t-elle la page à Google ? « none » vaut noindex ; « max-image-preview: none » et « bingbot: noindex » ne le concernent pas. */
export const cacheeAGoogle = (consigne) => /\b(?:noindex|none)\b/i.test((consigne || '').replace(/\b(?!googlebot\b)[a-z][\w-]*\s*:\s*[\w-]+/gi, ''));

export function resumer(html, url = '') {
  const page = lirePage(html);
  const contenu = (selecteur, attribut) => (page.un(selecteur)?.getAttribute(attribut) || '').replace(/\s+/g, ' ').trim();
  const blocs = [];
  const parcourir = (noeud) => {
    for (const e of noeud.childNodes) {
      if (e.nodeType !== 1) continue;
      const nom = (e.rawTagName || '').toUpperCase();
      if (SAUTES.has(nom) || estCache(e)) continue;
      if (nom === 'NAV') { blocs.push({ sorte: 'n', ligne: page.ligne(e), taille: Math.min(8, e.querySelectorAll('a').length) }); continue; }
      const sorte = BLOCS[nom];
      const taille = sorte && sorte !== 'i' && sorte !== 'f' ? e.text.replace(/\s+/g, ' ').trim().length : 0;
      if (sorte === 'i' || sorte === 'b' || sorte === 'f' || (sorte && taille)) blocs.push({ sorte, ligne: page.ligne(e), taille });
      if (!sorte || sorte === 't' || sorte === 'f') parcourir(e);
    }
  };
  parcourir(page.un('body') || page.racine);
  const mixtes = /^https:/i.test(url) ? PASSIFS.flatMap(([selecteur, attribut]) => page.tous(selecteur).filter((e) => /^http:\/\//i.test((e.getAttribute(attribut) || '').trim()) && !estCache(e)).map((e) => ({ ligne: page.ligne(e), extrait: e.getAttribute(attribut).trim() }))) : [];
  return {
    titre: (page.un('title')?.text || '').replace(/\s+/g, ' ').trim(),
    description: contenu('meta[name="description" i]', 'content'),
    canonique: contenu('link[rel="canonical" i]', 'href'),
    noindex: ['robots', 'googlebot'].some((nom) => page.tous(`meta[name="${nom}" i]`).some((m) => cacheeAGoogle(m.getAttribute('content')))),
    blocs, mixtes,
  };
}

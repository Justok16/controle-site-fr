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
        if (ignore || /^\s*<!doctype\b[^>]*>\s*$/i.test(enfant.rawText)) continue; // la ligne <!doctype html> n'est pas du texte
        // Une balise « <?xml … ?> » égarée dans la page (image SVG collée, vieux gabarit) n'est pas affichée non plus.
        const texte = he.decode(enfant.rawText.replace(/<\?[^>]*>/g, ' '));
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
    /** La ligne exacte d'un mot dans un texte qui en occupe plusieurs. depuis : la ligne où le texte commence. */
    ou: (noeud, texte, index) => {
      const depuis = ligne(noeud);
      let sauts = 0;
      for (let i = texte.indexOf('\n'); i >= 0 && i < index; i = texte.indexOf('\n', i + 1)) sauts++;
      return { ligne: depuis + sauts, depuis };
    },
    texteComplet: textes.map((t) => t.texte).join(' '),
    texteSuivi: () => texteSuivi(racine),
    tous: (selecteur) => racine.querySelectorAll(selecteur),
    un: (selecteur) => racine.querySelector(selecteur),
  };
}

const BALISES_EN_LIGNE = new Set(['a', 'abbr', 'b', 'bdi', 'cite', 'em', 'font', 'i', 'mark', 'q', 's', 'small', 'span', 'strong', 'sub', 'sup', 'u', 'wbr']);

/**
 * Tout le texte de la page, dans toutes les langues, sans couper un mot mis en forme (« <b>Héb</b>ergeur »).
 * Sert aux mentions légales : un site français dont la page est déclarée lang="en" par erreur a quand même un hébergeur.
 */
function texteSuivi(racine) {
  const morceaux = [];
  const parcourir = (noeud) => {
    for (const enfant of noeud.childNodes) {
      if (enfant.nodeType === 3) morceaux.push(he.decode(enfant.rawText));
      else if (enfant.nodeType === 1) {
        const nom = (enfant.rawTagName || '').toLowerCase();
        if (BALISES_SANS_TEXTE.has(nom)) continue;
        if (!BALISES_EN_LIGNE.has(nom)) morceaux.push(' ');
        parcourir(enfant);
        if (!BALISES_EN_LIGNE.has(nom)) morceaux.push(' ');
      }
    }
  };
  parcourir(racine);
  return morceaux.join('').normalize('NFC').replace(/\u200B/g, '').replace(/\s+/g, ' ').trim();
}

// « Mentions légales », « mention légale », « informations légales », « infos légales », « notice légale », « cadre légal », /legal, « legal notice ».
export const MENTIONS = /(?:mentions?|informations?|infos?|notices?)[-_\s]*l[eé]gales?|\blegal[-_\s]?(?:notice|mentions?)\b|\/legal(?:\.html?|\/)?(?:[?#\s]|$)/i;
// Un numéro d'immatriculation, quel que soit le nom donné au registre.
const IMMATRICULATION = /\b(?:SIRET|SIREN|R\.?\s?C\.?\s?S|RNE)\b|r[ée]pertoire des m[ée]tiers|registre (?:du commerce|des m[ée]tiers|national des entreprises)|immatricul[^.;]{0,60}?\d{3}[ .]?\d{3}[ .]?\d{3}/i;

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

function decoderAdresse(adresse) {
  try {
    return decodeURIComponent(adresse).normalize('NFC');
  } catch {
    return adresse;
  }
}

/**
 * Résumé léger d'une page, gardé pour les règles qui regardent tout le site
 * (titres en double, pages orphelines, mentions légales, plan du site).
 * L'arbre de la page n'est pas gardé : sur un gros site, il prendrait des gigaoctets.
 */
function ligneDuPassage(page, motif, contexte) {
  const candidats = page.textes.filter((t) => motif.test(t.texte));
  const t = candidats.find((c) => contexte.test(c.texte)) || candidats[0];
  return t && page.ou(t.noeud, t.texte, motif.exec(t.texte).index).ligne;
}

export function resumerPage(page) {
  const h1 = page.un('h1')?.text || '';
  const liens = page.tous('a[href]');
  const pageMentions = MENTIONS.test(page.fichier) || MENTIONS.test(h1);
  const texte = page.texteSuivi();
  return {
    fichier: page.fichier,
    directives: page.directives,
    titre: (page.un('title')?.text || '').replace(/\s+/g, ' ').trim(),
    h1,
    h1h2: page.un('h1, h2')?.text || '',
    robots: page.un('meta[name="robots" i]')?.getAttribute('content') || '',
    liens: [...new Set(liens.map((a) => a.getAttribute('href').trim()))],
    lienMentions: liens.some((a) => MENTIONS.test(decoderAdresse(a.getAttribute('href'))) || MENTIONS.test(he.decode(a.text).normalize('NFC'))),
    telephone: liens.some((a) => /^tel:/i.test(a.getAttribute('href').trim())),
    numero: IMMATRICULATION.test(texte),
    ids: new Set(page.tous('[id]').map((e) => e.getAttribute('id'))),
    // Texte complet seulement pour une page « Mentions légales » possible : lui seul est relu.
    texteComplet: pageMentions ? texte : '',
    // Où chercher « article 6 » : le passage qui cite aussi la loi d'abord.
    ligneArticle6: pageMentions ? ligneDuPassage(page, /articles?\s*6\b/i, /2004-575|LCEN|confiance dans l/i) : undefined,
  };
}

// Référencement : robots.txt qui cache tout le site, plan du site (sitemap.xml) faux ou incomplet,
// adresse canonique, données structurées et hreflang mal écrits (mêmes contrôles que Lighthouse et la Search Console),
// liens de llms.txt (fichier lu par les assistants IA) vers des pages qui n'existent pas.
import fs from 'node:fs';
import path from 'node:path';
import { decode } from 'he';

/** Renvoie le numéro de ligne d'un « Disallow: / » qui s'applique à tous les robots, ou 0. */
export function robotsBloqueTout(texte) {
  let pourTous = false;
  let dansGroupe = false; // vrai tant qu'on lit des lignes User-agent qui se suivent
  const lignes = texte.split(/\r?\n/);
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i].replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(ligne);
    if (!m) continue;
    const champ = m[1].toLowerCase();
    const valeur = m[2].trim();
    if (champ === 'user-agent') {
      if (!dansGroupe) pourTous = false;
      dansGroupe = true;
      if (valeur === '*') pourTous = true;
    } else {
      dansGroupe = false;
      if (champ === 'disallow' && pourTous && valeur === '/') return i + 1;
    }
  }
  return 0;
}

/** Lit un sitemap.xml : { index (plan de plans), adresses: [{ adresse, ligne }] }. */
export function lirePlan(xml) {
  const adresses = [];
  const motif = /<loc>\s*([^<]*?)\s*<\/loc>/gi;
  let m;
  while ((m = motif.exec(xml))) {
    adresses.push({ adresse: decode(m[1]), ligne: xml.slice(0, m.index).split('\n').length });
  }
  return { index: /<sitemapindex[\s>]/i.test(xml), adresses };
}

/** Chemin (dans le site) d'une adresse de plan du site : « https://exemple.fr/a/b?x » → « a/b ». */
function cheminDansLeSite(adresse) {
  let chemin = adresse.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '').split('#')[0].split('?')[0];
  try {
    chemin = decodeURIComponent(chemin);
  } catch {
    /* adresse mal encodée : on la garde telle quelle */
  }
  return path.posix.normalize(`/${chemin}`).replace(/^\/+/, '');
}

/** Fichiers qui peuvent correspondre à un chemin de plan du site. */
function candidats(chemin) {
  if (chemin === '' || chemin.endsWith('/')) return [`${chemin}index.html`, `${chemin}index.htm`];
  if (/\.[a-z0-9]+$/i.test(chemin)) return [chemin];
  return [`${chemin}.html`, `${chemin}/index.html`, `${chemin}.htm`, chemin];
}

export function horsIndex(page) {
  return /noindex/i.test(page.robots ?? page.un('meta[name="robots" i]')?.getAttribute('content') ?? '') || /^(?:404|403|500)\.html?$/i.test(path.posix.basename(page.fichier));
}

/** Code de langue accepté par Google dans hreflang : « fr », « fr-BE », « zh-Hant-TW » ou « x-default ». */
export function hreflangValide(code) {
  if (code === 'x-default') return true;
  if (!/^[a-z]{2,3}(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?$/i.test(code)) return false;
  try {
    Intl.getCanonicalLocales(code);
    return true;
  } catch {
    return false;
  }
}

/** Date <lastmod> au format W3C accepté par Google : 2026-12-10, 2026-12-10T08:30:00+01:00… */
export function dateDePlanValide(texte) {
  const m = /^(\d{4})(?:-(\d{2})(?:-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?)?)?$/.exec(texte);
  if (!m) return false;
  const [, , mois = '01', jour = '01', heure = '00', minute = '00', seconde = '00'] = m;
  return +mois >= 1 && +mois <= 12 && +jour >= 1 && +jour <= 31 && +heure <= 23 && +minute <= 59 && +seconde <= 59 && !Number.isNaN(Date.parse(texte.length === 4 ? `${texte}-01-01` : texte.length === 7 ? `${texte}-01` : texte));
}

/** Liens Markdown d'un fichier llms.txt : [{ adresse, ligne }] (https://llmstxt.org). */
export function liensLlms(texte) {
  const liens = [];
  const lignes = texte.split(/\r?\n/);
  for (let i = 0; i < lignes.length; i++) {
    for (const m of lignes[i].matchAll(/\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) liens.push({ adresse: m[1], ligne: i + 1 });
  }
  return liens;
}

const hoteDe = (adresse) => (/^https?:\/\/([^/?#]+)/i.exec(adresse)?.[1] ?? '').toLowerCase().replace(/^www\./, '');

/** llms.txt : un lien vers une page du site qui n'existe pas dans le dossier envoie les assistants IA sur une erreur 404. */
function controlerLlms(racine, xmlPlan, signaler) {
  const chemin = path.join(racine, 'llms.txt');
  if (!fs.existsSync(chemin)) return;
  // Domaine du site : celui du plan du site (sitemap.xml). Les autres liens sont externes, non vérifiés ici.
  const hotes = new Set(lirePlan(xmlPlan).adresses.map((a) => hoteDe(a.adresse)));
  hotes.delete('');
  for (const { adresse, ligne } of liensLlms(fs.readFileSync(chemin, 'utf8'))) {
    const absolue = /^[a-z][a-z0-9+.-]*:/i.test(adresse) || adresse.startsWith('//');
    if (absolue ? !hotes.has(hoteDe(adresse)) : adresse.startsWith('#')) continue;
    const trouve = candidats(cheminDansLeSite(absolue ? adresse : `/${adresse.replace(/^\.?\//, '')}`)).some((c) => {
      const fichier = path.join(racine, c);
      return fs.existsSync(fichier) && fs.statSync(fichier).isFile();
    });
    if (!trouve) signaler({ regle: 'referencement/llms-lien-introuvable', niveau: 'avertissement', fichier: 'llms.txt', ligne, message: 'llms.txt cite une page qui n’existe pas dans le dossier : les assistants IA tomberont sur une erreur.', extrait: adresse, aide: 'Corriger l’adresse ou retirer la ligne. Format du fichier : https://llmstxt.org' });
  }
}

const rels = (element) => (element.getAttribute('rel') || '').toLowerCase().split(/\s+/);

// Ce que l'en-tête <head> a le droit de contenir. Tout autre élément le referme : la suite n'est plus lue comme un en-tête.
// https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata
const DANS_HEAD = new Set(['title', 'meta', 'link', 'script', 'style', 'base', 'noscript', 'template', 'noframes', 'basefont', 'bgsound']);

const HORS_BLANCS = /[^\t\n\f\r ]/; // l'espace insécable et la marque d'ordre des octets (BOM) comptent comme du texte

/** Ce que Google aurait lu dans cette balise d'en-tête, ou rien si elle ne change pas ses résultats. */
function utileAGoogle(e) {
  const nom = e.rawTagName.toLowerCase();
  if (nom === 'title') return 'le titre';
  if (nom === 'meta') return { description: 'la description', robots: 'la consigne robots', googlebot: 'la consigne robots' }[(e.getAttribute('name') || '').trim().toLowerCase()];
  if (nom === 'link') return rels(e).includes('canonical') ? 'l’adresse canonique' : rels(e).includes('alternate') && e.getAttribute('hreflang') ? 'les versions dans d’autres langues' : undefined;
  return undefined;
}

/** Une image, un cadre ou du texte égaré avant les balises utiles à Google. */
function enteteCoupe(page, signaler) {
  // Une image, un cadre ou du texte égaré dans <head> : le navigateur et Google considèrent que l'en-tête s'arrête là.
  const noeuds = page.un('head')?.childNodes || [];
  const corps = noeuds.findIndex((n) => n.nodeType === 1 && n.rawTagName.toLowerCase() === 'body');
  const entete = corps < 0 ? noeuds : noeuds.slice(0, corps);
  const intrus = entete.findIndex((n) => (n.nodeType === 1 ? !DANS_HEAD.has(n.rawTagName.toLowerCase()) : n.nodeType === 3 && HORS_BLANCS.test(n.rawText)));
  // Du texte avant même <head> : l'en-tête entier est perdu. La marque d'ordre des octets (BOM) est permise au tout début du fichier.
  const debut = page.html.search(/<head[\s>]/i);
  const avant = debut < 0 || debut > 5000 ? '' : page.html.slice(0, debut).replace(/^\uFEFF/, '').replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1\s*>|<[^>]*>/gi, ' ');
  const perduAvant = HORS_BLANCS.test(avant) ? [...new Set(entete.filter((n) => n.nodeType === 1).map(utileAGoogle).filter(Boolean))] : [];
  if (perduAvant.length) {
    const visible = avant.replace(/[\s\u200B\uFEFF]+/g, ' ').trim();
    signaler({ regle: 'referencement/entete-coupe', niveau: 'avertissement', ligne: 1, message: `${visible ? 'Du texte' : 'Un caractère invisible'} se trouve avant <head> : Google ignore ce qui suit, dont ${perduAvant.join(', ')}.`, extrait: visible.slice(0, 60), aide: visible ? 'Le retirer. https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata' : 'Souvent une marque d’ordre des octets (BOM) ajoutée par l’éditeur de texte : enregistrer les fichiers en « UTF-8 sans BOM ».' });
    return;
  }
  const perdu = intrus < 0 ? [] : [...new Set(entete.slice(intrus + 1).filter((n) => n.nodeType === 1).map(utileAGoogle).filter(Boolean))];
  if (perdu.length) {
    const noeud = entete[intrus];
    const texte = noeud.nodeType === 3 ? noeud.rawText : '';
    const visible = texte.replace(/[\s\u200B\uFEFF]+/g, ' ').trim();
    const quoi = !texte ? `La balise <${noeud.rawTagName.toLowerCase()}> n’a` : visible ? 'Ce texte n’a' : 'Un caractère invisible n’a';
    signaler({ regle: 'referencement/entete-coupe', niveau: 'avertissement', ...(texte ? page.ou(noeud, texte, texte.search(HORS_BLANCS)) : { ligne: page.ligne(noeud) }), message: `${quoi} pas sa place dans <head> : Google ignore ce qui suit, dont ${perdu.join(', ')}.`, extrait: texte ? visible.slice(0, 60) : `<${noeud.rawTagName.toLowerCase()}>`, aide: 'Le déplacer dans <body>, ou le retirer. https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata' });
  }
}

export default {
  nom: 'referencement',
  page(page, signaler) {
    enteteCoupe(page, signaler);
    // Adresse canonique : une seule, complète (https://…). Plusieurs adresses différentes : Google les ignore toutes.
    // La même adresse écrite deux fois (thème + extension WordPress) ne se contredit pas : rien à signaler, comme dans Lighthouse.
    const toutes = page.tous('link[rel]').filter((l) => rels(l).includes('canonical'));
    const cle = (l) => (l.getAttribute('href') || '').trim().replace(/^(https?:\/\/[^/?#]+)$/i, '$1/');
    const canoniques = toutes.filter((l, i) => toutes.findIndex((autre) => cle(autre) === cle(l)) === i);
    for (const lien of canoniques.slice(1)) {
      signaler({ regle: 'referencement/canonique-multiple', niveau: 'avertissement', ligne: page.ligne(lien), message: 'Plusieurs adresses canoniques différentes dans la page : Google les ignore toutes.', extrait: lien.getAttribute('href') || '', aide: 'Garder une seule balise <link rel="canonical">. https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls' });
    }
    if (canoniques.length === 1) {
      const adresse = (canoniques[0].getAttribute('href') || '').trim();
      if (!/^https?:\/\/[^/\s]+/i.test(adresse)) {
        signaler({ regle: 'referencement/canonique-invalide', niveau: 'avertissement', ligne: page.ligne(canoniques[0]), message: adresse ? 'Adresse canonique incomplète : elle doit commencer par https://.' : 'Adresse canonique vide.', extrait: adresse, aide: 'Écrire l’adresse complète de la page, par exemple https://www.exemple.fr/contact/.' });
      }
    }
    // Données structurées : un JSON illisible est ignoré en entier par Google (pas d’étoiles, pas de fiche).
    for (const script of page.tous('script[type]')) {
      if (!/^application\/ld\+json$/i.test((script.getAttribute('type') || '').trim())) continue;
      const contenu = script.rawText.trim();
      if (!contenu) continue;
      try {
        JSON.parse(contenu);
      } catch (erreur) {
        signaler({ regle: 'referencement/donnees-structurees-illisibles', niveau: 'avertissement', ligne: page.ligne(script), message: 'Données structurées (JSON-LD) illisibles : Google les ignore.', extrait: String(erreur.message).slice(0, 90), aide: 'Vérifier les virgules, guillemets et accolades. Outil officiel : https://search.google.com/test/rich-results' });
      }
    }
    // Versions dans d’autres langues : code de langue valide (« en-GB » et non « en_GB » ou « uk »).
    for (const lien of page.tous('link[hreflang]')) {
      if (!rels(lien).includes('alternate')) continue;
      const code = (lien.getAttribute('hreflang') || '').trim();
      if (!hreflangValide(code)) {
        signaler({ regle: 'referencement/hreflang-invalide', niveau: 'avertissement', ligne: page.ligne(lien), message: `Code de langue hreflang invalide : « ${code} ».`, extrait: code, aide: 'Langue en deux lettres, puis le pays si besoin : fr, fr-BE, en-GB, ou x-default. https://developers.google.com/search/docs/specialty/international/localized-versions' });
      }
    }
  },

  site(pages, signaler, contexte) {
    if (!contexte.racine) return;
    const chemin = path.join(contexte.racine, 'robots.txt');
    const ligne = fs.existsSync(chemin) ? robotsBloqueTout(fs.readFileSync(chemin, 'utf8')) : 0;
    if (ligne) {
      signaler({ regle: 'referencement/robots-bloque-tout', niveau: 'alerte', fichier: 'robots.txt', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /', aide: 'Utile pendant la construction, à retirer avant la mise en ligne : sinon Google n’affichera pas le site.' });
    }

    const cheminPlan = path.join(contexte.racine, 'sitemap.xml');
    controlerLlms(contexte.racine, fs.existsSync(cheminPlan) ? fs.readFileSync(cheminPlan, 'utf8') : '', signaler);
    if (!fs.existsSync(cheminPlan)) {
      if (pages.length > 1) {
        signaler({ regle: 'referencement/plan-absent', niveau: 'info', fichier: 'sitemap.xml', ligne: 1, message: 'Pas de plan du site (sitemap.xml) à la racine.', aide: 'Il aide les moteurs de recherche à trouver toutes les pages. À déclarer ensuite dans robots.txt : « Sitemap: https://…/sitemap.xml ».' });
      }
      return;
    }
    const xml = fs.readFileSync(cheminPlan, 'utf8');
    const plan = lirePlan(xml);
    // Dates <lastmod> : Google ignore une date mal écrite ou dans le futur (rapport « Sitemaps » de la Search Console).
    const demain = Date.now() + 24 * 3600 * 1000;
    for (const m of xml.matchAll(/<lastmod>\s*([^<]*?)\s*<\/lastmod>/gi)) {
      const ligne = xml.slice(0, m.index).split('\n').length;
      if (!dateDePlanValide(m[1])) {
        signaler({ regle: 'referencement/plan-date-invalide', niveau: 'avertissement', fichier: 'sitemap.xml', ligne, message: 'Date <lastmod> mal écrite : Google l’ignore.', extrait: m[1], aide: 'Format attendu : 2026-12-10 ou 2026-12-10T08:30:00+01:00. https://www.sitemaps.org/protocol.html#lastmoddef' });
      } else if (Date.parse(m[1]) > demain) {
        signaler({ regle: 'referencement/plan-date-future', niveau: 'avertissement', fichier: 'sitemap.xml', ligne, message: 'Date <lastmod> dans le futur : Google l’ignore.', extrait: m[1], aide: 'Indiquer la date de la dernière vraie modification de la page.' });
      }
    }
    if (plan.index) return; // plan de plans : les pages sont dans d'autres fichiers
    const citees = new Set();
    const pageDe = new Map(pages.map((p) => [p.fichier, p]));
    for (const { adresse, ligne: ligneAdresse } of plan.adresses) {
      const trouve = candidats(cheminDansLeSite(adresse)).find((c) => {
        const fichier = path.join(contexte.racine, c);
        return fs.existsSync(fichier) && fs.statSync(fichier).isFile();
      });
      if (trouve) {
        citees.add(trouve);
        const page = pageDe.get(trouve);
        if (page && /noindex/i.test(page.robots ?? '')) {
          signaler({ regle: 'referencement/plan-page-noindex', niveau: 'avertissement', fichier: 'sitemap.xml', ligne: ligneAdresse, message: 'Le plan du site cite une page marquée « noindex » : Google reçoit deux consignes contraires.', extrait: adresse, aide: 'Retirer la page du plan du site, ou retirer le noindex si elle doit être référencée.' });
        }
      }
      else signaler({ regle: 'referencement/plan-page-introuvable', niveau: 'avertissement', fichier: 'sitemap.xml', ligne: ligneAdresse, message: 'Le plan du site cite une page qui n’existe pas dans le dossier.', extrait: adresse });
    }
    for (const page of pages) {
      if (citees.has(page.fichier) || horsIndex(page)) continue;
      signaler({ regle: 'referencement/plan-page-oubliee', niveau: 'info', fichier: page.fichier, ligne: 1, message: 'Cette page n’est pas citée dans le plan du site (sitemap.xml).', aide: 'L’ajouter au plan, ou lui mettre <meta name="robots" content="noindex"> si elle ne doit pas être référencée.' });
    }
  },
};

// Référencement : robots.txt qui cache tout le site, plan du site (sitemap.xml) faux ou incomplet.
import fs from 'node:fs';
import path from 'node:path';
import he from 'he';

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
    adresses.push({ adresse: he.decode(m[1]), ligne: xml.slice(0, m.index).split('\n').length });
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
  return /noindex/i.test(page.robots ?? page.un('meta[name="robots"]')?.getAttribute('content') ?? '') || /^(?:404|403|500)\.html?$/i.test(path.posix.basename(page.fichier));
}

export default {
  nom: 'referencement',
  site(pages, signaler, contexte) {
    if (!contexte.racine) return;
    const chemin = path.join(contexte.racine, 'robots.txt');
    const ligne = fs.existsSync(chemin) ? robotsBloqueTout(fs.readFileSync(chemin, 'utf8')) : 0;
    if (ligne) {
      signaler({ regle: 'referencement/robots-bloque-tout', niveau: 'alerte', fichier: 'robots.txt', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /', aide: 'Utile pendant la construction, à retirer avant la mise en ligne : sinon Google n’affichera pas le site.' });
    }

    const cheminPlan = path.join(contexte.racine, 'sitemap.xml');
    if (!fs.existsSync(cheminPlan)) {
      if (pages.length > 1) {
        signaler({ regle: 'referencement/plan-absent', niveau: 'info', fichier: 'sitemap.xml', ligne: 1, message: 'Pas de plan du site (sitemap.xml) à la racine.', aide: 'Il aide les moteurs de recherche à trouver toutes les pages. À déclarer ensuite dans robots.txt : « Sitemap: https://…/sitemap.xml ».' });
      }
      return;
    }
    const plan = lirePlan(fs.readFileSync(cheminPlan, 'utf8'));
    if (plan.index) return; // plan de plans : les pages sont dans d'autres fichiers
    const citees = new Set();
    for (const { adresse, ligne: ligneAdresse } of plan.adresses) {
      const trouve = candidats(cheminDansLeSite(adresse)).find((c) => {
        const fichier = path.join(contexte.racine, c);
        return fs.existsSync(fichier) && fs.statSync(fichier).isFile();
      });
      if (trouve) citees.add(trouve);
      else signaler({ regle: 'referencement/plan-page-introuvable', niveau: 'avertissement', fichier: 'sitemap.xml', ligne: ligneAdresse, message: 'Le plan du site cite une page qui n’existe pas dans le dossier.', extrait: adresse });
    }
    for (const page of pages) {
      if (citees.has(page.fichier) || horsIndex(page)) continue;
      signaler({ regle: 'referencement/plan-page-oubliee', niveau: 'info', fichier: page.fichier, ligne: 1, message: 'Cette page n’est pas citée dans le plan du site (sitemap.xml).', aide: 'L’ajouter au plan, ou lui mettre <meta name="robots" content="noindex"> si elle ne doit pas être référencée.' });
    }
  },
};

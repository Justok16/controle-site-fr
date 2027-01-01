// Gabarit commun à toutes les pages du site : en-tête, menu, pied de page, données structurées.
// Une correction ici vaut pour toutes les pages.
import { parse } from 'node-html-parser';
import { PREUVE_GOOGLE, SITE, adressePublique as adresse } from '../src/adresse.js';
import { OUTILS, aLireEnsuite, dessinDe } from './guides.js';
import { vignette } from './vignettes.js';

export { SITE };
export const DEPOT = 'https://github.com/Justok16/controle-site-fr';
export const EDITEUR = { '@type': 'Organization', '@id': 'https://dig16.fr/#organisation', name: 'DIG16', url: 'https://dig16.fr/' };

const MENU = {
  fr: [['./', 'Contrôler un site'], ['Outils', [...OUTILS.map((o) => [o.page, o.nom]), ['assistants-ia.html', 'Depuis Claude, ChatGPT ou Mistral']]], ['guides.html', 'Guides'], ['regles.html', 'Les contrôles'], ['etude-sites-artisans.html', 'L’étude']],
  en: [['en/', 'Overview'], ['en/rules.html', 'Rules'], ['en/study.html', 'Study'], ['en/french-legal-notice.html', 'Legal notice'], ['en/eu-withdrawal-button-checker.html', 'Withdrawal button']],
};

export const echapper = (t) => String(t).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const JOUR = { fr: new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), en: new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) };
export const enClair = (date, langue = 'fr') => JOUR[langue].format(new Date(`${date}T00:00:00Z`)).replace(langue === 'fr' ? /^1 / : /$^/, '1er ').replace(/ /g, '\u00a0');
/** Le texte d'un morceau de page, sans ses balises. Les entités (&nbsp;…) restent telles quelles. */
export const sansBalises = (html) => parse(html).rawText;
/** Un texte à chercher tel quel dans une expression régulière. */
export const motifExact = (texte) => texte.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
export const pourCent = (n, total) => Math.round((100 * n) / total);
export const nombre = (n, langue = 'fr') => (langue === 'en' ? n.toLocaleString('en-GB') : n.toLocaleString('fr-FR').replace(/\s/g, '\u202f'));

/** Une commande ne se coupe jamais au milieu d'un nom (« controle-site- / fr ») ; une adresse, après « https:// ». */
const commandesEntieres = (html) => html.replace(/(<div class="commande[^>]*><pre[^>]*><code>)([\s\S]*?)(<\/code>)/g, (_, debut, code, fin) => debut + code.replace(/[^\s<>&;]*-[^\s<>&;]*/g, (mot) => `<span>${mot.replace(/(https:\/\/|\.app\/)(?=.)/g, '$1</span><wbr><span>')}</span>`) + fin);

/** Le nom de l'outil n'a pas d'accent (npm n'en veut pas) : le crayon rouge le remet. */
export const LOGO = '<span class="logo">contr<span class="logo-o">o<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 10.5 9.6 2 18 10"/></svg></span>le-site-fr</span>';

export function gabarit(page, infos) {
  const { chemin, corps, titre, description, h1, chapo, publie, modifie, type = 'Article', langue = 'fr', scripts = [], sansIndex, bandeau, traductions, schemas = [], classe = '' } = page;
  const profondeur = chemin.split('/').length - 1;
  // La page 404 s'affiche à n'importe quelle adresse : ses liens partent de la racine du site.
  const racine = page.racine ?? '../'.repeat(profondeur);
  const lien = (cible) => (cible === './' ? racine || './' : racine + cible);
  const url = adresse(chemin);
  const accueil = chemin === 'index.html' || chemin === 'en/index.html';
  const fr = langue === 'fr';
  const image = `${SITE}apercus/${chemin.replace(/\.html$/, '').replace(/\//g, '-')}.png`;
  const fil = [{ nom: fr ? 'Accueil' : 'Home', url: fr ? SITE : `${SITE}en/` }, { nom: page.nomCourt || sansBalises(h1), url }];
  const graphe = [];
  if (type === 'Article') graphe.push({ '@type': 'Article', '@id': `${url}#article`, headline: titre, description, inLanguage: langue, datePublished: publie, dateModified: modifie, author: EDITEUR, publisher: EDITEUR, mainEntityOfPage: url, image, isPartOf: { '@id': `${SITE}#site` } });
  if (accueil) graphe.push({ '@type': 'WebSite', '@id': `${SITE}#site`, name: 'controle-site-fr', alternateName: ['Contrôle site FR', 'contrôle-site-fr'], url: SITE, inLanguage: ['fr', 'en'], publisher: EDITEUR });
  if (!accueil && !sansIndex) graphe.push({ '@type': 'BreadcrumbList', itemListElement: fil.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.nom, item: f.url })) });
  graphe.push(...schemas);
  const langues = traductions && !sansIndex ? [['fr', traductions.fr], ['en', traductions.en], ['x-default', traductions.defaut || traductions.fr]].map(([l, c]) => `<link rel="alternate" hreflang="${l}" href="${adresse(c)}">`).join('\n') + '\n' : '';
  const autreLangue = fr ? { href: traductions ? lien(traductions.en.replace(/index\.html$/, '')) : lien('en/'), hreflang: 'en', nom: 'English' } : { href: traductions && traductions.fr !== 'index.html' ? lien(traductions.fr) : racine, hreflang: 'fr', nom: 'Français' };
  const dessin = dessinDe(chemin);
  const actif = (cible) => adresse(cible === './' ? 'index.html' : cible) === url;
  const entree = ([c, n]) => `<li><a href="${lien(c)}"${actif(c === 'en/' ? 'en/index.html' : c) ? ' aria-current="page"' : ''}>${n}</a></li>`;

  // email_off : sinon Cloudflare remplace les adresses e-mail des modèles à recopier par « [email protected] ».
  return `<!doctype html>
<html lang="${langue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${chemin === 'index.html' ? `<meta name="google-site-verification" content="${PREUVE_GOOGLE}">\n` : ''}<title>${echapper(titre)}</title>
<meta name="description" content="${echapper(description)}">
${sansIndex ? '<meta name="robots" content="noindex">\n' : `<link rel="canonical" href="${url}">\n<meta name="robots" content="max-snippet:-1, max-image-preview:large, max-video-preview:-1">\n`}${langues}<meta property="og:title" content="${echapper(titre)}">
<meta property="og:description" content="${echapper(description)}">
<meta property="og:type" content="${type === 'Article' ? 'article' : 'website'}">
<meta property="og:site_name" content="controle-site-fr">
<meta property="og:locale" content="${fr ? 'fr_FR' : 'en_GB'}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${echapper(sansBalises(h1))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b45a0">
<link rel="icon" href="${racine}icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${racine}icone-180.png">
<link rel="preload" href="${racine}polices/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${racine}polices/atkinson-lisse.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${racine}style.css?v=${infos.empreintes['style.css']}">
${graphe.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graphe }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="${bandeau ? 'accueil' : 'interieure'}${classe ? ` ${classe}` : ''}">
<!--email_off-->
<a class="evitement" href="#contenu">${fr ? 'Aller au contenu' : 'Skip to content'}</a>
<header class="bandeau">
  <div class="cadre barre">
    <a class="marque" href="${fr ? lien('./') : lien('en/')}" aria-label="controle-site-fr, ${fr ? 'accueil' : 'home'}">${LOGO}</a>
    <button type="button" class="bouton-menu" id="bouton-menu" aria-expanded="false" aria-controls="menu">Menu</button>
    <nav id="menu" class="menu" aria-label="${fr ? 'Menu principal' : 'Main menu'}">
      <ul>
        ${MENU[langue].map(([c, n]) => (Array.isArray(n)
    ? `<li class="tiroir"><details><summary${n.some(([p]) => actif(p)) ? ' class="ici"' : ''}>${c}</summary><ul>${n.map(entree).join('')}</ul></details></li>`
    : entree([c, n]))).join('\n        ')}
        <li class="langue"><a href="${autreLangue.href}" hreflang="${autreLangue.hreflang}" lang="${autreLangue.hreflang}">${autreLangue.nom}</a></li>
      </ul>
    </nav>
  </div>
${bandeau || `  <div class="cadre titre-page${dessin ? ' avec-dessin' : ''}">
    ${sansIndex ? '' : `<nav class="fil" aria-label="${fr ? 'Fil d’Ariane' : 'Breadcrumb'}"><a href="${fr ? lien('./') : lien('en/')}">${fil[0].nom}</a> <span aria-hidden="true">/</span> <span aria-current="page">${page.nomCourt || h1}</span></nav>`}
    <h1>${h1.replace(/\u202f/g, '\u00a0')}</h1>
    ${chapo ? `<p class="chapo">${chapo}</p>` : ''}
    ${page.entete || ''}
    ${dessin ? vignette(dessin, 'grande') : ''}
  </div>`}
</header>
<main id="contenu">
${commandesEntieres(corps).replace(/<pre>/g, '<pre tabindex="0">').replace(/<div class="defile">/g, '<div class="defile" tabindex="0">')}
${fr ? aLireEnsuite(chemin) : ''}
</main>
<footer class="pied">
  <div class="cadre pied-grille">
    <div class="pied-marque">
      <a class="marque" href="${fr ? lien('./') : lien('en/')}" aria-label="controle-site-fr, ${fr ? 'accueil' : 'home'}">${LOGO}</a>
      <p>${fr ? `Logiciel libre (licence MIT), version ${infos.version}. Aucun cookie, aucune mesure d’audience, aucun compte.` : `Open source (MIT licence), version ${infos.version}. No cookies, no analytics, no account.`}</p>
      <p>${fr ? 'Publié par <a href="https://dig16.fr/">DIG16, création de sites internet pour artisans en Charente</a>.' : 'Published by <a href="https://dig16.fr/" hreflang="fr">DIG16</a>, a web studio for tradespeople in Charente, France.'}</p>
    </div>
    ${(fr ? [
      ['Outils', [['./', 'Contrôler un site'], ...OUTILS.map((o) => [o.page, o.nom]), ['assistants-ia.html', 'Depuis Claude ou ChatGPT']]],
      ['Guides', [['checklist-mise-en-ligne.html', 'Liste avant mise en ligne'], ['mentions-legales-obligatoires.html', 'Mentions légales obligatoires'], ['exemples-mentions-legales.html', 'Exemples de mentions légales'], ['adresse-hebergeur-mentions-legales.html', 'Adresse de l’hébergeur'], ['mention-rgpd-formulaire-contact.html', 'Phrase RGPD d’un formulaire'], ['bandeau-cookies-obligatoire.html', 'Bandeau cookies'], ['texte-alternatif-image.html', 'Texte alternatif'], ['espace-insecable.html', 'Espace insécable'], ['outils-gratuits-tester-site.html', 'Outils gratuits de test'], ['verifier-code-html.html', 'Vérifier son code HTML']]],
      ['Projet', [['regles.html', `Les ${infos.nbControles} contrôles`], ['etude-sites-artisans.html', 'L’étude 2026'], ['controler-site-ligne-de-commande.html', 'Ligne de commande'], [DEPOT, 'Code source'], ['https://www.npmjs.com/package/controle-site-fr', 'Paquet npm'], [`${DEPOT}/issues`, 'Signaler une erreur'], ['mentions-legales.html', 'Mentions légales']]],
    ] : [
      ['Tool', [['en/', 'Overview'], ['en/rules.html', `All ${infos.nbControles} checks`], ['en/study.html', '2026 study'], ['en/french-legal-notice.html', 'French legal notice'], ['en/eu-withdrawal-button-checker.html', 'EU withdrawal button'], ['assistants-ia.html', 'AI assistants (MCP), in French']]],
      ['Project', [[DEPOT, 'Source code'], ['https://www.npmjs.com/package/controle-site-fr', 'npm package'], [`${DEPOT}/issues`, 'Report a false positive']]],
    ]).map(([nom, liens]) => `<nav aria-label="${nom}"><h2>${nom}</h2><ul>${liens.map(([c, n]) => `<li><a href="${/^https:/.test(c) ? c : lien(c)}">${n}</a></li>`).join('')}</ul></nav>`).join('\n    ')}
  </div>
</footer>
${['site.js', ...scripts].map((s) => `<script src="${racine}${s}?v=${infos.empreintes[s]}"${page.moteur && s !== 'site.js' ? ` data-moteur="${racine}${page.moteur}?v=${infos.empreintes[page.moteur]}"` : ''} defer></script>`).join('\n')}
<!--/email_off-->
</body>
</html>
`;
}

/** Sommaire d'un article, tiré de ses titres <h2>. Les titres sans id en reçoivent un. */
export function avecSommaire(corps) {
  const titres = [];
  const html = corps.replace(/<h2(?: id="([^"]+)")?>([\s\S]*?)<\/h2>/g, (_, id, texte) => {
    const nu = sansBalises(texte).replace(/&nbsp;/g, ' ');
    const cle = id || nu.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '');
    titres.push([cle, texte]);
    return `<h2 id="${cle}">${texte}</h2>`;
  });
  return { html, titres };
}

/** Le sommaire : ouvert à côté du texte sur ordinateur, replié au-dessus sur téléphone. */
export const sommaire = (titres, langue = 'fr') => `<nav class="sommaire" aria-label="${langue === 'fr' ? 'Sommaire' : 'Contents'}"><details><summary>${langue === 'fr' ? 'Sur cette page' : 'On this page'}</summary><ol>${titres.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></details></nav>`;

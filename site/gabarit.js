// Gabarit commun à toutes les pages du site : en-tête, menu, pied de page, données structurées.
// Une correction ici vaut pour toutes les pages.
import { parse } from 'node-html-parser';
import { DEPOT, PREUVE_GOOGLE, SITE, adressePublique as adresse } from '../src/adresse.js';
import { OUTILS, aLireEnsuite, dessinDe } from './guides.js';
import { LANGUES, tiroirDesLangues } from './langues.js';
import { FIL } from './nouveautes.js';
import { vignette } from './vignettes.js';

export { DEPOT, SITE };
export const EDITEUR = { '@type': 'Organization', '@id': 'https://dig16.fr/#organisation', name: 'DIG16', url: 'https://dig16.fr/' };

const MENU = {
  fr: [['./', 'Contrôler un site'], ['Outils', [...OUTILS.map((o) => [o.page, o.nom]), ['assistants-ia.html', 'Depuis Claude, ChatGPT ou Mistral']]], ['guides.html', 'Guides'], ['regles.html', 'Les contrôles'], ['etude-sites-artisans.html', 'L’étude'], [DEPOT, 'GitHub']],
  en: [['en/', 'Overview'], ['en/rules.html', 'Rules'], ['en/study.html', 'Study'], ['en/french-legal-notice.html', 'Legal notice'], ['en/eu-withdrawal-button-checker.html', 'Withdrawal button'], [DEPOT, 'GitHub']],
  es: [['es/boton-de-desistimiento.html', 'Comprobar mi tienda'], ['#copiar', 'Textos para copiar'], ['#quien', 'Quién está obligado'], ['#preguntas', 'Preguntas']],
  de: [['de/widerrufsbutton-pruefen.html', 'Shop prüfen'], ['#muster', 'Mustertexte'], ['#wer', 'Wer braucht ihn?'], ['#fragen', 'Fragen']],
};

export const echapper = (t) => String(t).replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const JOUR = Object.fromEntries(Object.entries(LANGUES).map(([l, { locale }]) => [l, new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })]));
export const enClair = (date, langue = 'fr') => JOUR[langue].format(new Date(`${date}T00:00:00Z`)).replace(langue === 'fr' ? /^1 / : /$^/, '1er ').replace(/ /g, '\u00a0');
/** Le texte d'un morceau de page, sans ses balises. Les entités (&nbsp;…) restent telles quelles. */
export const sansBalises = (html) => parse(html).rawText;
/** Un texte à chercher tel quel dans une expression régulière. */
export const motifExact = (texte) => texte.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
export const pourCent = (n, total) => Math.round((100 * n) / total);
export const nombre = (n, langue = 'fr') => n.toLocaleString(LANGUES[langue].locale).replace(/\s/g, '\u202f');

/** Une commande ne se coupe jamais au milieu d'un nom (« controle-site- / fr ») ; une adresse, après « https:// ». */
const commandesEntieres = (html) => html.replace(/(<div class="commande[^>]*><pre[^>]*><code>)([\s\S]*?)(<\/code>)/g, (_, debut, code, fin) => debut + code.replace(/[^\s<>&;]*-[^\s<>&;]*/g, (mot) => `<span>${mot.replace(/(https:\/\/|\.app\/)(?=.)/g, '$1</span><wbr><span>')}</span>`) + fin);

/** Le nom de l'outil n'a pas d'accent (npm n'en veut pas) : le crayon rouge le remet. */
export const LOGO = '<span class="logo">contr<span class="logo-o">o<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M2 10.5 9.6 2 18 10"/></svg></span>le-site-fr</span>';

export function gabarit(page, infos) {
  const { chemin, corps, titre, description, h1, chapo, publie, modifie, type = 'Article', langue = 'fr', scripts = [], sansIndex, bandeau, traductions, schemas = [], classe = '' } = page;
  const profondeur = chemin.split('/').length - 1;
  // La page 404 s'affiche à n'importe quelle adresse : ses liens partent de la racine du site.
  const racine = page.racine ?? '../'.repeat(profondeur);
  const lien = (cible) => (cible === './' ? racine || './' : /^(?:#|https:)/.test(cible) ? cible : racine + cible);
  const url = adresse(chemin);
  const accueil = chemin === 'index.html' || chemin === 'en/index.html';
  const fr = langue === 'fr';
  const mots = LANGUES[langue];
  // L'outil n'a d'accueil qu'en français et en anglais : ailleurs, le logo mène à l'accueil anglais, et le dit.
  const maison = fr ? './' : 'en/';
  const ailleurs = fr || langue === 'en' ? '' : ' hreflang="en"';
  const image = `${SITE}apercus/${chemin.replace(/\.html$/, '').replace(/\//g, '-')}.png`;
  const fil = [{ nom: mots.accueil, url: fr ? SITE : `${SITE}en/` }, { nom: page.nomCourt || sansBalises(h1), url }];
  const graphe = [];
  if (type === 'Article') graphe.push({ '@type': 'Article', '@id': `${url}#article`, headline: titre, description, inLanguage: langue, datePublished: publie, dateModified: modifie, author: EDITEUR, publisher: EDITEUR, mainEntityOfPage: url, image, isPartOf: { '@id': `${SITE}#site` } });
  if (accueil) graphe.push({ '@type': 'WebSite', '@id': `${SITE}#site`, name: 'controle-site-fr', alternateName: ['Contrôle site FR', 'contrôle-site-fr'], url: SITE, inLanguage: ['fr', 'en'], publisher: EDITEUR });
  if (!accueil && !sansIndex) graphe.push({ '@type': 'BreadcrumbList', itemListElement: fil.map((f, i) => ({ '@type': 'ListItem', position: i + 1, name: f.nom, item: f.url })) });
  graphe.push(...schemas);
  const versions = Object.keys(LANGUES).filter((l) => traductions?.[l]);
  const langues = traductions && !sansIndex ? [...versions.map((l) => [l, traductions[l]]), ['x-default', traductions.defaut || traductions.fr]].map(([l, c]) => `<link rel="alternate" hreflang="${l}" href="${adresse(c)}">`).join('\n') + '\n' : '';
  // Deux langues : un lien vers l'autre. Davantage : un tiroir.
  const autres = (versions.length ? versions : ['fr', 'en']).filter((l) => l !== langue).map((l) => ({ code: l, nom: LANGUES[l].nom, href: lien((traductions?.[l] || (l === 'fr' ? './' : 'en/')).replace(/index\.html$/, '') || './') }));
  const dessin = dessinDe(chemin);
  const actif = (cible) => !/#|^https:/.test(cible) && adresse(cible === './' ? 'index.html' : cible) === url;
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
<meta property="og:locale" content="${mots.locale.replace('-', '_')}">${versions.filter((l) => l !== langue).map((l) => `\n<meta property="og:locale:alternate" content="${LANGUES[l].locale.replace('-', '_')}">`).join('')}
<meta property="og:url" content="${url}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${echapper(sansBalises(page.h1Partage || h1))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b45a0">
<link rel="icon" href="${racine}icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${racine}icone-180.png">
<link rel="preload" href="${racine}polices/bricolage.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${racine}polices/atkinson-lisse.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${racine}style.css?v=${infos.empreintes['style.css']}">
${fr && !sansIndex ? `<link rel="alternate" type="application/atom+xml" title="Nouveautés" href="${SITE}${FIL}">\n` : ''}${graphe.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graphe }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="${bandeau ? 'accueil' : 'interieure'}${classe ? ` ${classe}` : ''}">
<!--email_off-->
<a class="evitement" href="#contenu">${mots.evitement}</a>
<header class="bandeau">
  <div class="cadre barre">
    <a class="marque" href="${lien(maison)}"${ailleurs} aria-label="controle-site-fr, ${mots.versAccueil}">${LOGO}</a>
    <button type="button" class="bouton-menu" id="bouton-menu" aria-expanded="false" aria-controls="menu">${mots.menu}</button>
    <nav id="menu" class="menu" aria-label="${mots.menuPrincipal}">
      <ul>
        ${MENU[langue].map(([c, n]) => (Array.isArray(n)
    ? `<li class="tiroir"><details><summary${n.some(([p]) => actif(p)) ? ' class="ici"' : ''}>${c}</summary><ul>${n.map(entree).join('')}</ul></details></li>`
    : entree([c, n]))).join('\n        ')}
        ${tiroirDesLangues(langue, autres)}
      </ul>
    </nav>
  </div>
${bandeau || `  <div class="cadre titre-page${dessin ? ' avec-dessin' : ''}">
    ${sansIndex ? '' : `<nav class="fil" aria-label="${mots.ariane}"><a href="${lien(maison)}"${ailleurs}>${fil[0].nom}</a> <span aria-hidden="true">/</span> <span aria-current="page">${page.nomCourt || h1}</span></nav>`}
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
      <a class="marque" href="${lien(maison)}"${ailleurs} aria-label="controle-site-fr, ${mots.versAccueil}">${LOGO}</a>
      <p>${mots.libre(infos.version)}</p>
      <p>${mots.editeur}</p>
    </div>
    ${({
      fr: [
      ['Outils', [['./', 'Contrôler un site'], ...OUTILS.map((o) => [o.page, o.nom]), ['assistants-ia.html', 'Depuis Claude ou ChatGPT']]],
      ['Guides', [['checklist-mise-en-ligne.html', 'Liste avant mise en ligne'], ['mentions-legales-obligatoires.html', 'Mentions légales obligatoires'], ['exemples-mentions-legales.html', 'Exemples de mentions légales'], ['adresse-hebergeur-mentions-legales.html', 'Adresse de l’hébergeur'], ['mention-rgpd-formulaire-contact.html', 'Phrase RGPD d’un formulaire'], ['bandeau-cookies-obligatoire.html', 'Bandeau cookies'], ['texte-alternatif-image.html', 'Texte alternatif'], ['espace-insecable.html', 'Espace insécable'], ['outils-gratuits-tester-site.html', 'Outils gratuits de test'], ['verifier-code-html.html', 'Vérifier son code HTML']]],
      ['Projet', [['regles.html', `Les ${infos.nbControles} contrôles`], ['etude-sites-artisans.html', 'L’étude 2026'], ['controler-site-ligne-de-commande.html', 'Ligne de commande'], ['nouveautes.html', 'Nouveautés'], ['presse.html', 'Presse et vidéo'], [DEPOT, 'Code source'], ['https://www.npmjs.com/package/controle-site-fr', 'Paquet npm'], [`${DEPOT}/issues`, 'Signaler une erreur'], ['mentions-legales.html', 'Mentions légales']]],
      ],
      en: [
      ['Tool', [['en/', 'Overview'], ['en/rules.html', `All ${infos.nbControles} checks`], ['en/study.html', '2026 study'], ['en/french-legal-notice.html', 'French legal notice'], ['en/eu-withdrawal-button-checker.html', 'EU withdrawal button'], ['assistants-ia.html', 'AI assistants (MCP), in French']]],
      ['Project', [[DEPOT, 'Source code'], ['https://www.npmjs.com/package/controle-site-fr', 'npm package'], [`${DEPOT}/issues`, 'Report a false positive']]],
      ],
    }[langue] || [[mots.outil, [...MENU[langue], ['en/eu-withdrawal-button-checker.html', mots.union]]], [mots.projet.nom, mots.projet.liens(DEPOT)]]).map(([nom, liens]) => `<nav aria-label="${nom}"><h2>${nom}</h2><ul>${liens.map(([c, n]) => `<li><a href="${/^https:/.test(c) ? c : lien(c)}">${n}</a></li>`).join('')}</ul></nav>`).join('\n    ')}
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
export const sommaire = (titres, langue = 'fr') => `<nav class="sommaire" aria-label="${LANGUES[langue].sommaire}"><details><summary>${LANGUES[langue].surCettePage}</summary><ol>${titres.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></details></nav>`;

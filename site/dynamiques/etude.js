import { SITE, EDITEUR, avecSommaire, sommaire, enClair, nombre, pourCent } from '../gabarit.js';

const barre = (p, quoi, detail = '', fort = false) => `<li${fort ? ' class="fort"' : ''}><span class="quoi">${quoi}${detail ? `<small>${detail}</small>` : ''}</span><span class="part">${p} %</span><span class="piste" aria-hidden="true"><i data-l="${p}"></i></span></li>`;

/** Les chiffres de l'étude, une ligne par mesure : la même liste sert à la page et au fichier CSV. */
export function mesures(e) {
  const s = e.sitesParRegle;
  const m = e.mentions;
  const n = e.analyses;
  return [
    ['Au moins une alerte sur la page d’accueil', n - e.alertes.sansAlerte, n, 'sites'],
    ['Aucune mention légale sur la page d’accueil (ni lien, ni texte)', m.sansTrace, n, 'sites'],
    ['Mentions légales incomplètes (au moins un des quatre éléments absent)', m.incompletes, m.pagesLues, 'pages de mentions légales'],
    ['Directeur de la publication absent des mentions légales', m.sansDirecteur, m.pagesLues, 'pages de mentions légales'],
    ['Numéro d’immatriculation absent des mentions légales', m.sansNumero, m.pagesLues, 'pages de mentions légales'],
    ['Hébergeur absent des mentions légales', m.sansHebergeur, m.pagesLues, 'pages de mentions légales'],
    ['Téléphone absent des mentions légales', m.sansTelephone, m.pagesLues, 'pages de mentions légales'],
    ['Modèle de mentions légales laissé non rempli', m.modeleNonRempli, m.pagesLues, 'pages de mentions légales'],
    ['Citation de l’ancien article 6 de la LCEN', m.citentArticle6, m.citentLaLoi, 'pages qui citent la LCEN'],
    ['Citation de l’article 1-1 de la LCEN', m.citentArticle11, m.citentLaLoi, 'pages qui citent la LCEN'],
    ['Numéro de téléphone affiché, jamais cliquable', e.telephone.nonCliquable, e.telephone.avecNumero, 'sites qui affichent un numéro'],
    ['Au moins une image sans attribut alt', e.images.sitesConcernes, n, 'sites'],
    ['Images sans attribut alt', e.images.sansAlt, e.images.total, 'images'],
    ['Espace ordinaire là où il faut une espace insécable', s['typo/espace-insecable'], n, 'sites'],
    ['Images sans dimensions (la page saute au chargement)', s['images/dimensions-absentes'], n, 'sites'],
    ['Lien qui ne mène nulle part', s['liens/vide'], n, 'sites'],
    ['Niveau de titre sauté', s['accessibilite/titre-saute'], n, 'sites'],
    ['Lien sans nom', s['liens/sans-nom'], n, 'sites'],
    ['Lien au texte trop vague', s['liens/texte-vague'], n, 'sites'],
    ['Lien-image au texte alternatif vide', s['images/alt-vide-dans-lien'], n, 'sites'],
    ['Lien en http:// au lieu de https://', s['liens/http'], n, 'sites'],
    ['Aucun titre principal h1', s['page/h1'], n, 'sites'],
    ['Champ de formulaire sans étiquette', s['formulaires/champ-sans-nom'], n, 'sites'],
    ['Zoom bloqué sur téléphone', s['accessibilite/zoom-bloque'], n, 'sites'],
    ['Aucune meta description', s['page/description'], n, 'sites'],
    ['Bouton sans nom', s['accessibilite/bouton-sans-nom'], n, 'sites'],
    ['Traceur sans outil de consentement reconnu', s['vie-privee/traceur-sans-consentement'], n, 'sites'],
    ['Page non adaptée au téléphone (balise viewport absente)', s['page/telephone'], n, 'sites'],
    ['Faux texte ou note de travail oubliés', s['brouillon/texte-oublie'], n, 'sites'],
  ].map(([mesure, nb, total, base]) => ({ mesure, nb, total, base, part: Math.round((1000 * nb) / total) / 10 }));
}

export const csv = (e) => `mesure;nombre;sur;base;part_en_pour_cent\r\n${mesures(e).map((m) => [m.mesure, m.nb, m.total, m.base, String(m.part).replace('.', ',')].join(';')).join('\r\n')}\r\n`;

const LICENCE = 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/';

export function jeuDeDonnees(e, langue, page) {
  return {
    '@type': 'Dataset', '@id': `${SITE}etude-sites-artisans.html#donnees`, name: langue === 'fr' ? `Erreurs mesurées sur ${e.analyses} sites d’entreprises RGE françaises` : `Errors measured on ${e.analyses} French RGE-certified company websites`,
    description: langue === 'fr' ? `Totaux anonymes : mentions légales, téléphone, images, accessibilité et typographie sur ${e.analyses} pages d’accueil tirées au hasard, relevées le ${enClair(e.date).replace(/\u00a0/g, ' ')}.` : `Anonymous totals: legal notices, phone numbers, images, accessibility and typography on ${e.analyses} randomly drawn home pages, collected on ${enClair(e.date, 'en').replace(/\u00a0/g, ' ')}.`,
    url: `${SITE}${page}`, creator: EDITEUR, license: LICENCE, isBasedOn: 'https://data.ademe.fr/datasets/liste-des-entreprises-rge-2', dateModified: e.corrigee, temporalCoverage: e.date, spatialCoverage: 'France', isAccessibleForFree: true, inLanguage: 'fr',
    variableMeasured: ['mentions légales', 'numéro de téléphone cliquable', 'texte alternatif des images', 'accessibilité', 'typographie'],
    distribution: { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${SITE}etude-sites-artisans.csv` },
  };
}

export default ({ etude: e, nbControles }) => {
  const { mentions: m, telephone: t, images: i, analyses: n, sitesParRegle: s } = e;
  const p = pourCent;
  const contenu = `<div class="reponse"><p>Sur ${nombre(n)} sites d’entreprises RGE tirés au hasard, <strong>${p(n - e.alertes.sansAlerte, n)} % ont au moins une erreur à corriger sans attendre</strong> sur leur page d’accueil, avec 2 alertes sur le site médian. ${p(m.sansTrace, n)} % n’y affichent aucune mention légale. Parmi les pages qui citent la loi, ${p(m.citentArticle6, m.citentLaLoi)} % citent un article remplacé en mai 2024.</p></div>

<h2>Les mentions légales citent une loi qui a changé</h2>
<p>Nous avons lu ${nombre(m.pagesLues)} pages de mentions légales. ${m.citentLaLoi} citent la loi pour la confiance dans l’économie numérique (LCEN). ${m.citentArticle6} renvoient à son <strong>ancien article 6</strong>, et <strong>aucune</strong> au bon : l’<a href="https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614">article 1-1</a>, créé par la loi SREN du 21 mai 2024 et en vigueur depuis le 23 mai 2024.</p>
<p>L’article 6 existe toujours, mais il ne parle plus que des hébergeurs et des autres intermédiaires. L’erreur ne rend pas les mentions fausses : elle montre surtout que la page a été copiée d’un vieux modèle. ${m.modeleNonRempli} pages contiennent même encore les crochets ou les « votre nom » du modèle.</p>
<h3>Ce qui manque dans les pages lues</h3>
<ul class="barres">
${barre(p(m.sansDirecteur, m.pagesLues), 'Le directeur de la publication', `${m.sansDirecteur} pages sur ${m.pagesLues}`)}
${barre(p(m.sansNumero, m.pagesLues), 'Le numéro d’immatriculation (SIREN, SIRET, RCS ou RNE)', `${m.sansNumero} pages`)}
${barre(p(m.sansHebergeur, m.pagesLues), 'L’hébergeur', `${m.sansHebergeur} pages`)}
${barre(p(m.sansTelephone, m.pagesLues), 'Le numéro de téléphone', `${m.sansTelephone} pages`)}
</ul>
<p>Au total, ${p(m.incompletes, m.pagesLues)} % des pages lues oublient au moins un de ces quatre éléments. ${m.numeroDansLaTva} autres ne donnent leur numéro d’entreprise que dans leur numéro de TVA : nous ne les avons pas comptées. Pour refaire les vôtres : le <a href="generateur-mentions-legales.html">générateur gratuit</a> et la <a href="mentions-legales-obligatoires.html">liste complète</a>.</p>

<h2>Un numéro sur trois ne s’appelle pas d’un geste</h2>
<p>${nombre(t.avecNumero)} sites affichent un numéro de téléphone sur leur page d’accueil. Sur ${t.nonCliquable} d’entre eux (${p(t.nonCliquable, t.avecNumero)} %), aucun numéro n’est cliquable : le client doit le retenir ou le recopier, alors qu’il a déjà un téléphone en main. La correction tient en une balise : <code>&lt;a href="tel:+33545000000"&gt;</code>.</p>

<h2>Les erreurs les plus fréquentes</h2>
<ul class="barres">
${barre(p(s['typo/espace-insecable'], n), 'Une espace ordinaire avant un signe double, comme « ! » ou « ? »', 'Le signe peut passer seul à la ligne sur téléphone.')}
${barre(p(s['images/dimensions-absentes'], n), 'Des images sans dimensions', 'La page saute pendant le chargement.')}
${barre(p(s['liens/vide'], n), 'Un lien qui ne mène nulle part', 'Souvent un menu ou un bouton qui dépend d’un script.')}
${barre(p(s['accessibilite/titre-saute'], n), 'Un niveau de titre sauté')}
${barre(p(s['liens/sans-nom'], n), 'Un lien sans nom', 'Un lecteur d’écran annonce « lien », sans dire lequel.')}
${barre(p(s['liens/texte-vague'], n), 'Un lien « cliquez ici » ou « en savoir plus »')}
${barre(p(s['images/alt-vide-dans-lien'], n), 'Une image-lien au texte alternatif vide')}
${barre(p(s['liens/http'], n), 'Un lien non sécurisé, en http://')}
</ul>
<p>Le détail et la correction de chacune : <a href="regles.html">les ${nbControles} contrôles expliqués</a>.</p>

<h2>Accessibilité et téléphone</h2>
<p>${p(i.sitesConcernes, n)} % des sites montrent au moins une image sans texte alternatif. À l’échelle des images, l’oubli est plus rare : ${nombre(i.sansAlt)} sur ${nombre(i.total)}, soit ${p(i.sansAlt, i.total)} %. ${p(s['formulaires/champ-sans-nom'], n)} % des sites ont un champ de formulaire sans étiquette, et ${p(s['accessibilite/zoom-bloque'], n)} % interdisent d’agrandir le texte sur téléphone. Et le vôtre ? <a href="tester-accessibilite-site.html">Testez son accessibilité</a>.</p>
<p>La bonne nouvelle : ${100 - p(s['page/telephone'], n)} % des sites déclarent un affichage adapté au téléphone.</p>

<h2>Cookies : une mesure prudente</h2>
<p>Sur ${p(s['vie-privee/traceur-sans-consentement'], n)} % des sites, la page appelle un service comme Google Analytics, le pixel Meta ou une vidéo YouTube, sans outil de consentement que nous sachions reconnaître. Un bandeau ajouté après coup par un script peut nous échapper : ce chiffre est un maximum, pas un constat d’infraction. Les règles : <a href="bandeau-cookies-obligatoire.html">faut-il un bandeau de cookies ?</a></p>

<h2>Huit adresses affichent un casino en ligne</h2>
<p>Parmi les adresses déclarées dans la liste officielle, ${e.ecartes.casino} montrent aujourd’hui des jeux d’argent. Pour sept d’entre elles, le nom de domaine n’a probablement pas été renouvelé, et quelqu’un d’autre l’a repris. La huitième est un vrai site d’entreprise où des liens de casino ont été cachés dans la page. Nous les avons écartées des calculs.</p>
<p>Deux gestes suffisent : activer le renouvellement automatique du nom de domaine, et corriger l’adresse du site partout où elle est publiée quand on en change.</p>

<h2>Méthode</h2>
<ol>
<li><strong>Source.</strong> La <a href="https://data.ademe.fr/datasets/liste-des-entreprises-rge-2">liste des entreprises RGE</a> publiée par l’ADEME, sous Licence Ouverte. Elle contient surtout des artisans du bâtiment, et aussi des architectes et des bureaux d’études.</li>
<li><strong>Tirage.</strong> ${nombre(e.domaines)} noms de domaine propres à une entreprise, une fois retirés les annuaires et les réseaux sociaux. ${nombre(e.tires)} tirés au hasard.</li>
<li><strong>Lecture.</strong> ${nombre(e.lus)} pages d’accueil lues le ${enClair(e.date)}, en respectant <code>robots.txt</code>. ${e.ecartes.attenteOuVide + e.ecartes.etrangers + e.ecartes.casino} écartées : page d’attente ou vide (${e.ecartes.attenteOuVide}), langue étrangère (${e.ecartes.etrangers}), casino (${e.ecartes.casino}). Restent ${nombre(n)} sites.</li>
<li><strong>Contrôle.</strong> La page d’accueil et la page de mentions légales passent dans <a href="./">controle-site-fr</a>. L’absence de mentions légales a été revérifiée dans un vrai navigateur, une fois les scripts exécutés.</li>
</ol>

<h2>Limites</h2>
<ul>
<li>La marge d’erreur du tirage est d’environ 3 points pour les chiffres calculés sur tous les sites (confiance de 95 %). Elle monte à 5 points pour les ${m.citentLaLoi} pages qui citent la loi.</li>
<li>Seule la page d’accueil est contrôlée. Un site entier contient forcément plus d’erreurs.</li>
<li>Nous ne disons rien des adresses qui n’ont pas répondu : certaines refusent les lectures automatiques.</li>
<li>Ces entreprises ont un label et un site. Le résultat ne vaut pas pour tous les artisans : <a href="https://dig16.fr/etude-sites-artisans-rge-france/">plus de la moitié des établissements RGE n’indiquent aucun site</a>.</li>
<li>L’outil est le nôtre, et il peut se tromper. Ses règles et son code sont publics.</li>
</ul>

<h2>Correction du ${enClair(e.corrigee)}</h2>
<p>La première version annonçait 131 pages sans numéro d’immatriculation, et 39 % de pages incomplètes. Notre règle ne reconnaissait pas un SIRET écrit sans le mot « SIRET », ni un SIREN contenu dans le numéro de TVA. Mêmes pages, règle corrigée : ${m.sansNumero} pages et ${p(m.incompletes, m.pagesLues)} %. Les autres chiffres ne changent pas.</p>

<h2>Tous les chiffres</h2>
<p><a href="etude-sites-artisans.csv" download>Télécharger les totaux en CSV</a>. Aucun site n’est nommé. Vous pouvez reprendre ces chiffres sous <a href="${LICENCE}">Licence Ouverte</a>, en citant « controle-site-fr, étude de décembre 2026 » avec un lien vers cette page.</p>
<table class="fiches chiffrees" data-controle="ignorer">
<thead><tr><th scope="col">Mesure</th><th scope="col" class="n">Nombre</th><th scope="col" class="n">Sur</th><th scope="col" class="n">Part</th></tr></thead>
<tbody>
${mesures(e).map((x) => `<tr><th scope="row">${x.mesure}</th><td class="n">${nombre(x.nb)}</td><td class="n sur">${nombre(x.total)} ${x.base === 'sites' ? 'sites' : x.base === 'images' ? 'images' : 'pages'}</td><td class="n">${String(x.part).replace('.', ',')} %</td></tr>`).join('\n').replace(/(jamais cliquable<\/th><td class="n">[^<]+<\/td><td class="n sur">\S+) pages/, '$1 sites')}
</tbody>
</table>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: 'etude-sites-artisans.html', langue: 'fr', type: 'Article', publie: '2026-12-29', modifie: e.corrigee, nomCourt: 'L’étude 2026',
    traductions: { fr: 'etude-sites-artisans.html', en: 'en/study.html' },
    titre: `Étude 2026 : les erreurs de ${nombre(n).replace(/\s/g, ' ')} sites d’artisans, mesurées`,
    description: `${p(n - e.alertes.sansAlerte, n)} % des sites ont une alerte, ${p(m.sansTrace, n)} % n’affichent aucune mention légale, ${p(m.citentArticle6, m.citentLaLoi)} % citent un article de loi remplacé. Chiffres, méthode et données.`,
    h1: `Ce qui cloche sur ${nombre(n)} vrais sites d’artisans`,
    chapo: 'En décembre 2026, nous avons relu les pages d’accueil et les mentions légales d’entreprises du bâtiment tirées au hasard dans une liste publique. Voici les résultats, la méthode et les limites.',
    schemas: [jeuDeDonnees(e, 'fr', 'etude-sites-artisans.html')],
    corps: `<div class="cadre feuille article">
${sommaire(titres)}
<article class="article-corps">
<p class="dates">Données du ${enClair(e.date)}. Étude réalisée par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
</article>
</div>`,
  };
};

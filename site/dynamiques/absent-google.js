import { SITE, EDITEUR, avecSommaire, sommaire, enClair, pourCent } from '../gabarit.js';

const CHEMIN = 'mon-site-n-apparait-pas-sur-google.html';
const JOUR = '2026-12-31';
const ABSENT = 'https://support.google.com/webmasters/answer/7474347?hl=fr';
const FONCTIONNEMENT = 'https://developers.google.com/search/docs/fundamentals/how-search-works?hl=fr';
const REFERENCEUR = 'https://developers.google.com/search/docs/fundamentals/do-i-need-seo?hl=fr';
const LOCAL = 'https://support.google.com/business/answer/7091?hl=fr';

/** Le réglage qui ferme un site, dans chaque outil. Relu à la source, avec les mots que l'on voit à l'écran. */
const REGLAGES = [
  ['WordPress', 'Réglages, puis Lecture. La case « Demander aux moteurs de recherche de ne pas indexer ce site » doit être décochée.', 'https://wordpress.org/documentation/article/settings-reading-screen/'],
  ['WordPress.com', 'Réglages, puis Lecture. À « Visibilité du site », choisissez Public. Un site « Bientôt disponible » reste caché.', 'https://wordpress.com/fr/support/parametres/parametres-de-confidentialite/'],
  ['Wix', 'Dans le tableau de bord, « SEO et GEO », puis « Paramètres SEO ». L’indexation du site par les moteurs de recherche doit être activée.', 'https://support.wix.com/en/article/managing-search-engine-indexing-for-your-site'],
  ['Shopify', 'Boutique en ligne : si l’étiquette dit Privé, cliquez dessus, choisissez Public, puis « Mettre à jour ».', 'https://help.shopify.com/fr/manual/online-store/themes/password-page'],
  ['Squarespace', 'Paramètres, puis « Robots d’exploration » : « Bloquer les robots d’exploration des moteurs de recherche » doit être décoché. Dans « Disponibilité du site », choisissez Public.', 'https://support.squarespace.com/hc/fr-fr/articles/21829426828045'],
];
const ROBOTS = [
  ['ChatGPT', 'OAI-SearchBot', 'https://developers.openai.com/api/docs/bots'],
  ['Claude', 'Claude-SearchBot', 'https://support.claude.com/fr/articles/8896518'],
  ['Perplexity', 'PerplexityBot', 'https://docs.perplexity.ai/docs/resources/perplexity-crawlers'],
];

const FAQ = [
  ['Combien de temps faut-il à Google pour trouver un nouveau site ?', 'De quelques jours à quelques semaines, selon Google. Après une demande d’indexation, attendez au moins une semaine avant de vous inquiéter. La répéter n’accélère rien.'],
  ['Faut-il payer pour apparaître sur Google ?', 'Non. Google n’accepte aucun paiement pour visiter un site plus souvent ou le classer plus haut. Les annonces payantes sont à part, et marquées comme telles.'],
  ['L’outil sait-il si mon site est dans Google ?', 'Non, et il ne le prétend pas. Il cherche ce qui fermerait la porte : robots.txt, noindex, mot de passe, adresse d’origine. Pour savoir si votre site y est, faites la recherche expliquée en haut de cette page, ou ouvrez la Search Console.'],
  ['Pourquoi mon concurrent est-il devant moi ?', 'Pour une recherche près de chez soi, Google regarde surtout trois choses : si la fiche répond à la demande, à quelle distance est l’entreprise, et si elle est connue. Une fiche complète et de vrais avis de clients aident donc beaucoup, en plus du site.'],
  ['Mon site est-il gardé quelque part ?', 'Non. Notre serveur va chercher vos pages publiques, et le bilan se fait dans votre navigateur. L’adresse reste une heure dans le journal technique de l’hébergeur, puis elle est effacée.'],
];

export default ({ etude, analyses }) => {
  const part = (regle) => `${pourCent(etude.sitesParRegle[regle], etude.analyses)} %`;
  const contenu = `<div class="reponse"><p>Dans Google, tapez <code>site:</code> suivi de votre adresse, sans espace, comme <code>site:mon-site.fr</code>. Des pages s’affichent ? Votre site est dans Google, mais loin dans les résultats. Rien ne s’affiche ? Il est trop récent, un réglage le ferme, ou Google ne l’a pas encore découvert.</p></div>
<h2>Absent, ou seulement loin ?</h2>
<p>Ce sont deux problèmes différents. Beaucoup de personnes croient leur site absent alors qu’il est <a href="${ABSENT}">très bas dans les résultats</a>, dit Google. La recherche <code>site:</code> tranche presque toujours.</p>
<table class="fiches">
<thead><tr><th scope="col">Ce que vous voyez</th><th scope="col">Ce que cela veut dire</th><th scope="col">Quoi faire</th></tr></thead>
<tbody>
<tr><th scope="row">Vos pages s’affichent</th><td data-nom="Ce que cela veut dire">Google connaît le site</td><td data-nom="Quoi faire"><a href="#dans-google-mais-loin">Travaillez sa place</a></td></tr>
<tr><th scope="row">Aucun résultat</th><td data-nom="Ce que cela veut dire">Google ne l’a sans doute pas encore</td><td data-nom="Quoi faire">Cherchez un <a href="#reglages">réglage qui le ferme</a>, puis <a href="#demander">demandez une visite</a></td></tr>
<tr><th scope="row">Seulement l’accueil</th><td data-nom="Ce que cela veut dire">Les autres pages sont récentes, ou mal reliées</td><td data-nom="Quoi faire">Mettez un lien vers chacune dans le menu, puis envoyez le plan du site</td></tr>
</tbody></table>
<p>Cette recherche <a href="https://developers.google.com/search/docs/monitor-debug/search-operators/all-search-site?hl=fr">ne montre pas forcément toutes vos pages</a>. Pour une réponse sûre, il faut la Search Console, l’outil gratuit de Google.</p>
<h2 id="reglages">Les réglages qui ferment un site à Google</h2>
<p>On les active pendant la construction du site, puis on les oublie. Google cite trois <a href="${ABSENT}">causes fréquentes</a> : le fichier robots.txt, la consigne « noindex » et un mot de passe. L’outil ci-dessus cherche les trois.</p>
<table class="fiches">
<thead><tr><th scope="col">Votre outil</th><th scope="col">Où regarder</th></tr></thead>
<tbody>
${REGLAGES.map(([nom, ou, source]) => `<tr><th scope="row"><a href="${source}">${nom}</a></th><td data-nom="Où regarder">${ou}</td></tr>`).join('\n')}
</tbody></table>
<p class="discret">Pages d’aide lues le ${enClair(JOUR)}. Un menu peut changer : en cas de doute, suivez le lien. Celles de WordPress et de Wix sont en anglais.</p>
<h2>Combien de temps faut-il attendre ?</h2>
<p>Pour une page nouvelle, Google annonce <a href="${ABSENT}">entre un ou deux jours et quelques semaines</a>. Après une demande, patientez au moins une semaine. L’affichage <a href="${FONCTIONNEMENT}">n’est jamais garanti</a>, même quand tout est en règle.</p>
<h2 id="demander">Demander à Google de venir</h2>
<ol>
<li><strong>Ouvrez la <a href="https://search.google.com/search-console/about?hl=fr">Search Console</a></strong> et ajoutez votre site. Google vous fait prouver qu’il est à vous (<a href="https://support.google.com/webmasters/answer/34592?hl=fr">aide officielle</a>).</li>
<li><strong>Collez l’adresse de votre accueil</strong> dans la barre du haut. Google dit s’il connaît la page et, sinon, pourquoi.</li>
<li><strong>Cliquez sur « Demander une indexation »</strong> (<a href="https://support.google.com/webmasters/answer/9012289?hl=fr">aide officielle</a>). Une fois suffit : répéter la demande n’accélère rien.</li>
<li><strong>Envoyez votre plan de site</strong>, dans la page « Sitemaps ». Son adresse finit souvent par /sitemap.xml.</li>
<li><strong>Faites parler de votre site ailleurs</strong> : fiche Google, annuaire de votre métier, fournisseur, mairie. Google découvre beaucoup de pages en suivant des liens. N’en achetez pas : c’est contraire à ses règles.</li>
</ol>
<h2 id="dans-google-mais-loin">Il est dans Google, mais loin</h2>
<p>Commencez par ce qui dépend de vous.</p>
<ul>
<li><strong>Le titre de chaque page</strong> dit votre métier et votre ville : « Menuisier à Ruffec : escaliers et fenêtres », pas « Accueil ». Dans <a href="etude-sites-artisans.html">notre étude de ${analyses} sites d’artisans</a>, ${part('page/titre-long')} ont un titre trop long, que Google peut couper.</li>
<li><strong>Une page par métier.</strong> Une seule page qui liste tout répond mal à « rénovation d’escalier ». Écrivez avec vos mots, vos photos et vos chantiers.</li>
<li><strong>La fiche d’établissement Google</strong> est complète : horaires, photos, zone, téléphone. Pour une recherche locale, le classement dépend surtout de <a href="${LOCAL}">la pertinence, la distance et la popularité</a>.</li>
<li><strong>Le nom de l’entreprise, l’adresse et le téléphone</strong> sont les mêmes partout.</li>
</ul>
<p>Ne créez pas une page par commune avec le même texte : Google les appelle des <a href="https://developers.google.com/search/docs/essentials/spam-policies?hl=fr">pages satellites</a>, et les range parmi le spam.</p>
<h2>Et dans ChatGPT, Claude ou Perplexity ?</h2>
<p>Ces assistants cherchent aussi sur le web. Chacun a un robot qui lit les sites pour ses recherches, et chacun dit suivre votre fichier robots.txt.</p>
<table class="fiches">
<thead><tr><th scope="col">Assistant</th><th scope="col">Son robot de recherche</th></tr></thead>
<tbody>
${ROBOTS.map(([nom, robot, source]) => `<tr><th scope="row">${nom}</th><td data-nom="Son robot de recherche"><a href="${source}"><code>${robot}</code></a></td></tr>`).join('\n')}
</tbody></table>
<p>L’outil vérifie que votre robots.txt laisse entrer les trois. Il ne voit pas le reste : un pare-feu ou un réglage de votre hébergeur peut aussi les bloquer.</p>
<h2>Les promesses à refuser</h2>
<p>« Première page garantie », « relation privilégiée avec Google » : <a href="${REFERENCEUR}">Google conseille de vous méfier</a> des deux. Personne ne peut garantir la première place. Un professionnel sérieux vous montre ce qu’il va changer, et pourquoi.</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', type: 'WebApplication', publie: JOUR, modifie: JOUR, nomCourt: 'Absent de Google ?', scripts: ['absent-google.js'], moteur: 'controle.js',
    titre: 'Mon site n’apparaît pas sur Google : trouvez pourquoi',
    description: 'Donnez l’adresse : l’outil cherche le réglage qui ferme votre site à Google, puis vous dit quoi faire. WordPress, Wix, Shopify. Gratuit, sans compte.',
    h1: 'Votre site n’apparaît pas sur Google ?',
    chapo: 'Donnez son adresse. L’outil cherche ce qui lui ferme la porte, puis vous mène à la recherche qui dit s’il y est déjà.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Adresse de votre site</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr">
        <button type="submit" id="lancer">Trouver la cause</button>
      </div>
      <p class="garantie">Gratuit, sans compte et sans cookie.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN}#outil`, name: 'Pourquoi mon site n’apparaît pas sur Google', url: `${SITE}${CHEMIN}`, description: 'Cherche ce qui empêche Google de lire un site à partir de son adresse : robots.txt, noindex, mot de passe, adresse canonique, titre, plan du site, et accès des robots de recherche de ChatGPT, Claude et Perplexity.', applicationCategory: 'BusinessApplication', operatingSystem: 'Navigateur', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, isPartOf: { '@id': `${SITE}#site` }, dateModified: JOUR },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<p class="hors-vue" id="annonce" role="status"></p>
<section class="rapport" id="resultat" tabindex="-1" aria-label="Résultat" hidden></section>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair(JOUR)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
</article>
</div>
<template id="et-maintenant"><section class="et-maintenant">
<div><h3>Y est-il déjà ?</h3><p>L’outil ne peut pas le savoir, Google si. Ouvrez cette recherche.</p>
<p><a class="bouton plein" data-recherche href="https://www.google.com/" target="_blank" rel="noopener noreferrer">Chercher dans Google <span>site:mon-site.fr</span></a></p></div>
<dl>
<dt>Des pages s’affichent</dt><dd>Il est dans Google, mais loin. <a href="#dans-google-mais-loin">Ce qui le fait remonter</a></dd>
<dt>Rien ne s’affiche</dt><dd><span data-si="faute">Corrigez d’abord les points ci-dessus.</span><span data-si="rien">Rien ne le bloque : il est sans doute trop récent, ou inconnu.</span> <a href="#demander">Demandez à Google de venir</a></dd>
</dl>
</section></template>`,
  };
};

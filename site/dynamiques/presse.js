// « Presse et vidéo » : tout ce qu'il faut à qui veut parler de l'outil. Les textes, les films, les images et les chiffres viennent du projet, donc restent à jour.
import fs from 'node:fs';
import { SITE, DEPOT, EDITEUR, avecSommaire, echapper, enClair, nombre, pourCent, sommaire } from '../gabarit.js';

const CHEMIN = 'presse.html';
const PUBLIE = '2027-01-02';
const FILM = JSON.parse(fs.readFileSync(new URL('../film.json', import.meta.url), 'utf8'));
const mo = (octets) => `${(octets / 1e6).toFixed(1).replace('.', ',')} Mo`;

const film = (format, largeur, hauteur, nom) => `<video controls preload="none" playsinline width="${largeur}" height="${hauteur}" poster="medias/controle-site-fr-${format}.webp" aria-label="${nom}"><source src="medias/controle-site-fr-${format}.mp4" type="video/mp4"></video>`;
const texte = (pour, t, langue) => `<div class="texte-pret"><p${langue ? ` lang="${langue}"` : ''}>${t}</p><p class="copies"><span class="discret">${pour}</span> <button type="button" class="lien" data-copier="${echapper(t)}">Copier</button></p></div>`;
const image = (fichier, [l, h], alt, nom) => `<li><img src="medias/${fichier}.webp" width="320" height="${Math.round((320 * h) / l)}" loading="lazy" decoding="async" alt="${alt}"><p><a href="medias/${fichier}.png" download>${nom}</a> <span class="discret">${l} × ${h}</span></p></li>`;

export default ({ etude, nbControles, nbRegles, nbTests, version }) => {
  const { analyses: n, alertes, mentions: m, telephone: t } = etude;
  const part = (a, b) => `${pourCent(a, b)} %`;
  const contenu = `<div class="reponse"><p>Vous préparez une vidéo, un article ou un cours ? Films, images et textes : tout est libre sur cette page. Prenez, coupez, reprenez, sans demander.</p></div>

<h2 id="film">Le film</h2>
<p>De l’adresse tapée au rapport, en ${FILM.large.duree} secondes et sans son : la place est libre pour votre voix. Le site relu, une menuiserie, est imaginaire.</p>
<div class="film">${film('large', 1280, 720, 'Démonstration de controle-site-fr, sans son')}</div>
<p class="copies"><a href="medias/controle-site-fr-large.mp4" download>Télécharger en largeur</a> <span class="discret">1920 × 1080, ${mo(FILM.large.octets)}</span></p>
<div class="questions"><details><summary>Ce que l’on voit dans le film</summary><p>L’adresse du site est tapée, puis envoyée. Les sept pages se posent une à une, chacune avec son nombre de fautes. Le verdict tombe : sept alertes à corriger. La page d’accueil s’affiche alors, chaque faute entourée au crayon, avec un mot dans la marge : « Image sans description », « Image introuvable », « Texte de brouillon ! ». La liste des corrections suit, avec la ligne de code en faute.</p></details></div>
<div class="film-haut">${film('haut', 270, 480, 'La même démonstration sur un téléphone, sans son')}
<div><h3>Le même, pour un téléphone</h3><p>En hauteur, pour une vidéo courte : ${FILM.haut.duree} secondes, sans son.</p><p class="copies"><a href="medias/controle-site-fr-haut.mp4" download>Télécharger en hauteur</a> <span class="discret">1080 × 1920, ${mo(FILM.haut.octets)}</span></p></div></div>

<h2>Le montrer en trois gestes</h2>
<ol>
<li><strong>Ouvrez <a href="./">l’accueil</a> et touchez « Voir un exemple ».</strong> Le rapport s’affiche tout de suite : il est fabriqué dans votre navigateur, sans attendre notre serveur.</li>
<li><strong>Tapez l’adresse de votre propre site.</strong> Comptez une dizaine de secondes pour un petit site. Mieux vaut le vôtre : montrer en public les fautes d’un autre lui ferait du tort.</li>
<li><strong>Touchez un numéro rouge sur la page, puis « Comment corriger ».</strong> C’est le moment qui parle le plus : la faute, la raison, et le code à écrire.</li>
</ol>
<p>Devant des développeurs, une seule ligne suffit, sans rien installer :</p>
<div class="commande"><pre><code>npx controle-site-fr mon-site</code></pre><button type="button" data-copier="npx controle-site-fr mon-site">Copier</button></div>
<p>Si tout votre public essaie la même adresse, le site n’est lu qu’une fois et chacun reçoit le rapport.</p>

<h2>Les textes prêts à copier</h2>
${texte('En une phrase', 'controle-site-fr relit un site internet en français et entoure chaque faute sur la vraie page, avec la correction à écrire.')}
${texte('Pour une description', `controle-site-fr est un outil gratuit et libre qui relit un site internet en français. On donne l’adresse : il lit jusqu’à 25 pages et vérifie ${nbControles} points, des liens cassés aux mentions légales, de l’accessibilité au référencement. Chaque faute est entourée sur la vraie page, avec la correction à écrire. Sans compte et sans cookie.`)}
${texte('Pour des développeurs', `Une commande, npx controle-site-fr, relit un dossier HTML avec ${nbRegles} règles : liens, SIRET, mentions légales, WCAG, typographie française. Elle renvoie 1 s’il reste une alerte, donc bloque la mise en ligne dans GitHub, GitLab ou Jenkins. Licence MIT, plus de ${nbTests} tests.`)}
${texte('En anglais', `controle-site-fr is a free, open-source checker for websites written in French. Give it an address: it reads up to 25 pages, runs ${nbControles} checks (broken links, legal notice, accessibility, SEO, French typography) and circles every mistake on the real page, with the fix.`, 'en')}

<h2>La fiche</h2>
<table class="fiches">
<tbody>
<tr><th scope="row">Nom</th><td>controle-site-fr, qui se dit « contrôle site FR »</td></tr>
<tr><th scope="row">Prix</th><td>Gratuit. Ni compte, ni publicité, ni version payante.</td></tr>
<tr><th scope="row">Licence</th><td>MIT. <a href="${DEPOT}">Le code est sur GitHub</a>.</td></tr>
<tr><th scope="row">Éditeur</th><td><a href="https://dig16.fr/">DIG16</a>, création de sites internet en Charente</td></tr>
<tr><th scope="row">Première version</th><td>Décembre 2026. Version actuelle : ${version}.</td></tr>
<tr><th scope="row">Où l’utiliser</th><td><a href="./">En ligne</a>, <a href="extension-wordpress.html">dans WordPress</a>, <a href="controler-site-ligne-de-commande.html">en ligne de commande</a>, <a href="assistants-ia.html">depuis Claude ou ChatGPT</a></td></tr>
<tr><th scope="row">Vie privée</th><td>Aucun cookie, aucune mesure d’audience. Un dossier relu ne quitte pas l’ordinateur.</td></tr>
</tbody></table>

<h2>Des chiffres à citer</h2>
<p>En décembre 2026, l’outil a relu l’accueil de ${nombre(n)} sites d’artisans, tirés au hasard dans une liste officielle :</p>
<ul>
<li><strong>${part(n - alertes.sansAlerte, n)}</strong> ont au moins une alerte dès la page d’accueil ;</li>
<li><strong>${part(m.sansTrace, n)}</strong> n’y affichent ni mentions légales, ni lien vers elles ;</li>
<li><strong>${part(t.nonCliquable, t.avecNumero)}</strong> de ceux qui affichent un numéro de téléphone ne le rendent jamais cliquable.</li>
</ul>
<p><a href="etude-sites-artisans.html">La méthode, les limites et tous les chiffres</a>. Pour citer : « controle-site-fr, étude de décembre 2026 ».</p>

<h2>Les images</h2>
<ul class="images-presse">
${image('accueil', [2560, 1600], 'L’accueil : « Vérifiez votre site avant vos clients », et une feuille corrigée au crayon rouge', 'L’accueil')}
${image('rapport', [2560, 2360], 'Un rapport : sept pages étalées, puis la page d’accueil corrigée au crayon', 'Un rapport')}
${image('commande', [1990, 1100], 'La commande npx controle-site-fr et son rapport, dans un terminal', 'La ligne de commande')}
</ul>
<p><a href="icone.svg" download>L’icône, en SVG</a>. Le bleu est #1b45a0, le rouge #c91c34.</p>

<h2>Ce qu’il faut dire aussi</h2>
<p>L’outil repère des oublis, il ne rend pas un avis juridique. Il ne mesure pas la vitesse, et ne voit pas ce qu’une page fabrique après coup avec un script. Il se trompe parfois : <a href="${DEPOT}/issues">un signalement</a> le corrige pour tout le monde.</p>
<p>Il vous plaît ? <a href="${DEPOT}">Une étoile sur GitHub</a> aide d’autres personnes à le trouver. Nous ne payons personne pour en parler, et rien n’est offert en échange d’une étoile.</p>
<p>Une question, une correction, une date de sortie : <a href="mailto:contact@dig16.fr">contact@dig16.fr</a>.</p>`;
  const { html, titres } = avecSommaire(contenu);
  const video = (format, nom) => ({ '@type': 'VideoObject', name: nom, description: 'De l’adresse tapée au rapport : les pages lues une à une, puis la page d’accueil corrigée au crayon rouge. Sans son.', thumbnailUrl: `${SITE}medias/controle-site-fr-${format}.webp`, uploadDate: `${FILM.date}T12:00:00+01:00`, duration: `PT${FILM[format].duree}S`, contentUrl: `${SITE}medias/controle-site-fr-${format}.mp4`, inLanguage: 'fr', publisher: EDITEUR, about: { '@id': `${SITE}#outil` } });
  return {
    chemin: CHEMIN, langue: 'fr', publie: PUBLIE, modifie: PUBLIE, nomCourt: 'Presse et vidéo', type: 'WebPage',
    titre: 'Presse et vidéo : présenter controle-site-fr',
    description: 'Film de démonstration, images, textes prêts à copier et chiffres de l’étude : tout pour présenter controle-site-fr dans une vidéo, un article ou un cours.',
    h1: 'Présenter l’outil',
    chapo: 'Un film, des images, des textes et des chiffres vérifiés, à reprendre librement.',
    schemas: [
      { '@type': 'WebPage', '@id': `${SITE}${CHEMIN}#page`, url: `${SITE}${CHEMIN}`, name: 'Présenter controle-site-fr', inLanguage: 'fr', datePublished: PUBLIE, dateModified: PUBLIE, isPartOf: { '@id': `${SITE}#site` }, about: { '@id': `${SITE}#outil` } },
      video('large', 'Démonstration de controle-site-fr'), video('haut', 'Démonstration de controle-site-fr sur un téléphone'),
    ],
    corps: `<div class="cadre feuille article">
${sommaire(titres)}
<article class="article-corps presse">
<p class="dates">Mis à jour le ${enClair(PUBLIE)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
</article>
</div>`,
  };
};

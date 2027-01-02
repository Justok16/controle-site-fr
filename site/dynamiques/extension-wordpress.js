// L'extension WordPress : l'essayer, la télécharger, l'installer. Les photos viennent d'un vrai WordPress (scripts/captures-wordpress.mjs).
import fs from 'node:fs';
import { ESSAI } from '../../wordpress/demo.js';
import { SITE, DEPOT, EDITEUR, avecSommaire, sommaire, enClair } from '../gabarit.js';

const CHEMIN = 'extension-wordpress.html';
const PUBLIE = '2027-01-01';
const MODIFIE = '2027-01-02';
const ARCHIVE = 'wordpress/controle-site-fr.zip';
const { images } = JSON.parse(fs.readFileSync(new URL('../../wordpress/annuaire/captures.json', import.meta.url), 'utf8'));
/** La place de la photo dans la page : deux ou trois points par pixel, selon l'écran photographié. */
const place = (nom) => { const n = nom.endsWith('telephone') ? 3 : 2; return `width="${Math.round(images[nom].largeur / n)}" height="${Math.round(images[nom].hauteur / n)}"`; };
const photo = (nom, alt, classe = '') => `<img${classe ? ` class="${classe}"` : ''} src="apercus/${images[nom].fichier}"${nom === 'rapport' ? ` srcset="apercus/${images['rapport-petit'].fichier} ${images['rapport-petit'].largeur}w, apercus/${images.rapport.fichier} ${images.rapport.largeur}w" sizes="(max-width: 75rem) 92vw, 1160px"` : ''} ${place(nom)} alt="${alt}"`;

const FAQ = [
  ['L’extension est-elle vraiment gratuite ?', 'Oui. Il n’y a ni compte, ni version payante, ni publicité. Le code est ouvert, sous licence MIT.'],
  ['Relit-elle mon texte pendant que je l’écris ?', 'Oui, dans l’éditeur de blocs : le volet « Contrôle du texte » se met à jour tout seul. Avec l’ancien éditeur, le cadre « Publier » a un lien pour relire la dernière version enregistrée.'],
  ['Ralentit-elle mon site ?', 'Non. Elle n’ajoute rien à vos pages : ni script, ni style, ni mention. Elle ne travaille que dans l’administration.'],
  ['Mes pages sont-elles envoyées quelque part ?', 'Non. Votre navigateur les lit et les contrôle sur place. Si vous laissez cochée la vérification des liens vers d’autres sites, votre propre serveur demande à ces sites si la page existe encore. Ils voient passer cette visite, et rien d’autre.'],
  ['Peut-elle abîmer mes textes ?', 'Elle n’écrit rien sans votre accord. La correction de la typographie montre d’abord chaque passage, l’ancien texte est gardé dans les révisions de WordPress, et un bouton annule tout. Elle ne touche ni au code, ni aux codes courts, ni aux adresses, ni aux blocs ajoutés par d’autres extensions.'],
  ['Marche-t-elle avec Elementor, Divi ou WooCommerce ?', 'La relecture, oui : elle lit la page finale, celle que voient vos visiteurs, produits compris. La correction automatique, elle, ne change que les textes écrits dans l’éditeur de WordPress. Pour un texte saisi dans un constructeur de pages, le rapport donne la phrase à corriger.'],
  ['Mon site est encore en construction. Puis-je m’en servir ?', 'Oui. Si l’accueil est fermé aux visiteurs, l’extension le lit avec votre connexion. Une page en brouillon se relit seule, avant d’être publiée.'],
  ['Mon site est sur WordPress.com. Est-ce possible ?', 'Oui avec un forfait payant : <a href="https://wordpress.com/support/plugins/install-a-plugin/">WordPress.com</a> réserve les extensions aux forfaits Personnel, Premium, Business et Commerce. Avec un site gratuit, <a href="./">donnez son adresse à l’outil en ligne</a> : il relit les pages publiques.'],
  ['Pourquoi n’est-elle pas dans l’annuaire de WordPress ?', 'Pas encore. En attendant, elle s’installe avec le fichier à télécharger ici, et vous remplacez ce fichier quand une nouvelle version sort.'],
];

export default ({ extension, nbRegles }) => {
  const contenu = `<div class="reponse"><p>L’extension relit le texte que vous êtes en train d’écrire, et toutes les pages de votre site WordPress, comme les voit un visiteur. Elle signale les liens cassés, les mentions légales incomplètes, les défauts d’accessibilité et de référencement, les textes oubliés et la typographie fautive. Chaque faute est montrée à sa place, avec la correction et un lien vers la page à modifier.</p></div>

<h2>Pendant que vous écrivez</h2>
<p>Ouvrez une page ou un article, puis cliquez sur l’icône en haut à droite : deux lignes et un trait de crayon. Le texte est relu dès que vous vous arrêtez d’écrire.</p>
<p class="ecran-wordpress"><picture><source media="(max-width: 40rem)" srcset="apercus/${images['editeur-telephone'].fichier}" ${place('editeur-telephone')}>${photo('editeur', 'L’éditeur de WordPress. À droite, le volet « Contrôle du texte » : un texte de brouillon à revoir, quatre espaces à protéger et le bouton « Corriger la typographie ».')} loading="lazy"></picture></p>
<ul>
<li>Un clic sur une faute mène à son bloc et dit comment la corriger.</li>
<li>« Corriger la typographie » met en place les espaces insécables, les guillemets et les points de suspension. « Annuler » les retire tous.</li>
<li>« Vérifier les liens » suit chaque lien du texte, et nomme ceux qui sont cassés.</li>
</ul>
<p>Le même contrôle vous attend quand vous cliquez sur « Publier », sans jamais vous bloquer. Sur un téléphone, touchez les trois points, puis « Panneaux », puis « Contrôle du texte ».</p>

<h2>Tout le site, page par page</h2>
<table class="fiches">
<thead><tr><th scope="col">Sujet</th><th scope="col">Ce qui est signalé</th></tr></thead>
<tbody>
<tr><th scope="row">Liens</th><td>Page introuvable, ancre absente, lien vide, et lien vers un autre site qui ne répond plus.</td></tr>
<tr><th scope="row">Mentions légales</th><td>Éditeur, hébergeur ou directeur de la publication absent, SIRET dont la clé est fausse, article de loi périmé.</td></tr>
<tr><th scope="row">Typographie française</th><td>Espace insécable manquante avant : ; ! ?, guillemets droits, trois points au lieu des points de suspension.</td></tr>
<tr><th scope="row">Images</th><td>Texte alternatif absent ou inutile, fichier introuvable, image trop lourde.</td></tr>
<tr><th scope="row">Accessibilité</th><td>Bouton ou champ sans nom, niveau de titre sauté, zoom bloqué.</td></tr>
<tr><th scope="row">Référencement</th><td>Titre ou description en double, trop longs ou absents, page fermée à Google par oubli.</td></tr>
<tr data-controle="ignorer"><th scope="row">Oublis</th><td>« Lorem ipsum », « Votre texte ici », champ jamais rempli.</td></tr>
</tbody></table>
<p>Ce sont les mêmes <a href="regles.html">${nbRegles} règles</a> que l’outil en ligne, chacune avec son explication et sa source. Jusqu’à 300 contenus de chaque type et 1&nbsp;500 liens sont relus à chaque fois. Si une page ne répond pas, le rapport la nomme.</p>

<h2>La typographie, corrigée à votre place</h2>
<p>Un « ? » seul au début d’une ligne se remarque. L’extension prépare les corrections et vous les montre, page par page. Vous décochez celles dont vous ne voulez pas, puis vous enregistrez.</p>
<p class="ecran-wordpress"><picture><source media="(max-width: 40rem)" srcset="apercus/${images['typographie-telephone'].fichier}" ${place('typographie-telephone')}>${photo('typographie', 'L’écran de correction : cinq pages cochées, et pour la première, les trois espaces insécables ajoutées en vert dans le texte.')} loading="lazy"></picture></p>
<p>L’ancien texte reste dans les révisions de WordPress. Un bouton annule toutes les corrections d’un coup.</p>

<h2>L’installer</h2>
<ol>
<li><a href="${ARCHIVE}" download>Téléchargez l’extension</a>, sans ouvrir le fichier .zip.</li>
<li>Dans WordPress, ouvrez « Extensions », puis « Ajouter une extension », et cliquez sur « Téléverser une extension ».</li>
<li>Choisissez le fichier, cliquez sur « Installer maintenant », puis sur « Activer l’extension ».</li>
<li>Pour tout le site, ouvrez « Outils », puis « Contrôle du site », et cliquez sur « Relire le site ». Pour un seul texte, ouvrez sa page et cliquez sur l’icône en haut à droite.</li>
</ol>
<p>Ces libellés sont ceux de WordPress ${extension.wordpress.essaye} en français ; <a href="https://wordpress.org/documentation/article/manage-plugins/">l’aide officielle</a> décrit les mêmes étapes. Il faut WordPress ${extension.wordpress.depuis} et PHP ${extension.wordpress.php}, ou plus récents.</p>

<h2>Une seule page, comme la voit un visiteur</h2>
<p>Dans la liste des pages ou des articles, passez sur une ligne : « Relire » contrôle cette seule page avec son menu, ses images et son pied de page, même en brouillon.</p>

<h2>Ce qu’elle ne fait pas</h2>
<ul>
<li>Elle ne dit pas que votre site est en règle. Elle vous aide à relire vos mentions légales ; ce n’est pas un conseil juridique.</li>
<li>Elle ne juge ni le sens de vos textes, ni la vitesse du site.</li>
<li>Elle ne surveille pas le site toute seule : c’est vous qui lancez la relecture des pages déjà publiées.</li>
</ul>

<h2>Peut-on s’y fier ?</h2>
<p>À chaque changement, l’extension est installée dans deux vrais WordPress, le ${extension.wordpress.depuis} et le plus récent : elle relit un site d’essai et un texte en cours d’écriture, corrige, annule, et le texte doit revenir à la lettre près. Elle passe aussi Plugin Check, le contrôleur officiel de l’annuaire de WordPress, sans erreur. <a href="${DEPOT}/tree/main/wordpress">Lire le code</a>.</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', publie: PUBLIE, modifie: MODIFIE, nomCourt: 'Extension WordPress', type: 'SoftwareApplication', classe: 'page-extension',
    titre: 'Extension WordPress gratuite : liens cassés et typographie',
    description: 'Extension WordPress gratuite : elle relit le texte pendant que vous écrivez, puis tout le site. Liens cassés, mentions légales, typographie en un clic.',
    h1: 'Relisez votre site sans quitter WordPress',
    chapo: 'Une extension gratuite qui relit votre texte pendant que vous l’écrivez, et toutes vos pages quand vous le demandez. Elle montre chaque faute à sa place.',
    entete: `<div class="boutons">
      <a class="bouton clair" href="${ESSAI.replace(/&/g, '&amp;')}">L’essayer maintenant</a>
      <a class="bouton contour" href="${ARCHIVE}" download>Télécharger l’extension</a>
    </div>
    <p class="garantie">L’essai ouvre un vrai WordPress dans votre navigateur, avec un site plein de fautes. Sans compte, rien à installer. Le fichier pèse ${extension.ko} Ko.</p>`,
    schemas: [
      { '@type': 'SoftwareApplication', '@id': `${SITE}${CHEMIN}#extension`, name: 'Contrôle Site FR, extension WordPress', description: 'Relit un texte pendant qu’il s’écrit, et tout un site WordPress en français : liens cassés, mentions légales, accessibilité, référencement, typographie.', applicationCategory: 'UtilitiesApplication', applicationSubCategory: 'Extension WordPress', operatingSystem: `WordPress ${extension.wordpress.depuis} ou plus récent`, softwareRequirements: `PHP ${extension.wordpress.php} ou plus récent`, softwareVersion: extension.version, fileSize: `${extension.ko} KB`, downloadUrl: `${SITE}${ARCHIVE}`, installUrl: `${SITE}${CHEMIN}`, screenshot: `${SITE}apercus/${images.rapport.fichier}`, url: `${SITE}${CHEMIN}`, inLanguage: 'fr', license: 'https://opensource.org/license/mit', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, author: EDITEUR, publisher: EDITEUR, datePublished: PUBLIE, dateModified: MODIFIE, isBasedOn: { '@id': `${SITE}#outil` } },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<figure class="cadre duo-wordpress">
${photo('rapport', 'Le rapport dans WordPress : trois alertes à corriger, cinq pages en vignettes, et la page d’accueil annotée au stylo.', 'grand')} fetchpriority="high">
${photo('telephone', 'Le même rapport sur un téléphone.', 'petit')}>
<figcaption>Le rapport du site d’essai, dans WordPress ${extension.wordpress.essaye}, sur ordinateur et sur téléphone.</figcaption>
</figure>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Version ${extension.version}, mise à jour le ${enClair(MODIFIE)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
</article>
</div>`,
  };
};

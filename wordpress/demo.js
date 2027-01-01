// Le site d'essai de l'extension : un menuisier imaginaire, dans un vrai WordPress ouvert dans le navigateur (playground.wordpress.net).
// Ses fautes sont celles que l'on trouve en vrai. Les photos sont dessinées : voir site/scripts/communs/exemple.js.
import { SITE } from '../src/adresse.js';
import { EXEMPLE } from '../site/scripts/communs/exemple.js';

const PHOTOS = { 'atelier.svg': 'photos/atelier.svg', 'chantier.svg': 'photos/chantier-3.svg' };
const p = (texte) => `<!-- wp:paragraph -->\n<p>${texte}</p>\n<!-- /wp:paragraph -->`;
const h = (texte) => `<!-- wp:heading -->\n<h2 class="wp-block-heading">${texte}</h2>\n<!-- /wp:heading -->`;
const liste = (...lignes) => `<!-- wp:list -->\n<ul class="wp-block-list">${lignes.map((l) => `<!-- wp:list-item -->\n<li>${l}</li>\n<!-- /wp:list-item -->`).join('\n\n')}</ul>\n<!-- /wp:list -->`;
const image = (fichier, alt) => `<!-- wp:image {"sizeSlug":"large"} -->\n<figure class="wp-block-image size-large"><img src="{{site}}/wp-content/uploads/demo/${fichier}" alt="${alt}"/></figure>\n<!-- /wp:image -->`;
const bouton = (texte, lien) => `<!-- wp:buttons -->\n<div class="wp-block-buttons"><!-- wp:button -->\n<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="${lien}">${texte}</a></div>\n<!-- /wp:button --></div>\n<!-- /wp:buttons -->`;

export const PAGES = [
  { nom: 'accueil', titre: 'Menuisier à Montreval', contenu: [
    p('Fenêtres, escaliers et meubles sur mesure, fabriqués dans notre atelier depuis 1987. Un projet ? Venez le dessiner avec nous !'),
    image('atelier.svg', ''),
    h('Pourquoi nous choisir ?'),
    liste('Du bois français : chêne, frêne et châtaignier', 'Un seul artisan, du premier dessin à la pose', 'Une garantie de dix ans sur chaque ouvrage'),
    p('Pour voir nos derniers chantiers, <a href="{{site}}/realisations/">cliquez ici</a>.'),
    bouton('Demander un devis', '{{site}}/demande-de-devis/'),
  ] },
  { nom: 'escaliers', titre: 'Escaliers sur mesure', contenu: [
    p('Droit, tournant ou suspendu : chaque escalier est tracé à la main, puis monté à blanc dans l’atelier.'),
    h('Combien coûte un escalier ?'),
    p('Comptez entre 4 000 et 9 000 € pose comprise ; le prix dépend du bois, de la forme et de la hauteur. Le devis est gratuit !'),
    p('Appelez-nous au 05 55 01 02 03.'),
  ] },
  { nom: 'realisations', titre: 'Réalisations', contenu: [
    p('Trois chantiers terminés cette année. Le quatrième arrive : une bibliothèque en frêne, de trois mètres sur deux.'),
    image('chantier.svg', 'Bibliothèque en frêne, dans un salon'),
    p('Lorem ipsum dolor sit amet, consectetur adipiscing elit.'),
  ] },
  { nom: 'mentions-legales', titre: 'Mentions légales', contenu: [
    p('Conformément à l’article 6 de la loi n° 2004-575 du 21 juin 2004, voici les informations sur l’éditeur de ce site.'),
    p('Menuiserie Durand, 4 rue des Ateliers, 00000 Montreval. SIRET : 123 456 789 00012.'),
    p('Une question ? Écrivez à l’atelier.'),
  ] },
  { nom: 'tarifs', titre: 'Tarifs 2027', brouillon: true, contenu: [
    p('Nouveaux tarifs à partir du 1er février : à relire avant de publier !'),
    liste('Porte intérieure : 480 €', 'Fenêtre double vitrage : 620 €', 'Journée d’atelier : XXX €'),
  ] },
];
export const ARTICLES = [
  { nom: 'quel-bois-choisir', titre: 'Quel bois choisir pour une fenêtre ?', contenu: [
    p('Le chêne dure longtemps ; le pin coûte moins cher. Et le châtaignier ? Il résiste à la pluie sans traitement.'),
    p('Notre conseil : touchez les bois avant de choisir. L’atelier est ouvert le samedi matin.'),
  ] },
];

const php = (valeur) => `json_decode( base64_decode( '${Buffer.from(JSON.stringify(valeur)).toString('base64')}' ), true )`;
const contenus = [...PAGES.map((c) => ({ ...c, type: 'page' })), ...ARTICLES.map((c) => ({ ...c, type: 'post' }))].map(({ contenu, ...reste }) => ({ ...reste, contenu: contenu.join('\n\n') }));

const INSTALLER = `<?php
require '/wordpress/wp-load.php';
foreach ( get_posts( array( 'post_type' => array( 'post', 'page' ), 'post_status' => 'any', 'numberposts' => -1 ) ) as $ancien ) {
	wp_delete_post( $ancien->ID, true );
}
$dossier = WP_CONTENT_DIR . '/uploads/demo';
wp_mkdir_p( $dossier );
foreach ( ${php(Object.fromEntries(Object.entries(PHOTOS).map(([nom, source]) => [nom, EXEMPLE[source]])))} as $nom => $photo ) {
	file_put_contents( $dossier . '/' . $nom, $photo );
}
foreach ( ${php(contenus)} as $c ) {
	$id = wp_insert_post( wp_slash( array( 'post_type' => $c['type'], 'post_name' => $c['nom'], 'post_title' => $c['titre'], 'post_content' => str_replace( '{{site}}', untrailingslashit( home_url() ), $c['contenu'] ), 'post_status' => empty( $c['brouillon'] ) ? 'publish' : 'draft', 'post_author' => 1 ) ) );
	if ( 'accueil' === $c['nom'] ) {
		update_option( 'page_on_front', $id );
		update_option( 'show_on_front', 'page' );
	}
}
flush_rewrite_rules();
`;

/** La recette que lit playground.wordpress.net. extension : où trouver l'archive, ou null si elle est déjà en place. */
export const RECETTE = 'essai.json';
export const ESSAI = `https://playground.wordpress.net/?blueprint-url=${encodeURIComponent(`${SITE}wordpress/${RECETTE}`)}`;
export const recette = (extension = { resource: 'url', url: `${SITE}wordpress/controle-site-fr.zip` }) => ({
  $schema: 'https://playground.wordpress.net/blueprint-schema.json',
  landingPage: '/wp-admin/tools.php?page=controle-site-fr',
  preferredVersions: { php: '8.3', wp: 'latest' },
  features: { networking: true },
  login: true,
  steps: [
    { step: 'setSiteLanguage', language: 'fr_FR' },
    { step: 'setSiteOptions', options: { blogname: 'Menuiserie Durand', blogdescription: 'Site d’essai', permalink_structure: '/%postname%/' } },
    { step: 'runPHP', code: INSTALLER },
    ...(extension ? [{ step: 'installPlugin', pluginData: extension, options: { activate: true } }] : []),
  ],
});

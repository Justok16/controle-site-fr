<?php
/**
 * Plugin Name:       Contrôle Site FR – Broken links, mentions légales and French typography
 * Plugin URI:        https://controle-site.dig16.fr/extension-wordpress
 * Description:       Relit votre texte pendant que vous l’écrivez, et tout votre site avant vos visiteurs : liens cassés, mentions légales, images sans description, accessibilité, référencement et typographie française. Corrige les espaces insécables d’un clic.
 * Version:           1.1.1
 * Requires at least: 6.2
 * Requires PHP:      7.4
 * Author:            DIG16
 * Author URI:        https://dig16.fr/
 * License:           MIT
 * License URI:       https://opensource.org/license/mit
 * Text Domain:       controle-site-fr
 *
 * How it works, in short: this file adds one screen under "Tools", and one panel in the block editor. On the
 * screen, the browser of the logged-in editor reads the public pages of the site (same origin), runs the checks
 * locally and shows the report. The panel checks the text being written, in the browser too. Nothing is stored
 * and nothing is sent to a third party. The single server-side request is the optional check of outgoing links,
 * made by this site itself when the editor asks for it.
 * Source of the JavaScript: https://github.com/Justok16/controle-site-fr/tree/main/wordpress
 *
 * @package controle-site-fr
 */

defined( 'ABSPATH' ) || exit;

define( 'CONTROLE_SITE_FR_VERSION', '1.1.1' );

/** How many items of each content type are offered, most recent first. */
define( 'CONTROLE_SITE_FR_MAX', 300 );

/** What can be read: published pages, and pages that are not public yet. */
define( 'CONTROLE_SITE_FR_ETATS', array( 'publish', 'draft', 'pending', 'future' ) );

/** Page builders keep the real text in their own data: changing the content of the page would change nothing for a visitor. */
define( 'CONTROLE_SITE_FR_CONSTRUCTEURS', array( '_elementor_edit_mode', '_fl_builder_enabled', 'panels_data', '_bricks_page_content_2', '_breakdance_data', 'ct_builder_json', 'ct_builder_shortcodes', 'brizy_post_uid', 'tve_updated_post' ) );

/** Who may use the screen: people who can already edit everybody's pages. */
define( 'CONTROLE_SITE_FR_DROIT', 'edit_others_pages' );

/**
 * Adds "Outils > Contrôle du site".
 */
function controle_site_fr_menu() {
	add_management_page(
		__( 'Contrôle du site', 'controle-site-fr' ),
		__( 'Contrôle du site', 'controle-site-fr' ),
		CONTROLE_SITE_FR_DROIT,
		'controle-site-fr',
		'controle_site_fr_ecran'
	);
}
add_action( 'admin_menu', 'controle_site_fr_menu' );

/**
 * The screen itself: an empty container, filled by JavaScript.
 */
function controle_site_fr_ecran() {
	?>
	<div class="wrap">
		<h1 class="screen-reader-text"><?php esc_html_e( 'Contrôle du site', 'controle-site-fr' ); ?></h1>
		<hr class="wp-header-end">
		<div id="controle-site-fr"></div>
		<noscript><p><?php esc_html_e( 'Cet écran a besoin de JavaScript : c’est votre navigateur qui relit les pages.', 'controle-site-fr' ); ?></p></noscript>
	</div>
	<?php
}

/**
 * Loads the script and the fonts on our screen only.
 *
 * @param string $ecran Hook suffix of the current admin page.
 */
function controle_site_fr_fichiers( $ecran ) {
	if ( 'tools_page_controle-site-fr' !== $ecran ) {
		return;
	}
	wp_enqueue_style( 'controle-site-fr', plugins_url( 'ecran.css', __FILE__ ), array(), CONTROLE_SITE_FR_VERSION );
	wp_enqueue_script( 'controle-site-fr', plugins_url( 'controle-site-fr.js', __FILE__ ), array( 'wp-api-fetch' ), CONTROLE_SITE_FR_VERSION, true );
	wp_add_inline_script(
		'controle-site-fr',
		'window.controleSiteFr = ' . wp_json_encode( controle_site_fr_donnees(), JSON_HEX_TAG | JSON_HEX_AMP ) . ';',
		'before'
	);
}
add_action( 'admin_enqueue_scripts', 'controle_site_fr_fichiers' );

/**
 * In the block editor, a panel checks the text while it is being written. It is for everyone who can write, and adds nothing to the published page.
 */
function controle_site_fr_editeur() {
	$ecran = get_current_screen();
	if ( ! $ecran || 'post' !== $ecran->base || ! is_post_type_viewable( $ecran->post_type ) ) {
		return;
	}
	wp_enqueue_style( 'controle-site-fr-editeur', plugins_url( 'editeur.css', __FILE__ ), array(), CONTROLE_SITE_FR_VERSION );
	wp_enqueue_script( 'controle-site-fr-editeur', plugins_url( 'editeur.js', __FILE__ ), array( 'wp-api-fetch', 'wp-block-editor', 'wp-blocks', 'wp-components', 'wp-data', 'wp-edit-post', 'wp-editor', 'wp-element', 'wp-plugins' ), CONTROLE_SITE_FR_VERSION, true );
	wp_add_inline_script(
		'controle-site-fr-editeur',
		'window.controleSiteFrEditeur = ' . wp_json_encode(
			array(
				'accueil' => home_url( '/' ),
				'ecran'   => current_user_can( CONTROLE_SITE_FR_DROIT ) ? admin_url( 'tools.php?page=controle-site-fr' ) : '',
			),
			JSON_HEX_TAG | JSON_HEX_AMP
		) . ';',
		'before'
	);
}
add_action( 'enqueue_block_editor_assets', 'controle_site_fr_editeur' );

/**
 * With the classic editor there is no panel: the "Publish" box gets a link to check the saved version.
 *
 * @param WP_Post $contenu The item being edited.
 */
function controle_site_fr_boite( $contenu ) {
	if ( current_user_can( CONTROLE_SITE_FR_DROIT ) && controle_site_fr_relisible( $contenu ) ) {
		printf(
			'<div class="misc-pub-section"><a href="%1$s" target="_blank">%2$s</a></div>',
			esc_url( admin_url( 'tools.php?page=controle-site-fr&contenu=' . $contenu->ID ) ),
			esc_html__( 'Relire la version enregistrée', 'controle-site-fr' )
		);
	}
}
add_action( 'post_submitbox_misc_actions', 'controle_site_fr_boite' );

/**
 * What the script needs to know: the site, its content types and the address of each page.
 *
 * @return array
 */
function controle_site_fr_donnees() {
	$types    = array();
	$contenus = array();
	$choisi   = (int) filter_input( INPUT_GET, 'contenu', FILTER_VALIDATE_INT );

	foreach ( get_post_types( array( 'public' => true ), 'objects' ) as $type ) {
		if ( 'attachment' === $type->name || $type->exclude_from_search || ! is_post_type_viewable( $type ) ) {
			continue;
		}
		$liste = array_filter(
			get_posts(
				array(
					'post_type'              => $type->name,
					'post_status'            => CONTROLE_SITE_FR_ETATS,
					'numberposts'            => CONTROLE_SITE_FR_MAX,
					'orderby'                => 'date',
					'order'                  => 'DESC',
					'has_password'           => false,
					'update_post_term_cache' => false,
				)
			),
			'controle_site_fr_permis'
		);
		if ( ! $liste ) {
			continue;
		}
		$types[] = array(
			'type'  => $type->name,
			'un'    => $type->labels->singular_name,
			'nom'   => $type->labels->name,
			'total' => (int) wp_count_posts( $type->name )->publish,
		);
		foreach ( $liste as $contenu ) {
			$contenus[] = controle_site_fr_contenu( $contenu );
		}
	}

	// "Relire" also works for a page that is too old for the list, or private.
	if ( $choisi && ! in_array( $choisi, wp_list_pluck( $contenus, 'id' ), true ) && controle_site_fr_relisible( get_post( $choisi ) ) ) {
		$contenus[] = controle_site_fr_contenu( get_post( $choisi ) ) + array( 'seul' => true );
	}

	return array(
		'nom'       => html_entity_decode( get_bloginfo( 'name' ), ENT_QUOTES, 'UTF-8' ),
		'accueil'   => home_url( '/' ),
		'plan'      => get_sitemap_url( 'index' ),
		'types'     => $types,
		'contenus'  => $contenus,
		'max'       => CONTROLE_SITE_FR_MAX,
		'choisi'    => $choisi,
		// Without this right, WordPress filters the HTML on save: some content could be lost, so we do not offer to save.
		'corriger'  => current_user_can( 'unfiltered_html' ),
		'apparence' => current_user_can( 'edit_theme_options' ) ? admin_url( wp_is_block_theme() ? 'site-editor.php' : 'nav-menus.php' ) : '',
		'style'     => add_query_arg( 'ver', CONTROLE_SITE_FR_VERSION, plugins_url( 'controle-site-fr.css', __FILE__ ) ),
	);
}

/**
 * Published items are public. The others are shown only to people who may edit them: an editor has no right on the draft products of a shop.
 *
 * @param WP_Post $contenu The item.
 * @return bool
 */
function controle_site_fr_permis( $contenu ) {
	return 'publish' === $contenu->post_status || current_user_can( 'edit_post', $contenu->ID );
}

/**
 * Can this single item be read? Not from the bin, and not behind a password: even its author gets the password form.
 *
 * @param WP_Post|null $contenu The item.
 * @return bool
 */
function controle_site_fr_relisible( $contenu ) {
	return $contenu && '' === $contenu->post_password && in_array( $contenu->post_status, array_merge( CONTROLE_SITE_FR_ETATS, array( 'private' ) ), true )
		&& is_post_type_viewable( $contenu->post_type ) && controle_site_fr_permis( $contenu );
}

/**
 * Is the text of this page kept elsewhere by a page builder?
 *
 * @param int $id The page.
 * @return bool
 */
function controle_site_fr_construite( $id ) {
	foreach ( CONTROLE_SITE_FR_CONSTRUCTEURS as $cle ) {
		if ( get_post_meta( $id, $cle, true ) ) {
			return true;
		}
	}
	return false;
}

/**
 * One page, post or product, as the script wants it.
 *
 * @param WP_Post $contenu The item.
 * @return array
 */
function controle_site_fr_contenu( $contenu ) {
	$brouillon = 'publish' !== $contenu->post_status;
	$etat      = $brouillon ? __( 'brouillon', 'controle-site-fr' ) : '';
	if ( 'private' === $contenu->post_status ) {
		$etat = __( 'privé', 'controle-site-fr' );
	}
	return array(
		'id'        => $contenu->ID,
		'type'      => $contenu->post_type,
		'titre'     => html_entity_decode( wp_strip_all_tags( get_the_title( $contenu ) ), ENT_QUOTES, 'UTF-8' ),
		'url'       => $brouillon && 'private' !== $contenu->post_status ? get_preview_post_link( $contenu ) : get_permalink( $contenu ),
		'brouillon' => $brouillon,
		'etat'      => $etat,
		'modifier'  => (string) get_edit_post_link( $contenu, 'raw' ),
		'rest'      => controle_site_fr_construite( $contenu->ID ) ? '' : rest_get_route_for_post( $contenu ),
	);
}

/**
 * The pages are read without the admin bar: it is not part of the site.
 *
 * @param bool $montrer Whether WordPress would show it.
 * @return bool
 */
function controle_site_fr_sans_barre( $montrer ) {
	return isset( $_SERVER['HTTP_X_CONTROLE_SITE_FR'] ) ? false : $montrer;
}
add_filter( 'show_admin_bar', 'controle_site_fr_sans_barre', 99 );

/**
 * Before our screen saves a correction, keeps the current text as a revision: WordPress has none yet for a page that was never edited.
 *
 * @param int $id The page about to change.
 */
function controle_site_fr_garder( $id ) {
	if ( isset( $_SERVER['HTTP_X_CONTROLE_SITE_FR'] ) ) {
		wp_save_post_revision( $id );
	}
}
add_action( 'pre_post_update', 'controle_site_fr_garder' );

/**
 * Does an outgoing link still answer? A browser cannot tell for another site, so this site asks.
 */
function controle_site_fr_route() {
	register_rest_route(
		'controle-site-fr/v1',
		'/lien',
		array(
			'methods'             => 'POST',
			'callback'            => 'controle_site_fr_lien',
			// Everyone who can write, as for the link previews of WordPress itself (wp-block-editor/v1/url-details).
			'permission_callback' => function () {
				return current_user_can( 'edit_posts' );
			},
			'args'                => array(
				'adresse' => array(
					'type'              => 'string',
					'required'          => true,
					'maxLength'         => 2000,
					'validate_callback' => function ( $adresse ) {
						return in_array( wp_parse_url( $adresse, PHP_URL_SCHEME ), array( 'http', 'https' ), true ) && wp_parse_url( $adresse, PHP_URL_HOST );
					},
					'sanitize_callback' => 'sanitize_url',
				),
			),
		)
	);
}
add_action( 'rest_api_init', 'controle_site_fr_route' );

/**
 * Does this domain name still exist? Two questions, and yes when in doubt: a resolver that fails proves nothing.
 *
 * @param string $nom The domain name.
 * @return bool True only when the name is unknown for sure.
 */
function controle_site_fr_domaine_inconnu( $nom ) {
	if ( filter_var( trim( $nom, '[]' ), FILTER_VALIDATE_IP ) || gethostbyname( $nom ) !== $nom || ! function_exists( 'dns_get_record' ) ) {
		return false;
	}
	// An empty list means "no such name". A failure returns false, with a warning that is of no use here.
	return array() === @dns_get_record( $nom, DNS_A + DNS_AAAA + DNS_CNAME ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged
}

/**
 * Asks for the headers only, then for the page when the answer is "not found": some servers refuse HEAD.
 * WordPress itself refuses local addresses and unusual ports ("safe" requests): there is no answer then.
 *
 * @param WP_REST_Request $demande The request.
 * @return array The HTTP code, 0 when there is no answer, and whether the domain name is unknown.
 */
function controle_site_fr_lien( $demande ) {
	if ( controle_site_fr_domaine_inconnu( wp_parse_url( $demande['adresse'], PHP_URL_HOST ) ) ) {
		return array(
			'code'    => 0,
			'inconnu' => true,
		);
	}
	$reglages = array(
		'timeout'             => 8,
		'redirection'         => 5,
		'limit_response_size' => 1024,
		'user-agent'          => 'controle-site-fr',
	);
	$reponse  = wp_safe_remote_head( $demande['adresse'], $reglages );
	if ( in_array( wp_remote_retrieve_response_code( $reponse ), array( 404, 410 ), true ) ) {
		$reponse = wp_safe_remote_get( $demande['adresse'], $reglages );
	}
	return array(
		'code'    => (int) wp_remote_retrieve_response_code( $reponse ),
		'inconnu' => false,
	);
}

/**
 * Adds "Relire" under each page or post in the lists.
 *
 * @param string[] $actions Links already there.
 * @param WP_Post  $contenu The item.
 * @return string[]
 */
function controle_site_fr_action( $actions, $contenu ) {
	if ( current_user_can( CONTROLE_SITE_FR_DROIT ) && controle_site_fr_relisible( $contenu ) ) {
		$actions['controle-site-fr'] = sprintf(
			'<a href="%1$s" aria-label="%2$s">%3$s</a>',
			esc_url( admin_url( 'tools.php?page=controle-site-fr&contenu=' . $contenu->ID ) ),
			/* translators: %s: title of the page. */
			esc_attr( sprintf( __( 'Relire « %s »', 'controle-site-fr' ), wp_strip_all_tags( get_the_title( $contenu ) ) ) ),
			esc_html__( 'Relire', 'controle-site-fr' )
		);
	}
	return $actions;
}
add_filter( 'page_row_actions', 'controle_site_fr_action', 10, 2 );
add_filter( 'post_row_actions', 'controle_site_fr_action', 10, 2 );

/**
 * Adds "Relire le site" in the list of plugins.
 *
 * @param string[] $liens Links already there.
 * @return string[]
 */
function controle_site_fr_liens( $liens ) {
	if ( current_user_can( CONTROLE_SITE_FR_DROIT ) ) {
		array_unshift( $liens, sprintf( '<a href="%s">%s</a>', esc_url( admin_url( 'tools.php?page=controle-site-fr' ) ), esc_html__( 'Relire le site', 'controle-site-fr' ) ) );
	}
	return $liens;
}
add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), 'controle_site_fr_liens' );

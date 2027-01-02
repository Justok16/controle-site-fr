// Catalogue des règles : niveau, description (français et anglais), référence (WCAG, loi…).
// Sert à la documentation (docs/regles.md), au rapport SARIF et à l'option --regles.
import { SITE } from './adresse.js';

const W = (critere) => `WCAG 2.2 — ${critere}`;

/** @type {Record<string, { niveau: 'alerte'|'avertissement'|'info', fr: string, en: string, ref?: string }>} */
export const CATALOGUE = {
  'page/langue': { niveau: 'alerte', fr: 'La balise <html> n’a pas d’attribut lang.', en: 'The <html> element has no lang attribute.', ref: W('3.1.1') },
  'page/encodage': { niveau: 'avertissement', fr: 'Encodage des caractères non déclaré.', en: 'Character encoding is not declared.' },
  'page/telephone': { niveau: 'alerte', fr: 'Pas de balise viewport : page minuscule sur téléphone.', en: 'No viewport meta tag: the page is tiny on mobile.' },
  'page/titre': { niveau: 'alerte', fr: 'Page sans titre (<title>).', en: 'Page without a <title>.', ref: W('2.4.2') },
  'page/titre-long': { niveau: 'info', fr: 'Titre de plus de 65 caractères, coupé par Google.', en: 'Title longer than 65 characters, truncated by Google.' },
  'page/titre-en-double': { niveau: 'avertissement', fr: 'Même titre sur plusieurs pages.', en: 'Same title on several pages.', ref: W('2.4.2') },
  'page/description': { niveau: 'avertissement', fr: 'Pas de meta description.', en: 'No meta description.' },
  'page/description-longue': { niveau: 'info', fr: 'Meta description de plus de 160 caractères.', en: 'Meta description longer than 160 characters.' },
  'page/h1': { niveau: 'avertissement', fr: 'Aucun titre principal <h1>.', en: 'No <h1> heading.', ref: W('1.3.1') },
  'page/h1-multiple': { niveau: 'info', fr: 'Plusieurs titres principaux <h1>.', en: 'Several <h1> headings.' },

  'typo/espace-avant-ponctuation': { niveau: 'avertissement', fr: 'Espace insécable manquante avant : ; ! ? ou ».', en: 'Missing non-breaking space before : ; ! ? or » (French typography).' },
  'typo/espace-insecable': { niveau: 'info', fr: 'Espace ordinaire avant : ; ! ? ou » (le signe peut passer seul à la ligne).', en: 'Regular space before : ; ! ? or » (the sign may wrap alone).' },
  'typo/espace-apres-guillemet': { niveau: 'avertissement', fr: 'Espace insécable manquante après «.', en: 'Missing non-breaking space after «.' },
  'typo/guillemets-droits': { niveau: 'info', fr: 'Guillemets droits "…" au lieu de « … ».', en: 'Straight quotes "…" instead of French « … ».' },
  'typo/points-de-suspension': { niveau: 'info', fr: 'Trois points ... au lieu du caractère ….', en: 'Three dots ... instead of the … character.' },

  'brouillon/texte-oublie': { niveau: 'alerte', fr: 'Texte de brouillon oublié (lorem ipsum, TODO, « Votre texte ici », {{ variable }}…).', en: 'Leftover placeholder text (lorem ipsum, TODO, template variables…).' },
  'brouillon/lien-exemple': { niveau: 'alerte', fr: 'Lien vers une adresse d’exemple (exemple.fr, example.com…).', en: 'Link to a sample address (example.com…).' },
  'orthographe/mot-inconnu': { niveau: 'info', fr: 'Mot absent du dictionnaire français — avec --orthographe.', en: 'Word not in the French dictionary — with --orthographe.' },

  'images/alt-absent': { niveau: 'alerte', fr: 'Image sans texte alternatif.', en: 'Image without alt text.', ref: W('1.1.1') },
  'images/alt-inutile': { niveau: 'avertissement', fr: 'Texte alternatif qui ne décrit pas l’image (nom de fichier, « image »…).', en: 'Alt text that does not describe the image (file name, "image"…).', ref: W('1.1.1') },
  'images/alt-vide-dans-lien': { niveau: 'alerte', fr: 'Image seule dans un lien avec alt vide : le lien n’a pas de nom.', en: 'Image alone in a link with empty alt: the link has no name.', ref: W('2.4.4') },
  'images/src-vide': { niveau: 'alerte', fr: 'Image sans adresse (src vide).', en: 'Image with an empty src.' },
  'images/fichier-absent': { niveau: 'alerte', fr: 'Fichier image introuvable.', en: 'Image file not found.' },
  'images/illisible': { niveau: 'avertissement', fr: 'Fichier image illisible ou abîmé.', en: 'Unreadable or corrupt image file.' },
  'images/floue': { niveau: 'avertissement', fr: 'Image plus petite que sa taille d’affichage : floue.', en: 'Image smaller than its displayed size: blurry.' },
  'images/nettete-telephone': { niveau: 'info', fr: 'Image pas assez grande pour les écrans haute densité.', en: 'Image not large enough for high-density screens.' },
  'images/dimensions-absentes': { niveau: 'info', fr: 'Image sans attributs width et height : la page saute au chargement (CLS).', en: 'Image without width and height attributes: layout shift while loading (CLS).' },
  'images/poids': { niveau: 'avertissement', fr: 'Image de plus de 500 ko.', en: 'Image over 500 kB.' },

  'liens/sans-nom': { niveau: 'alerte', fr: 'Lien sans texte.', en: 'Link without text.', ref: W('2.4.4') },
  'liens/vide': { niveau: 'avertissement', fr: 'Lien qui ne mène nulle part (#, javascript:, vide).', en: 'Link that goes nowhere (#, javascript:, empty).' },
  'liens/texte-vague': { niveau: 'info', fr: 'Texte de lien trop vague (« cliquez ici », « en savoir plus »…).', en: 'Non-descriptive link text (“click here”, “read more”…).', ref: W('2.4.4') },
  'liens/page-orpheline': { niveau: 'info', fr: 'Aucune autre page du site ne mène à cette page.', en: 'No other page of the site links to this page.' },
  'liens/telephone': { niveau: 'alerte', fr: 'Lien tel: mal écrit.', en: 'Malformed tel: link.' },
  'liens/courriel': { niveau: 'alerte', fr: 'Lien mailto: mal écrit.', en: 'Malformed mailto: link.' },
  'liens/http': { niveau: 'info', fr: 'Lien en http:// au lieu de https://.', en: 'http:// link instead of https://.' },
  'liens/nouvel-onglet': { niveau: 'info', fr: 'Lien externe target="_blank" sans rel="noopener".', en: 'External target="_blank" link without rel="noopener".' },
  'liens/ancre-absente': { niveau: 'avertissement', fr: 'Ancre #… inexistante.', en: 'Missing #anchor target.' },
  'liens/page-introuvable': { niveau: 'alerte', fr: 'Lien interne cassé.', en: 'Broken internal link.' },
  'liens/fichier-introuvable': { niveau: 'alerte', fr: 'Feuille de style, script, icône ou vidéo introuvable.', en: 'Missing stylesheet, script, icon or video file.' },
  'liens/externe-introuvable': { niveau: 'alerte', fr: 'Lien externe cassé (404, 410) — avec --externe.', en: 'Broken external link (404, 410) — with --externe.' },
  'liens/externe-erreur': { niveau: 'avertissement', fr: 'Site externe en erreur (5xx ou autre) — avec --externe.', en: 'External site returns an error (5xx or other) — with --externe.' },
  'liens/externe-injoignable': { niveau: 'avertissement', fr: 'Site externe injoignable (domaine, connexion, certificat, délai) — avec --externe.', en: 'External site unreachable (DNS, connection, certificate, timeout) — with --externe.' },

  'telephone/non-cliquable': { niveau: 'info', fr: 'Numéro de téléphone affiché sans lien tel:.', en: 'Phone number shown without a tel: link.' },

  'formulaires/champ-sans-nom': { niveau: 'avertissement', fr: 'Champ de formulaire sans étiquette.', en: 'Form field without a label.', ref: W('1.3.1, 4.1.2') },
  'formulaires/donnees-personnelles': { niveau: 'avertissement', fr: 'Formulaire sans lien vers la politique de confidentialité.', en: 'Form without a link to the privacy policy.', ref: 'RGPD / GDPR, art. 13' },

  'vie-privee/traceur-sans-consentement': { niveau: 'avertissement', fr: 'Traceur (Google Analytics, pixel Meta, YouTube…) chargé sans outil de consentement aux cookies.', en: 'Tracker (Google Analytics, Meta Pixel, YouTube…) loaded without a cookie consent tool.', ref: 'Loi Informatique et Libertés, art. 82 / ePrivacy, art. 5(3)' },

  'accessibilite/zoom-bloque': { niveau: 'alerte', fr: 'Zoom bloqué sur téléphone.', en: 'Zoom disabled on mobile.', ref: W('1.4.4') },
  'accessibilite/langue-invalide': { niveau: 'avertissement', fr: 'Code de langue invalide.', en: 'Invalid language code.', ref: W('3.1.1, 3.1.2') },
  'accessibilite/bouton-sans-nom': { niveau: 'alerte', fr: 'Bouton sans nom accessible.', en: 'Button without an accessible name.', ref: W('4.1.2') },
  'accessibilite/cadre-sans-titre': { niveau: 'avertissement', fr: 'Cadre <iframe> sans titre.', en: '<iframe> without a title.', ref: W('4.1.2') },
  'accessibilite/son-automatique': { niveau: 'avertissement', fr: 'Lecture automatique avec le son.', en: 'Autoplay with sound.', ref: W('1.4.2') },
  'accessibilite/id-en-double': { niveau: 'avertissement', fr: 'Identifiant id utilisé plusieurs fois.', en: 'Duplicate id.' },
  'accessibilite/titre-saute': { niveau: 'info', fr: 'Niveau de titre sauté (h2 puis h4).', en: 'Skipped heading level (h2 then h4).', ref: W('1.3.1') },

  'referencement/robots-bloque-tout': { niveau: 'alerte', fr: 'robots.txt interdit tout le site aux moteurs de recherche.', en: 'robots.txt blocks the whole site from search engines.' },
  'referencement/plan-absent': { niveau: 'info', fr: 'Pas de plan du site sitemap.xml.', en: 'No sitemap.xml.' },
  'referencement/plan-page-introuvable': { niveau: 'avertissement', fr: 'sitemap.xml cite une page inexistante.', en: 'sitemap.xml lists a missing page.' },
  'referencement/plan-page-oubliee': { niveau: 'info', fr: 'Page absente de sitemap.xml.', en: 'Page missing from sitemap.xml.' },
  'referencement/plan-page-noindex': { niveau: 'avertissement', fr: 'Page citée dans sitemap.xml mais marquée noindex.', en: 'Page listed in sitemap.xml but marked noindex.' },
  'referencement/plan-date-invalide': { niveau: 'avertissement', fr: 'Date <lastmod> mal écrite dans sitemap.xml.', en: 'Malformed <lastmod> date in sitemap.xml.' },
  'referencement/plan-date-future': { niveau: 'avertissement', fr: 'Date <lastmod> dans le futur dans sitemap.xml.', en: 'Future <lastmod> date in sitemap.xml.' },
  'referencement/llms-lien-introuvable': { niveau: 'avertissement', fr: 'llms.txt cite une page inexistante.', en: 'llms.txt links to a missing page.' },
  'referencement/canonique-multiple': { niveau: 'avertissement', fr: 'Plusieurs balises rel="canonical" dans la page.', en: 'Several rel="canonical" tags in the page.' },
  'referencement/entete-coupe': { niveau: 'avertissement', fr: 'Image, cadre ou texte égaré dans `<head>` : Google ignore ce qui suit.', en: 'Stray image, iframe or text in `<head>`: Google ignores the metadata after it.' },
  'referencement/canonique-invalide': { niveau: 'avertissement', fr: 'Adresse canonique vide ou incomplète (pas en https://…).', en: 'Empty or relative canonical URL.' },
  'referencement/donnees-structurees-illisibles': { niveau: 'avertissement', fr: 'Données structurées JSON-LD illisibles (JSON mal écrit).', en: 'Unparseable JSON-LD structured data.' },
  'referencement/hreflang-invalide': { niveau: 'avertissement', fr: 'Code de langue hreflang invalide (en_GB, uk…).', en: 'Invalid hreflang language code.' },

  'legal/mentions-legales': { niveau: 'avertissement', fr: 'Pas de page « Mentions légales ».', en: 'No "Mentions légales" (legal notice) page.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/numero-absent': { niveau: 'avertissement', fr: 'Aucun numéro d’immatriculation (SIREN, SIRET, RCS, RNE).', en: 'No French company registration number.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/hebergeur-absent': { niveau: 'avertissement', fr: 'Mentions légales sans hébergeur.', en: 'Legal notice does not name the hosting provider.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/directeur-publication-absent': { niveau: 'avertissement', fr: 'Mentions légales sans directeur de la publication.', en: 'Legal notice does not name the publication director.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/telephone-absent': { niveau: 'avertissement', fr: 'Mentions légales sans numéro de téléphone.', en: 'Legal notice has no phone number.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/article-perime': { niveau: 'info', fr: 'Mentions légales qui citent l’ancien article 6 de la LCEN au lieu de l’article 1-1.', en: 'Legal notice cites the former LCEN article 6 instead of article 1-1.', ref: 'Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)' },
  'legal/numero-invalide': { niveau: 'alerte', fr: 'SIREN ou SIRET dont la clé de contrôle est fausse.', en: 'SIREN or SIRET with an invalid checksum.' },
};

/** Ancre de la règle, la même dans docs/regles.md (GitHub retire « / ») et sur le site. */
export const ancre = (id) => id.replace(/\//g, '');
export const URL_DOC = `${SITE}regles`;

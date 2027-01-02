# Règles · Rules

<!-- Fichier généré par scripts/doc-regles.js : ne pas modifier à la main. -->

73 règles. Chacune peut être ignorée avec `--ignorer <règle>`, dans `.controle-site-fr.json` ou avec un commentaire `<!-- controle-site-fr ignorer-ligne-suivante <règle> -->`.

*73 rules. Each can be disabled with `--ignorer <rule>`, in `.controle-site-fr.json`, or with an HTML comment `<!-- controle-site-fr ignorer-ligne-suivante <rule> -->`.*

## Page (`page`)

### page/langue

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 3.1.1

La balise &lt;html&gt; n’a pas d’attribut lang.

*The &lt;html&gt; element has no lang attribute.*

### page/encodage

**Niveau · Level :** attention · *warning*

Encodage des caractères non déclaré.

*Character encoding is not declared.*

### page/telephone

**Niveau · Level :** alerte · *error*

Pas de balise viewport : page minuscule sur téléphone.

*No viewport meta tag: the page is tiny on mobile.*

### page/titre

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 2.4.2

Page sans titre (&lt;title&gt;).

*Page without a &lt;title&gt;.*

### page/titre-long

**Niveau · Level :** conseil · *note*

Titre de plus de 65 caractères, coupé par Google.

*Title longer than 65 characters, truncated by Google.*

### page/titre-en-double

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 2.4.2

Même titre sur plusieurs pages.

*Same title on several pages.*

### page/description

**Niveau · Level :** attention · *warning*

Pas de meta description.

*No meta description.*

### page/description-longue

**Niveau · Level :** conseil · *note*

Meta description de plus de 160 caractères.

*Meta description longer than 160 characters.*

### page/h1

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 1.3.1

Aucun titre principal &lt;h1&gt;.

*No &lt;h1&gt; heading.*

### page/h1-multiple

**Niveau · Level :** conseil · *note*

Plusieurs titres principaux &lt;h1&gt;.

*Several &lt;h1&gt; headings.*

## Typographie française (`typo`)

### typo/espace-avant-ponctuation

**Niveau · Level :** attention · *warning*

Espace insécable manquante avant : ; ! ? ou ».

*Missing non-breaking space before : ; ! ? or » (French typography).*

### typo/espace-insecable

**Niveau · Level :** conseil · *note*

Espace ordinaire avant : ; ! ? ou » (le signe peut passer seul à la ligne).

*Regular space before : ; ! ? or » (the sign may wrap alone).*

### typo/espace-apres-guillemet

**Niveau · Level :** attention · *warning*

Espace insécable manquante après «.

*Missing non-breaking space after «.*

### typo/guillemets-droits

**Niveau · Level :** conseil · *note*

Guillemets droits "…" au lieu de « … ».

*Straight quotes "…" instead of French « … ».*

### typo/points-de-suspension

**Niveau · Level :** conseil · *note*

Trois points ... au lieu du caractère ….

*Three dots ... instead of the … character.*

## Brouillon (`brouillon`)

### brouillon/texte-oublie

**Niveau · Level :** alerte · *error*

Texte de brouillon oublié (lorem ipsum, TODO, « Votre texte ici », {{ variable }}…).

*Leftover placeholder text (lorem ipsum, TODO, template variables…).*

### brouillon/lien-exemple

**Niveau · Level :** alerte · *error*

Lien vers une adresse d’exemple (exemple.fr, example.com…).

*Link to a sample address (example.com…).*

## Orthographe (`orthographe`)

### orthographe/mot-inconnu

**Niveau · Level :** conseil · *note*

Mot absent du dictionnaire français — avec --orthographe.

*Word not in the French dictionary — with --orthographe.*

## Images (`images`)

### images/alt-absent

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 1.1.1

Image sans texte alternatif.

*Image without alt text.*

### images/alt-inutile

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 1.1.1

Texte alternatif qui ne décrit pas l’image (nom de fichier, « image »…).

*Alt text that does not describe the image (file name, "image"…).*

### images/alt-vide-dans-lien

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 2.4.4

Image seule dans un lien avec alt vide : le lien n’a pas de nom.

*Image alone in a link with empty alt: the link has no name.*

### images/src-vide

**Niveau · Level :** alerte · *error*

Image sans adresse (src vide).

*Image with an empty src.*

### images/fichier-absent

**Niveau · Level :** alerte · *error*

Fichier image introuvable.

*Image file not found.*

### images/illisible

**Niveau · Level :** attention · *warning*

Fichier image illisible ou abîmé.

*Unreadable or corrupt image file.*

### images/floue

**Niveau · Level :** attention · *warning*

Image plus petite que sa taille d’affichage : floue.

*Image smaller than its displayed size: blurry.*

### images/nettete-telephone

**Niveau · Level :** conseil · *note*

Image pas assez grande pour les écrans haute densité.

*Image not large enough for high-density screens.*

### images/dimensions-absentes

**Niveau · Level :** conseil · *note*

Image sans attributs width et height : la page saute au chargement (CLS).

*Image without width and height attributes: layout shift while loading (CLS).*

### images/poids

**Niveau · Level :** attention · *warning*

Image de plus de 500 ko.

*Image over 500 kB.*

## Liens (`liens`)

### liens/sans-nom

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 2.4.4

Lien sans texte.

*Link without text.*

### liens/vide

**Niveau · Level :** attention · *warning*

Lien qui ne mène nulle part (#, javascript:, vide).

*Link that goes nowhere (#, javascript:, empty).*

### liens/texte-vague

**Niveau · Level :** conseil · *note*  
**Référence · Reference :** WCAG 2.2 — 2.4.4

Texte de lien trop vague (« cliquez ici », « en savoir plus »…).

*Non-descriptive link text (“click here”, “read more”…).*

### liens/page-orpheline

**Niveau · Level :** conseil · *note*

Aucune autre page du site ne mène à cette page.

*No other page of the site links to this page.*

### liens/telephone

**Niveau · Level :** alerte · *error*

Lien tel: mal écrit.

*Malformed tel: link.*

### liens/courriel

**Niveau · Level :** alerte · *error*

Lien mailto: mal écrit.

*Malformed mailto: link.*

### liens/http

**Niveau · Level :** conseil · *note*

Lien en http:// au lieu de https://.

*http:// link instead of https://.*

### liens/nouvel-onglet

**Niveau · Level :** conseil · *note*

Lien externe target="_blank" sans rel="noopener".

*External target="_blank" link without rel="noopener".*

### liens/ancre-absente

**Niveau · Level :** attention · *warning*

Ancre #… inexistante.

*Missing #anchor target.*

### liens/page-introuvable

**Niveau · Level :** alerte · *error*

Lien interne cassé.

*Broken internal link.*

### liens/fichier-introuvable

**Niveau · Level :** alerte · *error*

Feuille de style, script, icône ou vidéo introuvable.

*Missing stylesheet, script, icon or video file.*

### liens/externe-introuvable

**Niveau · Level :** alerte · *error*

Lien externe cassé (404, 410) — avec --externe.

*Broken external link (404, 410) — with --externe.*

### liens/externe-erreur

**Niveau · Level :** attention · *warning*

Site externe en erreur (5xx ou autre) — avec --externe.

*External site returns an error (5xx or other) — with --externe.*

### liens/externe-injoignable

**Niveau · Level :** attention · *warning*

Site externe injoignable (domaine, connexion, certificat, délai) — avec --externe.

*External site unreachable (DNS, connection, certificate, timeout) — with --externe.*

## Téléphone (`telephone`)

### telephone/non-cliquable

**Niveau · Level :** conseil · *note*

Numéro de téléphone affiché sans lien tel:.

*Phone number shown without a tel: link.*

## Formulaires (`formulaires`)

### formulaires/champ-sans-nom

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 1.3.1, 4.1.2

Champ de formulaire sans étiquette.

*Form field without a label.*

### formulaires/donnees-personnelles

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** RGPD / GDPR, art. 13

Formulaire sans lien vers la politique de confidentialité.

*Form without a link to the privacy policy.*

## Vie privée (`vie-privee`)

### vie-privee/traceur-sans-consentement

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi Informatique et Libertés, art. 82 / ePrivacy, art. 5(3)

Traceur (Google Analytics, pixel Meta, YouTube…) chargé sans outil de consentement aux cookies.

*Tracker (Google Analytics, Meta Pixel, YouTube…) loaded without a cookie consent tool.*

## Accessibilité (`accessibilite`)

### accessibilite/zoom-bloque

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 1.4.4

Zoom bloqué sur téléphone.

*Zoom disabled on mobile.*

### accessibilite/langue-invalide

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 3.1.1, 3.1.2

Code de langue invalide.

*Invalid language code.*

### accessibilite/bouton-sans-nom

**Niveau · Level :** alerte · *error*  
**Référence · Reference :** WCAG 2.2 — 4.1.2

Bouton sans nom accessible.

*Button without an accessible name.*

### accessibilite/cadre-sans-titre

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 4.1.2

Cadre &lt;iframe&gt; sans titre.

*&lt;iframe&gt; without a title.*

### accessibilite/son-automatique

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** WCAG 2.2 — 1.4.2

Lecture automatique avec le son.

*Autoplay with sound.*

### accessibilite/id-en-double

**Niveau · Level :** attention · *warning*

Identifiant id utilisé plusieurs fois.

*Duplicate id.*

### accessibilite/titre-saute

**Niveau · Level :** conseil · *note*  
**Référence · Reference :** WCAG 2.2 — 1.3.1

Niveau de titre sauté (h2 puis h4).

*Skipped heading level (h2 then h4).*

## Référencement (`referencement`)

### referencement/robots-bloque-tout

**Niveau · Level :** alerte · *error*

robots.txt interdit tout le site aux moteurs de recherche.

*robots.txt blocks the whole site from search engines.*

### referencement/plan-absent

**Niveau · Level :** conseil · *note*

Pas de plan du site sitemap.xml.

*No sitemap.xml.*

### referencement/plan-page-introuvable

**Niveau · Level :** attention · *warning*

sitemap.xml cite une page inexistante.

*sitemap.xml lists a missing page.*

### referencement/plan-page-oubliee

**Niveau · Level :** conseil · *note*

Page absente de sitemap.xml.

*Page missing from sitemap.xml.*

### referencement/plan-page-noindex

**Niveau · Level :** attention · *warning*

Page citée dans sitemap.xml mais marquée noindex.

*Page listed in sitemap.xml but marked noindex.*

### referencement/plan-date-invalide

**Niveau · Level :** attention · *warning*

Date &lt;lastmod&gt; mal écrite dans sitemap.xml.

*Malformed &lt;lastmod&gt; date in sitemap.xml.*

### referencement/plan-date-future

**Niveau · Level :** attention · *warning*

Date &lt;lastmod&gt; dans le futur dans sitemap.xml.

*Future &lt;lastmod&gt; date in sitemap.xml.*

### referencement/llms-lien-introuvable

**Niveau · Level :** attention · *warning*

llms.txt cite une page inexistante.

*llms.txt links to a missing page.*

### referencement/canonique-multiple

**Niveau · Level :** attention · *warning*

Plusieurs balises rel="canonical" dans la page.

*Several rel="canonical" tags in the page.*

### referencement/entete-coupe

**Niveau · Level :** attention · *warning*

Image, cadre ou texte égaré dans `&lt;head&gt;` : Google ignore ce qui suit.

*Stray image, iframe or text in `&lt;head&gt;`: Google ignores the metadata after it.*

### referencement/canonique-invalide

**Niveau · Level :** attention · *warning*

Adresse canonique vide ou incomplète (pas en https://…).

*Empty or relative canonical URL.*

### referencement/donnees-structurees-illisibles

**Niveau · Level :** attention · *warning*

Données structurées JSON-LD illisibles (JSON mal écrit).

*Unparseable JSON-LD structured data.*

### referencement/hreflang-invalide

**Niveau · Level :** attention · *warning*

Code de langue hreflang invalide (en_GB, uk…).

*Invalid hreflang language code.*

## Mentions légales (`legal`)

### legal/mentions-legales

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Pas de page « Mentions légales ».

*No "Mentions légales" (legal notice) page.*

### legal/numero-absent

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Aucun numéro d’immatriculation (SIREN, SIRET, RCS, RNE).

*No French company registration number.*

### legal/hebergeur-absent

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Mentions légales sans hébergeur.

*Legal notice does not name the hosting provider.*

### legal/directeur-publication-absent

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Mentions légales sans directeur de la publication.

*Legal notice does not name the publication director.*

### legal/telephone-absent

**Niveau · Level :** attention · *warning*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Mentions légales sans numéro de téléphone.

*Legal notice has no phone number.*

### legal/article-perime

**Niveau · Level :** conseil · *note*  
**Référence · Reference :** Loi n° 2004-575 (LCEN), art. 1-1 (depuis la loi SREN du 21 mai 2024)

Mentions légales qui citent l’ancien article 6 de la LCEN au lieu de l’article 1-1.

*Legal notice cites the former LCEN article 6 instead of article 1-1.*

### legal/numero-invalide

**Niveau · Level :** alerte · *error*

SIREN ou SIRET dont la clé de contrôle est fausse.

*SIREN or SIRET with an invalid checksum.*

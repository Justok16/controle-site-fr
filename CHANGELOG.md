# Journal des versions

## À paraître

- **Son automatique** (`accessibilite/son-automatique`). Un avertissement signale les vidéos et les fichiers audio qui peuvent démarrer avec le son dès l’ouverture de la page.
- **Contribuer devient plus simple** : un guide pas à pas dans [CONTRIBUTING.md](CONTRIBUTING.md), des tickets pour commencer, et une seule commande, `npm run docs`, qui remet à jour la documentation et les nombres des README. Sous Windows, elle ne faisait rien. Une règle sans explication est maintenant nommée, au lieu d’une erreur incompréhensible.
- **Nouvelle page** [Presse et vidéo](https://controle-site.dig16.fr/presse) : un film de démonstration en largeur et en hauteur, des images, des textes prêts à copier et les chiffres de l’étude, à reprendre librement. Le film est aussi en haut du README ; `scripts/film.mjs` le refait sur le vrai outil.
- Version en ligne : une même adresse demandée par plusieurs personnes n’est lue qu’une fois, et chacune reçoit le rapport. Il dit de quand date la lecture, avec un bouton pour en faire une neuve. Avant, la cinquième demande de la minute était refusée.
- Version en ligne : `/index.html` et `/` sont reconnues comme une seule page quand elles disent la même chose. L’accueil était lu deux fois, et ses fautes comptées en double. Trouvé en filmant l’outil.
- Rapport en ligne : une image introuvable se voit enfin dans la page corrigée, à sa place et à sa taille, au lieu d’un cadre vide.
- Extension WordPress 1.1.1 : elle reçoit ces deux dernières corrections.
- Version en ligne : si notre serveur ne répond pas, la page propose de relire le dossier ou le code du site dans le navigateur, sans lui.
- Le menu du site mène à GitHub.
- **L’extension WordPress relit pendant que l’on écrit** (version 1.1.0). Un volet dans l’éditeur montre les oublis du texte, mène au bloc fautif, corrige la typographie d’un clic et vérifie les liens. Le même contrôle s’affiche avant de publier, sans rien bloquer.
- **Nouvelle page** [Nouveautés](https://controle-site.dig16.fr/nouveautes), avec son fil Atom. Google et Bing sont prévenus à chaque nouveauté.
- Accueil : sous le champ, deux lignes au lieu de quatre. Sur un petit téléphone, les traits de crayon de la feuille tombent sur le bon mot.
- **L’extension WordPress** : tout le site relu depuis l’administration, brouillons compris, avec un lien vers la page à modifier et la typographie corrigée en un clic. Gratuite, sans compte, rien n’est envoyé. Elle se télécharge et s’essaie en ligne sur [sa page](https://controle-site.dig16.fr/extension-wordpress).
- Un bouton nommé par un script (`data-wp-bind--aria-label`, `:aria-label`, `x-text`…) n’est plus signalé « Bouton sans nom ». Les thèmes récents de WordPress étaient accusés à tort pour leur loupe.
- Version en ligne : la lecture d’un site est partagée avec l’extension, règle pour règle.
- Rapport en ligne : une page qui répond par une erreur, ou ne répond pas, est nommée au lieu d’être passée sous silence. Si les mentions légales n’ont pas pu être lues, le bilan écrit « Non relues » et non plus « Rien à signaler ».
- **Deux nouvelles pages, en espagnol et en allemand** : [Botón de desistimiento](https://controle-site.dig16.fr/es/boton-de-desistimiento) (loi espagnole, à partir du 25 janvier 2027) et [Widerrufsbutton prüfen](https://controle-site.dig16.fr/de/widerrufsbutton-pruefen) (Allemagne depuis le 19 juin 2026, Autriche depuis le 1er octobre). Chacune vérifie une boutique dans sa langue, donne les mots de sa propre loi, les textes à copier, et le réglage de plateformes courantes : Shopware, STRATO, SiteGround, WooCommerce, Shopify.
- Bouton de rétractation : les boutiques en catalan, en galicien et en basque sont comprises. Le lien répété au bas de chaque page n’est plus pris pour une clause des conditions de vente, et toutes les pages de conditions lues comptent, pas seulement la première.
- Bouton de rétractation : la phrase officielle à ajouter aux conditions de vente est reconnue dans les 24 langues de l’Union. Le modèle allemand d’avant le bouton (« wenn Sie diesen Vertrag widerrufen ») n’est plus pris pour elle. Un formulaire à télécharger n’est pas un bouton, et une fiche produit n’est pas un formulaire. Trouvé en relisant de vraies boutiques.
- Page anglaise du bouton de rétractation : ses deux grands tableaux ont une recherche, et tiennent sur un téléphone.
- Site : un menu des langues, quand une page existe dans plus de deux langues.
- **Nouvelle page** [Ligne de commande](https://controle-site.dig16.fr/controler-site-ligne-de-commande) : la commande, ses options, et de quoi bloquer une mise en ligne fautive avec GitHub, GitLab ou Jenkins. L’accueil, plus court, y renvoie.
- Rapport en ligne : les numéros posés sur la vraie page se touchent, et un trait les relie à leur annotation. « Tout le site » rassemble ce qui ne tient à aucune page. Les filtres restent en haut de l’écran. La correction la plus urgente est nommée dès le début.
- Version en ligne : une adresse vide, incomplète, ou une adresse e-mail donnée à la place d’un site, se dit sous le champ, avec ce qu’il faut écrire.
- Site : sur l’accueil, une feuille corrigée au crayon montre ce que fait l’outil. Le sommaire des guides suit la lecture.
- **Nouvelle page, en anglais, pour toute l’Union européenne** : [EU withdrawal button checker](https://controle-site.dig16.fr/en/eu-withdrawal-button-checker). L’outil cherche le bouton de rétractation d’une boutique dans les 24 langues officielles. La page donne les mots officiels de chaque langue, la date où il devient obligatoire dans 24 pays (lue dans la loi de chacun), les trois pays qui ont choisi d’autres mots, et une mesure dans cinq pays. Les mots, les dates et les sources se téléchargent aussi [en un fichier JSON](https://controle-site.dig16.fr/en/eu-withdrawal-button.json), libre de réemploi avec un lien.
- **Nouvelle page** [Bouton de rétractation](https://controle-site.dig16.fr/bouton-retractation-obligatoire) : obligatoire depuis le 19 juin 2026 pour vendre en ligne à des particuliers. On donne l’adresse de la boutique, l’outil cherche le lien, le formulaire et la phrase des conditions de vente. Un exemple à essayer, les textes à copier, et une mesure sur 359 boutiques en « .fr » : 14 % ont un lien clair dès l’accueil.
- Bouton de rétractation : quand l’outil reconnaît WooCommerce, Shopify, Wix, Squarespace ou PrestaShop, le bilan dit quoi régler, avec l’aide officielle. WooCommerce a cette option depuis la version 11.1.
- Version en ligne : elle marche aussi sur les iPhone et les Mac dont Safari date d’avant mars 2023. Un seul motif illisible pour eux arrêtait les menus et le moteur.
- Version en ligne : nouveau contrôle `en-ligne/retractation-absente`. Une boutique sans aucun moyen de se rétracter en ligne est signalée. Il se tait au moindre doute.
- **Nouvelle page** [Mon site n’apparaît pas sur Google](https://controle-site.dig16.fr/mon-site-n-apparait-pas-sur-google) : on donne l’adresse, l’outil cherche ce qui ferme le site (robots.txt, noindex, mot de passe, adresse d’origine), vérifie que ChatGPT, Claude et Perplexity peuvent le lire, puis mène à la recherche « site: ».
- **Nouvelle page** [Générer sa politique de confidentialité](https://controle-site.dig16.fr/generateur-politique-confidentialite) : on coche ce que fait le site, la page s’écrit d’après les exemples et les durées de la CNIL. Tout se passe dans le navigateur. Les coordonnées suivent depuis le générateur de mentions légales.
- **Nouvelle page** [La phrase RGPD d’un formulaire](https://controle-site.dig16.fr/mention-rgpd-formulaire-contact) : contact, commande, candidature, lettre d’information, et quand il faut une case à cocher.
- Rapport en ligne et liste des contrôles : chaque correction mène à la page qui aide à la faire (phrase à copier, générateur, guide).
- **Rapport en ligne : la vraie page, corrigée.** La page relue s’affiche dans le rapport, chaque faute entourée ou soulignée au crayon, avec un mot dans la marge et le lien vers la correction. En version ordinateur ou téléphone, page par page, pour un site en ligne comme pour un dossier. Aucun script du site relu ne s’exécute.
- Site : [les 89 contrôles](https://controle-site.dig16.fr/regles) tiennent sur une ligne chacun, à déplier, avec la part des vrais sites concernés. Une recherche ouvre la réponse. Même chose en anglais.
- Site : un menu « Outils » et, sur l’accueil, un outil par question (liens cassés, mentions légales, accessibilité, SIRET, typographie).
- Rapport en ligne : les corrections se lisent tout de suite. Les pages tiennent sur une rangée, les plus en faute d’abord, et le bilan passe à la fin. L’accueil se replie pendant la lecture.
- Rapport en ligne et serveur pour assistants IA : à gravité égale, les alertes les plus urgentes passent d’abord (site interdit à Google, site sans https, texte de brouillon, numéro faux).
- **Nouvelle page** [Tester l’accessibilité d’un site](https://controle-site.dig16.fr/tester-accessibilite-site) : 15 défauts cherchés sur 25 pages, chacun à sa ligne, avec le critère WCAG et le critère RGAA. Elle dit aussi ce qu’aucun robot ne voit, et comment le vérifier à la main.
- Site : page d’accueil plus courte sur téléphone. Les outils et les guides s’y rangent trois par rangée, comme des applications. Les tableaux des guides s’y lisent en fiches, sans glisser le doigt de côté, et « e-mail » ou « doit-il » ne se coupent plus en fin de ligne.

## 0.16.0 — 30 décembre 2026

- `legal/numero-absent` : un SIRET écrit sans le mot « SIRET » est reconnu. Un SIREN donné seulement dans le numéro de TVA devient un simple conseil, au lieu de « aucun numéro ». Trouvé en relisant 783 vraies pages de mentions légales ; [l’étude](https://controle-site.dig16.fr/etude-sites-artisans) est corrigée en conséquence.
- **Nouvelle page** [Vérifier ses mentions légales](https://controle-site.dig16.fr/verifier-mentions-legales) : ce qui y est, ce qui manque, et l’entreprise cherchée dans l’annuaire de l’État. Un numéro qui n’est que celui de l’hébergeur est signalé.
- Version en ligne : un lien « Mentions légales » qui mène à un autre site, ou à une page qui n’en est pas une, n’est plus jugé à tort. Le rapport le dit.
- Version en ligne et serveur pour assistants IA : un guide ou un générateur de mentions légales n’est plus pris pour les mentions légales du site. Trouvé en relisant notre propre site.
- Site : la page des contrôles a un sommaire par famille, qui suit la recherche. Sur téléphone, l’adresse à donner à un assistant IA n’est plus coupée.
- L’action est sur [GitHub Marketplace](https://github.com/marketplace/actions/controle-site-fr). Les exemples citent une version précise au lieu de `main`.
- Rapport Markdown : un texte qui contient `\|` ne décale plus les colonnes du tableau.

## 0.15.0 — 30 décembre 2026

- **Nouvelle adresse : [controle-site.dig16.fr](https://controle-site.dig16.fr/)**, sans « .html » à la fin des pages. L’ancienne y renvoie. Le serveur pour assistants IA garde la sienne : rien à changer dans votre assistant.
- npm : description en anglais et mots-clés plus justes, pour être trouvé aussi hors de France.
- Rapport en ligne : un nombre n’est plus séparé de son mot en fin de ligne (« 1 / point »), et une page qui n’a que des conseils porte le carré bleu des conseils, plus la coche verte.
- Site : une petite feuille corrigée au crayon rouge pour chaque guide, la même dans la liste et en haut de la page. Guides rangés par besoin (« Être en règle », « Avant de publier », « Écrire juste », « Aller plus loin »), et trois guides à lire ensuite au bas de chacun.
- Page d’accueil : la commande montre le vrai rapport du site d’essai, relu à chaque fabrication du site, et un exemple de réponse d’un assistant IA tiré du même rapport.
- Site : les zéros du texte ne sont plus barrés (ils le restent dans le code). Sur téléphone, une commande ne se coupe plus au milieu d’un nom.

## 0.14.0 — 29 décembre 2026

- Nouvelle règle `referencement/entete-coupe` : une image, un cadre, du texte ou un caractère invisible égaré dans `<head>`, ou avant lui. Google [ignore alors tout ce qui suit](https://developers.google.com/search/docs/crawling-indexing/valid-page-metadata), titre et description compris. Comparée à un vrai navigateur sur 1 163 pages d’accueil d’artisans : 8 sites touchés trouvés sur 11, aucune fausse alerte. 72 règles.
- **Node.js 22 ou plus récent** (Node 18 et 20 ne sont plus maintenus depuis avril 2025 et avril 2026). L’outil annonçait encore Node 18, mais ses composants ne l’acceptaient plus : l’installation échouait avec Yarn. `he` 2.0.0 et `image-size` 2.4.0 : résultats identiques sur 1 982 vraies pages.
- **La ligne exacte de la faute**, même au milieu d’un long paragraphe : avant, l’outil donnait la ligne où le texte commence. `legal/article-perime` donne enfin la ligne de l’article cité, au lieu de la ligne 1.
- `typo/espace-avant-ponctuation` : le guillemet fermant suivi d’une virgule ou d’un point (`« ici»,`) est vu et corrigé. Le chevron d’un fil d’Ariane n’est plus pris pour un guillemet.
- **Rapport plus court** (version en ligne) : une ligne par correction, à déplier. Les alertes sont ouvertes, le reste se lit d’un coup d’œil, et tout s’ouvre à l’impression.
- Page d’accueil : le rapport d’un site entier, fabriqué par l’outil lui-même, et un vrai exemple corrigé pour chaque famille de contrôles.
- Deux guides : [vérifier son code HTML pendant la panne du validateur W3C](https://controle-site-fr.vercel.app/verifier-code-html.html) et [quel outil gratuit teste quoi](https://controle-site-fr.vercel.app/outils-gratuits-tester-site.html), avec les limites de chacun, les nôtres comprises. En anglais, [ce que doit contenir la page « Mentions légales »](https://controle-site-fr.vercel.app/en/french-legal-notice.html) d’un site français.
- Page d’accueil trois fois plus légère : l’outil complet (360 Ko) n’est chargé qu’au premier geste. Lighthouse, lancé sur notre machine : 100 sur les trois pages mesurées.
- Sur téléphone, les tableaux larges deviennent des fiches et plus aucune commande n’est coupée.
- Dépôt : toutes les pages du site sont ouvertes dans un vrai navigateur à chaque modification (`interface/`), puis passées au validateur HTML du W3C et à axe-core. Les sources citées sont relues chaque lundi au lieu de chaque mois. Le nombre de règles, de tests et d’outils annoncé est comparé au vrai par un test.

## 0.13.0 — 29 décembre 2026

Version testée sur la page d’accueil de 1 167 vrais sites d’artisans français (tirés au hasard dans la liste publique RGE de l’ADEME, robots.txt respecté). Chaque fausse alerte trouvée est devenue un test (`test/sites-reels.test.js`).

- **Plantage corrigé** : une ancre mal encodée (`<a href="#100%">`) arrêtait tout le contrôle.
- **Dépendances** : `node-html-parser` 9.0.25, qui apporte `domutils` 4.1.2. Cela ferme 6 failles signalées (gravité jusqu’à « haute »), où une page volontairement piégée pouvait ralentir ou bloquer l’analyse. Comparé à l’ancienne version sur 1 967 vraies pages : 1 962 résultats identiques, et 5 corrigés parce que la nouvelle ne perd plus d’éléments de la page. Le forçage de `css-what` n’est plus nécessaire.
- `vie-privee/traceur-sans-consentement` : 141 accusations à tort en moins sur 289. Les bandeaux Cookie Notice, CookieYes, Complianz, Moove GDPR, Betheme, WP GDPR Compliance, Drupal, Contao, Joomla, PrestaShop, Jimdo, Tilda et les bandeaux faits maison sont reconnus. Le conseil précise qu’un bandeau chargé par Google Tag Manager est invisible pour l’outil.
- `liens/telephone` : `tel:05%2045…` et `tel://…`, que les téléphones savent lire, sont acceptés. Messages précis pour un lien d’appel vide et pour « +05… » (indicatif de pays manquant).
- `liens/sans-nom`, `images/alt-vide-dans-lien`, `accessibilite/bouton-sans-nom` : même calcul du nom accessible partout (`aria-labelledby`, nom porté par un élément intérieur), éléments cachés ignorés, un seul signalement par problème.
- `images/src-vide` : les images à chargement différé (`data-src`, `srcset`…) ne sont plus signalées ; leur fichier est maintenant vérifié.
- `liens/ancre-absente` et `liens/vide` : ancres de scripts (Elementor, `#!`, `#0`, `#:~:text=`) et liens qui servent de boutons laissés de côté.
- `liens/courriel` : plusieurs destinataires et « partager par e-mail » sans destinataire acceptés (RFC 6068).
- `page/encodage` : `charset` trouvé même après une autre balise `http-equiv` (18 fausses alertes sur 27). `page/description`, `page/telephone` et `noindex` : noms de balises en majuscules reconnus.
- `page/h1` : un titre principal jamais refermé est annoncé comme tel, au lieu de « aucun titre ».
- `referencement/canonique-multiple` : la même adresse répétée n’est plus signalée ; seules des adresses différentes se contredisent.
- `typo/espace-apres-guillemet` : seulement quand l’espace manque ; une espace ordinaire devient un conseil `typo/espace-insecable`, comme devant « ! ». Balise `<?xml ?>` et code collé dans le texte ignorés.
- `brouillon/texte-oublie` : l’étiquette de formulaire « Nom de l’entreprise » et les codes « AB-XXXX » ne sont plus pris pour des oublis.
- **Mentions légales relues sur 796 vraies pages** : « directeur de la rédaction/publication », « directeur/trice de publication », « direction de la publication », `R.C.S.`, « répertoire des métiers », « N° d’immatriculation », `0809 540 040`, `+33 (0)5…`, « stockage direct et permanent » et les mots coupés par une mise en forme (`<b>Héb</b>ergeur`) sont reconnus. Une page déclarée `lang="en"` par erreur est lue quand même. « Informations légales », « Mention légale », `/legal` et les adresses encodées comptent comme un lien vers les mentions légales. « Directeur de la publication absent » : 171 accusations à tort en moins sur 376.
- Nouvelle règle `legal/article-perime` (conseil) : les mentions légales citent l’ancien article 6 de la loi du 21 juin 2004 (LCEN). Depuis le 23 mai 2024 (loi SREN), l’identification de l’éditeur est à l’article 1-1. Sur 240 pages qui citent cette loi, 183 citent l’ancien article et aucune le nouveau. 71 règles.
- `legal/numero-absent` : une association loi 1901, qui n’est inscrite à aucun registre, n’est plus signalée.
- Les rapports SARIF et GitLab, comme `--regles`, renvoient à la page [Les règles](https://controle-site-fr.vercel.app/regles.html), qui montre pour chacune l’erreur et sa correction.
- **Un site entier avec une seule adresse** (version en ligne) : jusqu’à 25 pages et 220 liens, internes et externes, relus en direct sous vos yeux. Le rapport montre toutes les pages en planche, chaque faute à sa hauteur dans la page, et regroupe une faute répétée partout. 16 contrôles de plus sur le site en ligne : `https`, certificat, `www`, vraie page 404, version de PHP, compression, titres en double, entreprise fermée d’après l’annuaire de l’État.
- **Nouvelle page** [Liens cassés](https://controle-site-fr.vercel.app/verifier-liens-casses.html) : 60 pages, 500 liens, liste à télécharger pour Excel.
- **Site refait en entier** : 21 pages au lieu de 11, une seule source (`site/`) pour le menu, les chiffres, le plan du site et `llms.txt`. Nouveautés : page des 71 règles (français et anglais), étude sur 1 076 sites avec ses données ouvertes, générateur de mentions légales, coordonnées de 20 hébergeurs avec leurs sources. La page d’accueil relit aussi les mentions légales du site, et le rapport se partage, se copie, se télécharge et s’imprime. Mode sombre. 0 problème relevé par axe-core.
- **Contrôle d’une adresse** : les liens et les images sont maintenant vérifiés aussi (« cassé » seulement après deux réponses « introuvable »). Le rapport montre la ligne en faute, soulignée au crayon rouge, et la correction à écrire.
- **Serveur MCP public** (`https://controle-site-fr.vercel.app/mcp`) : Claude, ChatGPT, Mistral, Claude Code ou VS Code appellent l’outil eux-mêmes. Sept outils en lecture seule, sans compte ni clé, dont `controler_site` pour un site entier. Inscrit dans l’annuaire officiel MCP sous le nom `io.github.Justok16/controle-site-fr` (fiche : `server.json`).
- **Mentions légales** : page d’exemples déjà remplis (auto-entrepreneur, société, association, particulier) avec leur modèle à copier. Le générateur ajoute la mention « EI », l’e-mail et le numéro de TVA demandés par la fiche officielle, et accepte les associations.
- Dépôt : le site est construit et relu par l’outil à chaque modification (`test/site.test.js`) ; chaque mois, `scripts/fraicheur.mjs` relit les sources citées (adresses d’hébergeurs, noms de boutons des aides officielles, durées, montants), vérifie que le serveur MCP répond et que sa fiche d’annuaire est à jour, et ouvre une demande si quelque chose a changé.
- `formulaires/donnees-personnelles` : recherche reconnue par son champ ou son adresse ; politique nommée « privacy » ou « protection des données » acceptée. `telephone/non-cliquable` : les numéros de fax sont ignorés.

## 0.12.1 — 10 décembre 2026

- Dépôt : chaque version publiée a maintenant sa release GitHub, créée automatiquement avec l’archive npm et son attestation de provenance signée (Sigstore, fichier `.sigstore.json`), vérifiable avec `gh attestation verify`. Le paquet npm est publié avec sa provenance (`npm publish --provenance`).
- Sécurité du dépôt : `css-what` forcé en 8.1.0 (`overrides` de package.json) pour corriger les 3 alertes modérées signalées par `npm audit` et Dependabot (chaîne node-html-parser → css-select → css-what 6.2.2, pas encore corrigée en amont). L’outil n’analyse que des sélecteurs écrits dans son propre code, pas des sélecteurs venant des pages contrôlées.
- Dépôt : l’action « Créer les releases manquantes » n’a plus le droit d’écriture qu’au niveau de sa tâche (`permissions: read-all` en tête), selon la recommandation « Token-Permissions » d’OpenSSF Scorecard.
- Dépôt : action manuelle « Créer les releases manquantes » (onglet Actions), qui crée les étiquettes et les releases GitHub des versions déjà publiées sur npm, avec le texte de ce journal. Ne publie rien sur npm.

## 0.12.0 — 10 décembre 2026

- Nouvelle règle `referencement/llms-lien-introuvable` (avertissement) : le fichier `llms.txt`, lu par les assistants IA, cite une page du site qui n’existe pas dans le dossier. Seuls les liens vers le site lui-même sont vérifiés (domaine du plan du site, avec ou sans www, et liens relatifs). 70 règles.

## 0.11.0 — 10 décembre 2026

- Plan du site : `referencement/plan-date-invalide` (date `<lastmod>` mal écrite, « 10/12/2026 ») et `referencement/plan-date-future` (date dans le futur), deux dates que Google ignore. Testé sans refus à tort sur plus de 500 dates de vrais plans de site (lemonde.fr, cnil.fr, wordpress.org). 69 règles.
- Site de l’outil : publié par DIG16 (création de sites pour artisans en Charente), lien vers dig16.fr en pied de page, auteur DIG16 dans les données structurées, mentions légales qui renvoient à celles de l’éditeur. Page anglaise : « 67 rules » au lieu de « 57 ».

## 0.10.0 — 10 décembre 2026

- `page/description` : plus exigée sur une page marquée noindex ni sur une page d’erreur (404…), que Google ne doit pas lire. Repéré sur une page privée de dig16.fr.
- Référencement : 5 nouvelles règles (avertissements), sur le modèle des contrôles de Lighthouse et des erreurs de la Search Console. `referencement/canonique-multiple` (plusieurs adresses canoniques : Google les ignore toutes), `referencement/canonique-invalide` (adresse canonique vide ou sans https://), `referencement/donnees-structurees-illisibles` (JSON-LD mal écrit, ignoré par Google), `referencement/hreflang-invalide` (« en_GB », code de langue inconnu), `referencement/plan-page-noindex` (page citée dans sitemap.xml mais marquée noindex). Aucun faux signalement sur nos sites ni sur service-public.gouv.fr, lemonde.fr, marmiton.org, solocal.com et ouest-france.fr. 67 règles.

## 0.9.4 — 10 décembre 2026

- Nouvelle option `--orthographe` (réglage `"orthographe": true`) et règle `orthographe/mot-inconnu` (conseil) : mots absents du dictionnaire français Hunspell, avec suggestions (« apeller » → « appeler »). Noms propres, sigles, nombres, adresses et extensions de fichiers (« .ics ») laissés de côté ; mots justes du bâtiment absents du dictionnaire reconnus d'office (démoussage, remaniage, abergement…) ; réglage `motsAcceptes` pour les termes du métier. Les paquets `dictionary-fr` et `nspell` sont à installer à part, pour garder l'outil léger. Action GitHub : entrée `orthographe: true`. Demande n° 1 du projet. 62 règles.
- Correction : la ligne `<!doctype html>` n'est plus lue comme du texte visible.

## 0.9.3 — 10 décembre 2026

- Gros sites : l’outil ne garde plus toutes les pages en mémoire, une seule à la fois plus un petit résumé de chacune. Mesuré sur un site réel de 8 289 pages : 327 Mo au lieu de 2,3 Go, 13 s au lieu de 18,5 s, résultats identiques. Avant, il plantait sur une machine ou une intégration continue avec peu de mémoire.
- Intégration continue : tests aussi sous Node.js 26 (LTS « Lithium » depuis le 28 octobre 2026, calendrier officiel nodejs/Release).

## 0.9.2 — 10 décembre 2026

- `formulaires/donnees-personnelles` : plus d’alerte pour un formulaire de recherche (`role="search"`, `type="search"`, ou envoi en GET sans adresse de destination) ni pour un calcul fait dans le navigateur (champ à saisie numérique). Un formulaire avec un champ e-mail, téléphone ou message reste toujours contrôlé. Repéré sur un vrai site d’outils en ligne.

## 0.9.1 — 10 décembre 2026

- Correction : un rapport de plus de 64 Ko envoyé dans un tube (`--json | …`, `> fichier`, intégration continue) était coupé net, donc illisible. L’outil ne termine plus brutalement le programme ; le code de sortie reste le même. Test ajouté.
- Correction : `href="/de"` est trouvé quand le site a un fichier `de.html` et aussi un dossier `de/` sans `index.html` (sites multilingues sur Cloudflare Pages, Netlify, Vercel). Avant : faux « lien cassé ».
- Correction : « nom de l’entreprise », « à compléter », « titre de la page » ne sont plus pris pour un reste de gabarit dans une phrase normale (« le devis doit porter le nom de l’entreprise »). Ils le restent quand ils sont seuls ou entre crochets.

## 0.9.0 — 10 décembre 2026

- Nouvelle règle `liens/page-orpheline` (conseil) : page qu’aucune autre page du site ne relie. Ni les visiteurs ni Google ne la trouvent en naviguant. La page d’accueil, les pages `noindex` et les pages d’erreur (404…) sont ignorées. 61 règles.
- Site : menu court (outils et page « Guides ») au lieu de huit liens, pied de page avec tous les outils et guides, nouvelle page « Guides » (données structurées CollectionPage). Un test vérifie que chaque JSON-LD est valide et sans entité HTML, et que le plan du site cite toutes les pages et seulement des pages qui existent.
- Site : guide « Espace insécable » (copie en un clic, raccourcis Windows, Mac, Word, LibreOffice, Google Docs, HTML ; règles d’usage ; Excel : `SUBSTITUE` et rechercher-remplacer, SUPPRESPACE ne les retirant pas).
- Site : guide « Texte alternatif d’une image » (bons et mauvais exemples, image décorative, logo, image dans un lien, WordPress ; d’après le RGAA et le W3C), relié depuis toutes les pages, la liste de contrôle, le plan du site et `llms.txt`.

## 0.8.0 — 9 décembre 2026

- Deux nouvelles règles inspirées des audits de Lighthouse : `liens/texte-vague` (« cliquez ici », « en savoir plus », « lire la suite »… sans autre précision ; WCAG 2.4.4) et `images/dimensions-absentes` (image sans `width` et `height`, qui fait sauter la page pendant le chargement et dégrade le CLS mesuré par Google). Niveau « conseil ». 60 règles.

## 0.7.0 — 9 décembre 2026

- Nouvelle règle `vie-privee/traceur-sans-consentement` : signale Google Analytics, Google Ads, le pixel Meta, Hotjar, Microsoft Clarity, LinkedIn, TikTok, X, Pinterest, Snapchat ou une vidéo YouTube (hors youtube-nocookie.com) chargés alors qu'aucun outil de consentement n'est repéré (tarteaucitron, Axeptio, Didomi, Cookiebot, OneTrust, mode consentement de Google…). Base légale : loi Informatique et Libertés, art. 82 ; lignes directrices de la CNIL du 17 septembre 2020. Un script bloqué jusqu'au consentement (`type="text/plain"`) n'est pas signalé. 58 règles.
- Site : nouveau guide « Bandeau cookies obligatoire ? » (article 82 de la loi Informatique et Libertés, cookies dispensés de consentement selon la CNIL, solutions gratuites), relié depuis toutes les pages, le plan du site et `llms.txt`.
- Site : en-têtes de sécurité (politique de sécurité du contenu stricte sans `unsafe-inline`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `X-Frame-Options`) ; scripts et styles sortis du HTML et désormais vérifiés par ESLint ; un test garantit qu'aucun script ne revient dans les pages. Fichier `llms.txt` pour les assistants IA.
- README : `rev` de pre-commit corrigé (l'étiquette `v0.4.0` n'existait pas) ; épinglé sur le commit de la 0.6.0.

## 0.6.0 — 9 décembre 2026

- Trois nouvelles règles sur le contenu de la page « Mentions légales » (LCEN, art. 1-1) : `legal/hebergeur-absent` (exigé même pour un particulier), `legal/directeur-publication-absent` et `legal/telephone-absent`. La vraie page de mentions légales est préférée à un article qui en parle. 57 règles.
- Site : guide « Mentions légales obligatoires » (texte de loi vérifié sur Légifrance, modèle à copier) et page d'accueil en anglais (`/en/`, avec hreflang).

## 0.5.2 — 9 décembre 2026

- `--corriger` : les guillemets droits ne sont convertis que s'ils forment tous des paires propres ; un guillemet orphelin (`""id="a"`) n'est plus converti à moitié. Cas trouvé par les tests par propriétés.
- Référence légale à jour : les mentions légales relèvent de l'article 1-1 de la LCEN depuis la loi SREN du 21 mai 2024 (l'ancien article 6, III n'existe plus). Catalogue, `docs/regles.md` et rapport SARIF corrigés.
- Site : nouvelle page « Correcteur typographique gratuit » (texte corrigé en un clic, caractères à copier, raccourcis clavier) ; liste de contrôle et mentions légales du site alignées sur l'article 1-1.

## 0.5.1 — 9 décembre 2026

- Tests par propriétés (fuzzing) avec fast-check : des milliers de pages générées au hasard à chaque test. Ils ont trouvé trois cas limites de `--corriger`, corrigés : « :: » n'est plus coupé par une espace ; « » » suivi de « ! » ou « ? » est corrigé en une seule fois ; un texte qui contient du HTML mal formé (`<!…>`, `<?`) n'est plus modifié.
- Publication npm avec Node 24 (npm 11 inclus), sans installation non épinglée.

## 0.5.0 — 9 décembre 2026

- Nouveaux formats de rapport pour toutes les plateformes d'intégration : `--junit` (Jenkins, GitLab, Azure DevOps, CircleCI, Bitbucket) et `--gitlab` (GitLab Code Quality, empreintes stables même quand les lignes bougent). Option `-o, --sortie <fichier>` et commande `--init` qui crée le fichier de réglages. Exemple GitLab CI dans le README.
- Version en ligne : chaque problème affiche sa référence (critère WCAG 2.2, article de loi) et un lien vers la documentation de la règle ; bouton « Corriger la typographie » pour le code collé (espaces insécables, guillemets français, points de suspension), avec copie du code corrigé.
- Projet : code de conduite (Contributor Covenant 2.1), modèle de demande de fusion bilingue, publication npm avec attestation de provenance (le paquet prouve qu'il a été construit par GitHub Actions depuis ce dépôt).
- Commentaires de désactivation, comme avec ESLint : `<!-- controle-site-fr ignorer-ligne-suivante regle -->`, `ignorer-ligne` et `ignorer-fichier`.
- Catalogue des 54 règles, en français et en anglais, avec niveau et référence (WCAG 2.2, LCEN, RGPD) : `docs/regles.md`, option `--regles`, et descriptions dans le rapport SARIF (chaque règle renvoie vers sa documentation). Un test vérifie que le catalogue et le code restent d'accord.
- Nouvelle option `--markdown` : rapport en tableau Markdown. Dans GitHub Actions, un résumé s'affiche tout seul sur la page de la tâche (`$GITHUB_STEP_SUMMARY`). Fonction `rapportMarkdown` dans l'API.
- Mesure de la couverture des tests (`npm run couverture`, environ 98 % des lignes), affichée dans les tests automatiques.
- Projet : ESLint 10, node-html-parser 9.0.17.

## 0.4.0 — 9 décembre 2026

- Nouvelle option `--corriger` : corrige toute seule la typographie française dans les fichiers (espaces insécables avant `: ; ! ?` et dans « », guillemets droits, points de suspension). Seul le texte en français est touché ; correction idempotente. Essayée sur de vraies pages (Alsacréations, LinuxFr) : toutes les remarques `typo` disparaissent, balises intactes. Fonctions `corrigerHtml` et `corrigerTexte` dans l'API.
- Nouvelle famille `accessibilite`, rattachée aux critères WCAG 2.2 : `zoom-bloque` (1.4.4), `langue-invalide` (3.1.1), `bouton-sans-nom` (4.1.2, 1.1.1), `cadre-sans-titre` (4.1.2), `id-en-double`, `titre-saute` (1.3.1). Essayée sans faux positif sur les exemples et sur plusieurs grands sites français.
- Réglages vérifiés : un réglage inconnu ou mal typé dans `.controle-site-fr.json` est refusé avec un message clair et une suggestion. Schéma JSON fourni (`schema.json`) pour la complétion dans les éditeurs.
- Crochet [pre-commit](https://pre-commit.com) (`.pre-commit-hooks.yaml`).
- Nouvelle option `--externe` : vérifie aussi les liens vers d'autres sites (règles `liens/externe-introuvable`, `liens/externe-erreur`, `liens/externe-injoignable`). Chaque adresse est testée une fois, 8 à la fois au maximum, délai de 10 s, HEAD puis GET. Réglages `externe` et `externesIgnores` dans `.controle-site-fr.json`. Hors ligne par défaut, comme avant (ticket #2).
- Nouvelle option `--sarif` : rapport SARIF 2.1.0 pour l'onglet « Code scanning » de GitHub, GitLab et les éditeurs de code. Fonction `rapportSarif` dans l'API.
- Types TypeScript fournis (`src/index.d.ts`).
- Documentation complète en anglais (`README.en.md`).
- Tests automatiques sur Windows et Linux, avec Node.js 18, 20, 22 et 24.
- Action GitHub : `actions/setup-node` épinglée à une version précise (sécurité de la chaîne d'approvisionnement).
- Projet : vérification du code par ESLint dans les tests automatiques.
- Projet : badge OpenSSF Best Practices (niveau « passing ») et protection de la branche main (ni suppression ni réécriture de l'historique).

## 0.3.3 — 7 décembre 2026

- Sécurité : les « / » en fin de chemin sont retirés sans expression régulière, qui pouvait devenir très lente sur un chemin piégé (alertes CodeQL).
- Mise à jour de node-html-parser (7.1 → 9.0.10). Rapports identiques sur les exemples.
- Projet : analyse OpenSSF Scorecard, CodeQL, Dependabot, politique de sécurité et modèles de tickets.

## 0.3.2 — 7 décembre 2026

- Correction : le SIRET du siège de La Poste (356 000 000 00048) était signalé à tort comme invalide.
- Version en ligne : pages « Vérifier un SIRET » et « Liste de contrôle avant mise en ligne ».

## 0.3.1 — 7 décembre 2026

- Version en ligne : https://controle-site-fr.vercel.app/ (le même contrôle, dans le navigateur, sans rien installer).

## 0.3.0 — 7 décembre 2026

- Plan du site (`sitemap.xml`) : avertissement `referencement/plan-page-introuvable` quand il cite une page qui n'existe pas, conseil `referencement/plan-page-oubliee` quand il oublie une page, conseil `referencement/plan-absent` quand il n'y en a pas. Les pages `noindex` et les pages d'erreur (`404.html`) ne sont pas réclamées.
- La publication sur npm ne plante plus quand la version est déjà en ligne.

## 0.2.0 — 7 décembre 2026

- Nouvelle règle `referencement/robots-bloque-tout` : alerte quand `robots.txt` interdit tout le site aux moteurs de recherche.
- Action GitHub : `uses: Justok16/controle-site-fr@main`.
- Option `--github` : annotations sur la ligne concernée dans GitHub Actions (activée toute seule dans GitHub Actions).

## 0.1.0 — 6 décembre 2026

Première version.

- Typographie française : espaces insécables avant `: ; ! ?` et autour des guillemets, guillemets droits, points de suspension.
- Structure de la page : langue, encodage, affichage sur téléphone, titre, description, titre principal.
- Textes de brouillon oubliés : lorem ipsum, notes de travail, numéros et adresses d'exemple, variables de gabarit.
- Images : texte alternatif, fichier absent, image trop petite, image trop lourde.
- Liens : pages et fichiers introuvables, ancres absentes, liens vides, liens `tel:` et `mailto:` mal écrits.
- Téléphone : numéros français non cliquables.
- Formulaires : champs sans étiquette, information sur les données personnelles.
- Mentions légales : page absente, numéro SIREN ou SIRET à la clé de contrôle fausse.

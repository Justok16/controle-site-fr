# controle-site-fr

[![npm](https://img.shields.io/npm/v/controle-site-fr)](https://www.npmjs.com/package/controle-site-fr) [![Tests](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml/badge.svg)](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml) [![Licence MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Justok16/controle-site-fr/badge)](https://scorecard.dev/viewer/?uri=github.com/Justok16/controle-site-fr) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17715/badge)](https://www.bestpractices.dev/projects/17715)

**Relit un site internet en français et entoure chaque faute sur la vraie page, avec la correction à écrire.**

[![Démonstration : l'adresse d'un site est tapée, ses sept pages sont lues, puis la page d'accueil s'affiche avec ses fautes entourées au crayon rouge](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/demo.gif)](https://controle-site.dig16.fr/)

Liens cassés, mentions légales, SIRET, accessibilité, référencement, typographie, « lorem ipsum » oublié : plus de 80 contrôles, gratuits, sans compte et sans cookie. Logiciel libre, pensé pour les sites d'artisans, de commerçants et d'associations.

| Vous voulez… | Il suffit de… |
| --- | --- |
| relire un site entier, sans rien installer | donner son adresse sur [controle-site.dig16.fr](https://controle-site.dig16.fr/) |
| relire votre texte pendant que vous l'écrivez | installer [l'extension WordPress](https://controle-site.dig16.fr/extension-wordpress) |
| relire un dossier, ou bloquer une mise en ligne fautive | taper `npx controle-site-fr mon-site/` ou ajouter [l'action GitHub](#dans-une-vérification-automatique-github-actions) |
| le demander à Claude, ChatGPT ou Mistral | brancher [son adresse MCP](#depuis-claude-chatgpt-ou-mistral) |

Il vous sert ? Une étoile sur ce dépôt aide d'autres personnes à le trouver. Pour en parler dans une vidéo ou un article : [le film, les images et les textes](https://controle-site.dig16.fr/presse).

> *English:* a free checker for websites written in French. See the [English documentation](README.en.md).

Le rapport montre la vraie page, chaque faute entourée au crayon, avec un mot dans la marge pour la corriger :

![Rapport d'un site d'essai : la page d'accueil corrigée au crayon rouge, avec les annotations dans la marge](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/rapport-en-ligne.png)

**Pourquoi cet outil ?** En décembre 2026, il a relu l'accueil de 1 076 sites d'artisans tirés au hasard : 72 % ont au moins une alerte. [Lire l'étude, sa méthode et ses limites](https://controle-site.dig16.fr/etude-sites-artisans).

**Une seule question ? Un seul outil**, en ligne et gratuit :

- [trouver les liens cassés](https://controle-site.dig16.fr/verifier-liens-casses) de tout un site, ou [chercher pourquoi il n'apparaît pas sur Google](https://controle-site.dig16.fr/mon-site-n-apparait-pas-sur-google) ;
- [vérifier](https://controle-site.dig16.fr/verifier-mentions-legales) ou [générer](https://controle-site.dig16.fr/generateur-mentions-legales) ses mentions légales, avec des [exemples](https://controle-site.dig16.fr/exemples-mentions-legales) et les [adresses d'hébergeurs](https://controle-site.dig16.fr/adresse-hebergeur-mentions-legales) ;
- [générer sa politique de confidentialité](https://controle-site.dig16.fr/generateur-politique-confidentialite), ou la [phrase RGPD d'un formulaire](https://controle-site.dig16.fr/mention-rgpd-formulaire-contact) ;
- [tester l'accessibilité](https://controle-site.dig16.fr/tester-accessibilite-site), ou [le bouton de rétractation](https://controle-site.dig16.fr/bouton-retractation-obligatoire) d'une boutique ;
- [vérifier son code HTML sans le validateur du W3C](https://controle-site.dig16.fr/verifier-code-html), et [quel outil gratuit teste quoi](https://controle-site.dig16.fr/outils-gratuits-tester-site).

## Utilisation

Il faut [Node.js](https://nodejs.org/fr) 22 ou plus récent.

```bash
npx controle-site-fr mon-site/
```

`mon-site/` est le dossier qui contient vos fichiers `.html`. L'outil lit toutes les pages et dit la ligne, la faute et la correction :

![Exemple de rapport dans le terminal](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/demo.png)

## Dans WordPress

Une extension gratuite relit le texte pendant que l’on écrit, puis tout le site depuis l’administration. La typographie se corrige en un clic : [l’essayer ou la télécharger](https://controle-site.dig16.fr/extension-wordpress). Son code est dans le dossier [`wordpress`](https://github.com/Justok16/controle-site-fr/tree/main/wordpress).

[![Le rapport de l’extension dans l’administration de WordPress](https://controle-site.dig16.fr/apercus/wordpress-rapport-petit.webp)](https://controle-site.dig16.fr/extension-wordpress)

## Depuis Claude, ChatGPT ou Mistral

L'outil se branche aussi à un assistant IA (protocole MCP). Il est inscrit dans l'[annuaire officiel MCP](https://registry.modelcontextprotocol.io/?q=io.github.Justok16%2Fcontrole-site-fr) sous le nom `io.github.Justok16/controle-site-fr`. Adresse à coller, sans compte ni clé :

```text
https://controle-site-fr.vercel.app/mcp
```

Dans Claude Code : `claude mcp add --transport http controle-site-fr https://controle-site-fr.vercel.app/mcp`. Pour les autres assistants : [le guide pas à pas](https://controle-site.dig16.fr/assistants-ia). Sept outils, en lecture seule : `controler_site` (un site entier), `controler_page` (une page en ligne et ses liens), `controler_html` (du code pas encore publié), `modele_mentions_legales`, `adresse_hebergeur`, `verifier_siret` et `corriger_typographie`.

## Exemple

```text
index.html
  ALERTE    ligne 1    La balise <html> n’a pas d’attribut lang.  page/langue
            ✔ Écrire <html lang="fr"> : les lecteurs d’écran et Google en ont besoin.
  ATTENTION ligne 7    Il manque une espace insécable avant « ! ».  typo/espace-avant-ponctuation
            → …d: du sur-mesure à Angoulême!
            ✔ Écrire &nbsp; (ou &#8239; pour une espace fine) avant : ; ! ? et ».
  ALERTE    ligne 9    Faux texte « lorem ipsum » oublié.  brouillon/texte-oublie
            → Lorem ipsum dolor sit amet, consectetur…
  ALERTE    ligne 11   Le fichier de l’image est introuvable.  images/fichier-absent
            → images/facade.jpg
  ALERTE    ligne 13   Lien cassé : la page ou le fichier n’existe pas.  liens/page-introuvable
            → realisations.html
  ALERTE    ligne 18   Numéro SIRET invalide (la clé de contrôle ne correspond pas) : sans doute une faute de frappe.  legal/numero-invalide
            → SIRET : 123 456 789 00011

1 page contrôlée : 9 alertes, 10 avertissements, 4 conseils.
```

Le dépôt contient deux sites d'essai : `exemples/site-avec-erreurs` et `exemples/site-propre`.

## Ce qui est contrôlé

La liste complète des règles, avec leur niveau et leur référence (WCAG, loi), est [sur le site](https://controle-site.dig16.fr/regles), avec des exemples corrigés, et dans [docs/regles.md](docs/regles.md).

Trois niveaux : **alerte** (à corriger avant la mise en ligne), **attention** (à regarder), **conseil** (pour bien faire).

| Famille | Ce que l'outil cherche |
|---|---|
| `typo` | Espace insécable manquante avant `: ; ! ?` et `»`, ou après `«` ; espace ordinaire à la place d'une insécable ; guillemets droits `"…"` ; trois points `...` au lieu de `…`. |
| `page` | Langue non déclarée, encodage absent, page non adaptée au téléphone, titre absent, trop long ou en double, description absente ou trop longue, titre principal absent. |
| `brouillon` | « Lorem ipsum », notes `TODO`, « Votre texte ici », numéro de téléphone ou e-mail d'exemple, variable de gabarit `{{ … }}` non remplacée. |
| `images` | Texte alternatif absent ou inutile, fichier introuvable, image plus petite que sa taille d'affichage, image de plus de 500 ko, image sans `width` et `height` (la page saute au chargement). |
| `liens` | Page ou fichier introuvable, ancre inexistante, lien vide ou sans texte, lien `tel:` ou `mailto:` mal écrit, texte de lien trop vague (« cliquez ici »), page orpheline (aucune autre page n’y mène). |
| `telephone` | Numéro français affiché mais non cliquable. |
| `formulaires` | Champ sans étiquette, formulaire sans lien vers la politique de confidentialité. |
| `vie-privee` | Traceur (Google Analytics, pixel Meta, Hotjar, vidéo YouTube…) chargé sans outil de consentement aux cookies (loi Informatique et Libertés, art. 82). |
| `referencement` | Fichier `robots.txt` qui interdit tout le site aux moteurs de recherche (`Disallow: /` oublié après la construction). Plan du site (`sitemap.xml`) absent, qui cite une page inexistante ou qui oublie une page. Adresse canonique, hreflang ou données structurées mal écrits. Image ou cadre égaré dans `<head>`, après lequel Google ne lit plus ni titre ni description. |
| `accessibilite` | Zoom bloqué sur téléphone, code de langue invalide, bouton sans texte, cadre (`<iframe>`) sans titre, identifiant en double, niveau de titre sauté. Chaque message cite le critère [WCAG 2.2](https://www.w3.org/TR/WCAG22/) concerné (le [RGAA](https://accessibilite.numerique.gouv.fr/) français s'appuie sur les mêmes critères). |
| `legal` | Pas de page « Mentions légales » ; page sans hébergeur, sans directeur de la publication ou sans téléphone (article 1-1 de la LCEN) ; pas de numéro d'immatriculation ; numéro SIREN ou SIRET dont la clé de contrôle est fausse. |

Par défaut, l'outil ne se connecte jamais à internet : seuls les liens **internes** au dossier sont vérifiés. L'option `--externe` vérifie aussi les liens vers d'autres sites (voir plus bas). La typographie n'est contrôlée que dans le texte en français ; le contenu des balises `<code>`, `<pre>` et `<script>` est laissé de côté.

Les règles légales sont une aide à la relecture, pas un avis juridique. La liste officielle des mentions obligatoires est sur [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/vosdroits/F37351).

## Options

| Option | Effet |
|---|---|
| `--corriger` | Corrige tout seul la typographie dans les fichiers : espaces insécables, guillemets « », points de suspension (voir ci-dessous). |
| `--externe` | Vérifie aussi les liens vers d'autres sites (voir ci-dessous). |
| `--json` | Rapport au format JSON, pour un autre programme. |
| `--markdown` | Rapport en Markdown, à coller dans un ticket ou un commentaire. Dans GitHub Actions, ce résumé s'affiche aussi tout seul sur la page de la tâche. |
| `--sarif` | Rapport au format [SARIF](https://sarifweb.azurewebsites.net/), lu par GitHub (onglet « Code scanning »), GitLab et les éditeurs de code. |
| `--junit` | Rapport JUnit XML, lu par Jenkins, GitLab (onglet « Tests »), Azure DevOps, CircleCI et Bitbucket. |
| `--gitlab` | Rapport GitLab Code Quality : les problèmes s'affichent dans les demandes de fusion GitLab. |
| `-o, --sortie rapport.xml` | Écrit le rapport dans un fichier au lieu de l'afficher. |
| `--init` | Crée le fichier de réglages `.controle-site-fr.json` (voir ci-dessous). |
| `--github` | Ajoute des annotations GitHub Actions (activé tout seul dans GitHub Actions). |
| `--strict` | Échoue aussi quand il y a des avertissements. |
| `--niveau alerte` | N'affiche que les alertes (`avertissement` et `info` existent aussi). |
| `--ignorer typo,liens/http` | Ignore une famille entière ou une règle précise. |
| `--exclure brouillons,vieux.html` | Ne contrôle pas ces dossiers ou fichiers. |
| `--orthographe` | Vérifie aussi l'orthographe avec le dictionnaire français (Hunspell). Simples conseils : les noms propres, sigles et mots en majuscule sont laissés de côté, les mots du bâtiment que le dictionnaire ignore (démoussage, remaniage…) sont reconnus. Demande deux paquets en plus : `npm install --save-dev dictionary-fr nspell` (sans installation : `npx -p controle-site-fr -p dictionary-fr -p nspell controle-site-fr site --orthographe`). Environ 600 Mo de mémoire et quelques secondes de chargement. |
| `--particulier` | Site non professionnel : seul l'hébergeur est exigé dans les mentions légales (un particulier peut rester anonyme). |
| `--sans-couleur` | Rapport sans couleurs. |
| `--regles` | Liste les 73 règles (détails dans [docs/regles.md](docs/regles.md)). |

La commande renvoie le code `0` s'il n'y a aucune alerte, `1` s'il y en a, `2` en cas d'erreur d'utilisation.

### Correction automatique (`--corriger`)

```bash
npx controle-site-fr mon-site/ --corriger
```

Les fichiers HTML sont réécrits : `Bonjour!` devient `Bonjour&nbsp;!`, `"oui"` devient `«&nbsp;oui&nbsp;»`, `...` devient `…`. Seul le texte en français est modifié : ni les balises, ni les attributs, ni le code (`<pre>`, `<code>`, `<script>`), ni les passages `data-controle="ignorer"`. Une deuxième correction ne change plus rien. Pensez à enregistrer votre travail (git) avant, pour voir les changements.

### Liens vers d'autres sites (`--externe`)

```bash
npx controle-site-fr mon-site/ --externe
```

Chaque adresse `http(s)` est testée une seule fois, 8 à la fois au maximum, avec un délai de 10 secondes. Le résultat :

| Règle | Niveau | Cas |
|---|---|---|
| `liens/externe-introuvable` | alerte | La page n'existe plus (erreur 404 ou 410). |
| `liens/externe-erreur` | attention | Le site visé est en panne (erreur 5xx) ou répond par une autre erreur. |
| `liens/externe-injoignable` | attention | Nom de domaine inconnu, connexion refusée, certificat invalide ou aucune réponse. |

Les sites qui refusent les robots (erreurs 401, 403, 429, comme LinkedIn) ne sont pas signalés : impossible de savoir si la page existe.

### Réglages permanents

Un fichier `.controle-site-fr.json` à la racine du site évite de retaper les options. `npx controle-site-fr --init` le crée :

```json
{
  "$schema": "https://unpkg.com/controle-site-fr/schema.json",
  "ignorer": ["typo/guillemets-droits"],
  "exclure": ["brouillons"],
  "professionnel": true,
  "externe": true,
  "externesIgnores": ["linkedin.com"],
  "orthographe": true,
  "motsAcceptes": ["zinguerie", "visio"]
}
```

`externe` active `--externe` à chaque fois ; `externesIgnores` liste les domaines à ne jamais interroger. `orthographe` active `--orthographe` ; `motsAcceptes` liste les mots justes que le dictionnaire ne connaît pas (termes du métier). La ligne `$schema` permet à l'éditeur de code (VS Code…) de compléter et vérifier les réglages. Un réglage mal écrit est refusé avec un message clair (« réglage inconnu « ignore » (vouliez-vous dire « ignorer » ?) »).

Pour qu'un passage précis ne soit pas contrôlé, ajoutez-lui `data-controle="ignorer"` :

```html
<p data-controle="ignorer">Hello! This text is left alone.</p>
```

Ou utilisez un commentaire, comme avec ESLint (sans nom de règle, toutes les règles sont concernées) :

```html
<!-- controle-site-fr ignorer-ligne-suivante liens/http -->
<a href="http://vieux-partenaire.fr">Notre partenaire</a>

<p>Ouvert 7j/7!</p> <!-- controle-site-fr ignorer-ligne typo -->

<!-- controle-site-fr ignorer-fichier brouillon -->
```

## Dans une vérification automatique (GitHub Actions)

L'action est sur [GitHub Marketplace](https://github.com/marketplace/actions/controle-site-fr). Une seule ligne dans votre fichier de vérification :

```yaml
- uses: Justok16/controle-site-fr@v0.16.0
  with:
    dossier: public
```

Le déploiement s'arrête s'il reste une alerte. Chaque alerte et chaque avertissement s'affichent aussi **sur la ligne concernée**, dans l'onglet « Files changed » de la demande de fusion.

| Entrée | Rôle | Valeur par défaut |
|---|---|---|
| `dossier` | Dossier qui contient les pages HTML. | `.` |
| `options` | Options de la commande, par exemple `--strict --ignorer typo`. | aucune |
| `orthographe` | `true` pour vérifier aussi l'orthographe (installe le dictionnaire français). | `false` |
| `version` | Version de l'outil à utiliser. | `latest` |

Pour voir les problèmes dans l'onglet **Security and quality → Code scanning** de GitHub, avec leur historique :

```yaml
permissions:
  contents: read
  security-events: write
steps:
  - uses: actions/checkout@v7
  - uses: actions/setup-node@v7
    with:
      node-version: 22
  - run: npx controle-site-fr public/ --sarif > controle-site-fr.sarif || true
  - uses: github/codeql-action/upload-sarif@v4
    with:
      sarif_file: controle-site-fr.sarif
```

Sans l'action, la commande suffit :

```yaml
- uses: actions/setup-node@v7
  with:
    node-version: 22
- run: npx controle-site-fr public/
```

## Dans GitLab CI, Jenkins, Azure DevOps…

GitLab affiche les problèmes dans la demande de fusion (Code Quality) et dans l'onglet « Tests » (JUnit) :

```yaml
controle-site:
  image: node:22
  script:
    - npx controle-site-fr public/ --gitlab --sortie qualite.json || true
    - npx controle-site-fr public/ --junit --sortie controle.xml
  artifacts:
    when: always
    reports:
      codequality: qualite.json
      junit: controle.xml
```

Jenkins, Azure DevOps, CircleCI et Bitbucket lisent le même fichier JUnit (`--junit --sortie controle.xml`).

## Avant chaque commit (pre-commit)

Avec [pre-commit](https://pre-commit.com), dans `.pre-commit-config.yaml` :

```yaml
repos:
  - repo: https://github.com/Justok16/controle-site-fr
    rev: 88d758cc94a45b9a92a7b41267ac207c1ff6f252  # v0.16.0
    hooks:
      - id: controle-site-fr
        args: ['public']
```

## Dans un programme

```js
import { controlerDossier, controlerHtml } from 'controle-site-fr';

const resultat = controlerDossier('mon-site');
console.log(resultat.total); // { alerte: 0, avertissement: 2, info: 5 }

const problemes = controlerHtml('<html lang="fr">…</html>');
```

Chaque problème a cette forme : `{ fichier, ligne, niveau, regle, message, extrait, aide }`.

Liens externes et rapport SARIF :

```js
import { controlerDossier, controlerLiensExternes, rapportSarif } from 'controle-site-fr';

const resultat = await controlerLiensExternes(controlerDossier('mon-site'), { parallele: 4 });
const sarif = rapportSarif(resultat);
```

Les types TypeScript sont fournis : l'éditeur complète les noms et signale les erreurs.

## Qualité du projet

Plus de 210 tests automatiques couvrent environ 98 % du code (`npm run couverture`). Des tests par propriétés ([fast-check](https://fast-check.dev)) soumettent l'outil à des milliers de pages générées au hasard : il ne doit jamais planter, et la correction automatique doit rester stable et ne jamais toucher aux balises. Ils tournent à chaque modification sur Windows et Linux, avec Node.js 22 à 26. Le code est aussi vérifié par ESLint, CodeQL et OpenSSF Scorecard. Le site public est relu par l'outil lui-même, par le validateur HTML du W3C et par [axe-core](https://github.com/dequelabs/axe-core), page par page, dans un vrai navigateur (`interface/`).

## Contribuer

Première contribution à un projet libre ? Des [tickets pour commencer](https://github.com/Justok16/controle-site-fr/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) disent quoi changer, où, et comment vérifier. Les signalements de faux positifs et les idées de règles sont aussi les bienvenus : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE). Publié par [DIG16](https://dig16.fr/), création de sites internet pour artisans et commerçants en Charente.

# controle-site-fr

[![npm](https://img.shields.io/npm/v/controle-site-fr)](https://www.npmjs.com/package/controle-site-fr) [![Tests](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml/badge.svg)](https://github.com/Justok16/controle-site-fr/actions/workflows/ci.yml) [![Licence MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/Justok16/controle-site-fr/badge)](https://scorecard.dev/viewer/?uri=github.com/Justok16/controle-site-fr) [![OpenSSF Best Practices](https://www.bestpractices.dev/projects/17715/badge)](https://www.bestpractices.dev/projects/17715)

**Le contrôle qualité d'un site en français, avant sa mise en ligne.**

Une commande, zéro réglage : l'outil lit toutes les pages HTML d'un dossier et signale ce qu'un relecteur pressé laisse passer — le « lorem ipsum » oublié, le lien cassé, la photo floue, le numéro de téléphone qu'on ne peut pas toucher du doigt, l'espace qui manque avant le point d'interrogation, le SIRET avec une faute de frappe.

**Sans rien installer :** la [version en ligne](https://controle-site-fr.vercel.app/) fait le même contrôle dans le navigateur. On choisit le dossier de son site ; les fichiers ne quittent pas l'ordinateur.

Il est pensé pour les sites vitrines d'artisans, de commerçants et d'associations : des sites simples, en français, où chaque détail se voit.

> *English summary:* a zero-config command-line checker for static websites written in French. It catches French typography mistakes (non-breaking spaces before `: ; ! ?`, guillemets), leftover placeholder text, broken internal links, undersized images, non-clickable phone numbers, unlabeled form fields, and missing or mistyped French legal notices (SIREN/SIRET checksum). Messages are in plain French.

![Exemple de rapport dans le terminal](https://raw.githubusercontent.com/Justok16/controle-site-fr/main/docs/demo.png)

## Utilisation

Il faut [Node.js](https://nodejs.org/fr) 18 ou plus récent.

```bash
npx controle-site-fr mon-site/
```

`mon-site/` est le dossier qui contient vos fichiers `.html`.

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

Trois niveaux : **alerte** (à corriger avant la mise en ligne), **attention** (à regarder), **conseil** (pour bien faire).

| Famille | Ce que l'outil cherche |
|---|---|
| `typo` | Espace insécable manquante avant `: ; ! ?` et `»`, ou après `«` ; espace ordinaire à la place d'une insécable ; guillemets droits `"…"` ; trois points `...` au lieu de `…`. |
| `page` | Langue non déclarée, encodage absent, page non adaptée au téléphone, titre absent, trop long ou en double, description absente ou trop longue, titre principal absent. |
| `brouillon` | « Lorem ipsum », notes `TODO`, « Votre texte ici », numéro de téléphone ou e-mail d'exemple, variable de gabarit `{{ … }}` non remplacée. |
| `images` | Texte alternatif absent ou inutile, fichier introuvable, image plus petite que sa taille d'affichage, image de plus de 500 ko. |
| `liens` | Page ou fichier introuvable, ancre inexistante, lien vide ou sans texte, lien `tel:` ou `mailto:` mal écrit. |
| `telephone` | Numéro français affiché mais non cliquable. |
| `formulaires` | Champ sans étiquette, formulaire sans lien vers la politique de confidentialité. |
| `referencement` | Fichier `robots.txt` qui interdit tout le site aux moteurs de recherche (`Disallow: /` oublié après la construction). Plan du site (`sitemap.xml`) absent, qui cite une page inexistante ou qui oublie une page. |
| `legal` | Pas de page « Mentions légales », pas de numéro d'immatriculation, numéro SIREN ou SIRET dont la clé de contrôle est fausse. |

L'outil ne se connecte jamais à internet : seuls les liens **internes** au dossier sont vérifiés. La typographie n'est contrôlée que dans le texte en français ; le contenu des balises `<code>`, `<pre>` et `<script>` est laissé de côté.

Les règles légales sont une aide à la relecture, pas un avis juridique. La liste officielle des mentions obligatoires est sur [Service Public Entreprendre](https://entreprendre.service-public.gouv.fr/vosdroits/F37351).

## Options

| Option | Effet |
|---|---|
| `--json` | Rapport au format JSON, pour un autre programme. |
| `--github` | Ajoute des annotations GitHub Actions (activé tout seul dans GitHub Actions). |
| `--strict` | Échoue aussi quand il y a des avertissements. |
| `--niveau alerte` | N'affiche que les alertes (`avertissement` et `info` existent aussi). |
| `--ignorer typo,liens/http` | Ignore une famille entière ou une règle précise. |
| `--exclure brouillons,vieux.html` | Ne contrôle pas ces dossiers ou fichiers. |
| `--particulier` | Site non professionnel : pas de contrôle des mentions légales. |
| `--sans-couleur` | Rapport sans couleurs. |

La commande renvoie le code `0` s'il n'y a aucune alerte, `1` s'il y en a, `2` en cas d'erreur d'utilisation.

### Réglages permanents

Un fichier `.controle-site-fr.json` à la racine du site évite de retaper les options :

```json
{
  "ignorer": ["typo/guillemets-droits"],
  "exclure": ["brouillons"],
  "professionnel": true
}
```

Pour qu'un passage précis ne soit pas contrôlé, ajoutez-lui `data-controle="ignorer"` :

```html
<p data-controle="ignorer">Hello! This text is left alone.</p>
```

## Dans une vérification automatique (GitHub Actions)

Une seule ligne dans votre fichier de vérification :

```yaml
- uses: Justok16/controle-site-fr@main
  with:
    dossier: public
```

Le déploiement s'arrête s'il reste une alerte. Chaque alerte et chaque avertissement s'affichent aussi **sur la ligne concernée**, dans l'onglet « Files changed » de la demande de fusion.

| Entrée | Rôle | Valeur par défaut |
|---|---|---|
| `dossier` | Dossier qui contient les pages HTML. | `.` |
| `options` | Options de la commande, par exemple `--strict --ignorer typo`. | aucune |
| `version` | Version de l'outil à utiliser. | `latest` |

Sans l'action, la commande suffit :

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npx controle-site-fr public/
```

## Dans un programme

```js
import { controlerDossier, controlerHtml } from 'controle-site-fr';

const resultat = controlerDossier('mon-site');
console.log(resultat.total); // { alerte: 0, avertissement: 2, info: 5 }

const problemes = controlerHtml('<html lang="fr">…</html>');
```

Chaque problème a cette forme : `{ fichier, ligne, niveau, regle, message, extrait, aide }`.

## Contribuer

Les signalements de faux positifs et les idées de règles sont les bienvenus : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[MIT](LICENSE)

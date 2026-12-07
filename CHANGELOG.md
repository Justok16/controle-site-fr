# Journal des versions

## Non publié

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

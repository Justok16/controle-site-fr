# Contribuer

Merci de votre intérêt. Les contributions sont les bienvenues, même petites.

## Signaler un problème

Ouvrez un ticket avec :

- le morceau de HTML concerné (quelques lignes suffisent) ;
- ce que l'outil a affiché ;
- ce que vous attendiez.

Les **faux positifs** (l'outil signale une chose correcte) sont les signalements les plus utiles.

## Proposer une modification

```bash
git clone https://github.com/Justok16/controle-site-fr.git
cd controle-site-fr
npm install
npm test
npm run lint
```

- Une règle vit dans un fichier de `src/regles/`. Elle exporte un objet avec une fonction `page` (appelée pour chaque page) et, si besoin, une fonction `site` (appelée une fois pour tout le dossier).
- Chaque règle nouvelle ou modifiée vient avec un test dans `test/`, dont au moins un cas qui ne doit **rien** signaler.
- Les messages sont en français simple, compréhensibles par quelqu'un qui n'est pas développeur.
- `npm run lint` (ESLint) ne doit signaler aucune erreur.
- Une alerte doit être sûre : dans le doute, préférez un avertissement ou un conseil.

## Le site

Le site public est fabriqué par `npm run web` : les sources sont dans `site/`, le résultat dans `web/` (jamais modifié à la main, ni enregistré dans le dépôt).

- `site/pages/` : les pages écrites en HTML, avec leur titre et leur description en tête de fichier.
- `src/adresse.js` : l'adresse de la version en ligne, écrite une seule fois. Un test compare les README, `package.json` et `server.json`.
- `site/guides.js` : la liste des guides, décrite une seule fois (page des guides, accueil, « À lire ensuite »). Un nouveau guide s'ajoute ici, avec son dessin dans `site/vignettes.js`.
- `site/dynamiques/` : les pages fabriquées à partir des données (règles, étude, hébergeurs, générateur).
- `site/nouveautes.js` : ce qui a changé, une ligne par nouveauté. La page « Nouveautés » et le fil Atom en viennent, et la mise en ligne prévient Google et Bing (`scripts/annoncer.mjs`). Une page nouvelle doit y figurer.
- `site/explications.js` : pourquoi et comment, pour chaque règle. Une règle nouvelle doit y figurer.
- `site/hebergeurs.json` : coordonnées des hébergeurs. Chaque ligne vient d'une page officielle, citée dans `source`.
- `node scripts/apercus.mjs` refait les images de partage quand un titre change ; un test le rappelle.
- `interface/` ouvre toutes les pages dans un vrai navigateur (ordinateur, téléphone, clair, sombre) et les passe au validateur HTML du W3C : `npm run web`, puis `npm ci && npx playwright install chromium && npm test` dans ce dossier. Il faut Java 17.
- `node scripts/fraicheur.mjs` relit les sources. Il tourne tout seul chaque lundi.

## Idées bienvenues

- Un faux positif trouvé sur un vrai site, avec le morceau de HTML.
- Un hébergeur absent de la liste, avec sa page officielle.
- Un bandeau de cookies que l'outil ne reconnaît pas.
- Le contraste des couleurs, encore absent des règles.

## Code de conduite

Ce projet suit le [code de conduite Contributor Covenant 2.1](CODE_OF_CONDUCT.md). En participant, vous acceptez de le respecter.

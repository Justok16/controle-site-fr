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

## Idées de règles

- Orthographe (dictionnaire français).
- Contraste des couleurs.
- Vérification des liens externes (option `--externe`).
- Plan du site et fichier `robots.txt`.

## Code de conduite

Ce projet suit le [code de conduite Contributor Covenant 2.1](CODE_OF_CONDUCT.md). En participant, vous acceptez de le respecter.

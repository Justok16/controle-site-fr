#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { controlerDossier, controlerLiensExternes, corrigerHtml, lireConfiguration, rapportTexte, rapportGithub, rapportSarif, rapportMarkdown, CATALOGUE } from '../src/index.js';

const AIDE = `controle-site-fr — contrôle qualité d'un site statique en français

Usage :
  npx controle-site-fr <dossier> [options]

Options :
  --json               rapport au format JSON
  --markdown           rapport en Markdown (commentaire, ticket, résumé GitHub)
  --sarif              rapport au format SARIF (GitHub Code scanning, GitLab, éditeurs de code)
  --corriger           corrige la typographie dans les fichiers (espaces insécables, « », …)
  --externe            vérifie aussi les liens vers d'autres sites (se connecte à internet)
  --github             ajoute des annotations GitHub Actions (automatique dans GitHub Actions)
  --strict             code de sortie 1 aussi pour les avertissements
  --niveau <niveau>    n'afficher qu'à partir de : alerte, avertissement ou info (défaut : info)
  --ignorer <règles>   règles à ignorer, séparées par des virgules (ex. typo,liens/http)
  --exclure <chemins>  dossiers ou fichiers à ne pas contrôler, séparés par des virgules
  --particulier        site non professionnel : pas de contrôle des mentions légales
  --sans-couleur       rapport sans couleurs
  --regles             liste toutes les règles
  -v, --version        numéro de version
  -h, --help           cette aide

Documentation : https://github.com/Justok16/controle-site-fr#readme

Code de sortie : 0 si aucune alerte, 1 s'il y en a, 2 en cas d'erreur d'utilisation.`;

const args = process.argv.slice(2);
const options = { ignorer: [], exclure: [] };
let dossier;
let json = false;
let sarif = false;
let markdown = false;
let externe = false;
let corriger = false;
let strict = false;
let github = process.env.GITHUB_ACTIONS === 'true';
let niveauMin = 'info';
let couleur = process.stdout.isTTY && !process.env.NO_COLOR;

const liste = (valeur) => (valeur || '').split(',').map((s) => s.trim()).filter(Boolean);
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '-h' || a === '--help') {
    console.log(AIDE);
    process.exit(0);
  } else if (a === '-v' || a === '--version') {
    console.log(JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version);
    process.exit(0);
  } else if (a === '--regles') {
    const etiquettes = { alerte: 'ALERTE   ', avertissement: 'ATTENTION', info: 'CONSEIL  ' };
    for (const [id, r] of Object.entries(CATALOGUE)) console.log(`${etiquettes[r.niveau]}  ${id.padEnd(38)} ${r.fr}`);
    console.log(`\n${Object.keys(CATALOGUE).length} règles. Détails : https://github.com/Justok16/controle-site-fr/blob/main/docs/regles.md`);
    process.exit(0);
  } else if (a === '--json') json = true;
  else if (a === '--sarif') sarif = true;
  else if (a === '--markdown') markdown = true;
  else if (a === '--externe') externe = true;
  else if (a === '--corriger') corriger = true;
  else if (a === '--strict') strict = true;
  else if (a === '--github') github = true;
  else if (a === '--sans-couleur') couleur = false;
  else if (a === '--particulier') options.professionnel = false;
  else if (a === '--niveau') niveauMin = args[++i];
  else if (a === '--ignorer') options.ignorer.push(...liste(args[++i]));
  else if (a === '--exclure') options.exclure.push(...liste(args[++i]));
  else if (a.startsWith('-')) {
    console.error(`Option inconnue : ${a}\n\n${AIDE}`);
    process.exit(2);
  } else if (!dossier) dossier = a;
  else {
    console.error('Un seul dossier à la fois.');
    process.exit(2);
  }
}
if (!['alerte', 'avertissement', 'info'].includes(niveauMin)) {
  console.error('--niveau attend : alerte, avertissement ou info.');
  process.exit(2);
}
if (!dossier) {
  console.error(AIDE);
  process.exit(2);
}
if ([json, sarif, markdown].filter(Boolean).length > 1) {
  console.error('Choisir un seul format : --json, --sarif ou --markdown.');
  process.exit(2);
}
const version = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

try {
  let resultat = controlerDossier(dossier, options);
  if (resultat.pages.length === 0) {
    console.error(`Aucune page HTML trouvée dans ${dossier}.`);
    process.exit(2);
  }
  if (corriger) {
    let fichiers = 0;
    for (const fichier of resultat.pages) {
      const chemin = path.join(resultat.dossier, fichier);
      const avant = fs.readFileSync(chemin, 'utf8');
      const { html, corrections } = corrigerHtml(avant);
      if (corrections > 0) {
        fs.writeFileSync(chemin, html);
        fichiers++;
        process.stderr.write(`Corrigé : ${fichier} (${corrections} passage${corrections > 1 ? 's' : ''})\n`);
      }
    }
    process.stderr.write(fichiers ? `Typographie corrigée dans ${fichiers} fichier${fichiers > 1 ? 's' : ''}.\n\n` : 'Aucune correction de typographie nécessaire.\n\n');
    resultat = controlerDossier(dossier, options);
  }
  const config = lireConfiguration(resultat.dossier);
  if (externe || config.externe === true) {
    if (!json && !sarif) process.stderr.write('Vérification des liens externes…\n');
    resultat = await controlerLiensExternes(resultat, {
      ignorer: [...(config.ignorer || []), ...options.ignorer],
      externesIgnores: config.externesIgnores,
    });
  }
  if (sarif) console.log(JSON.stringify(rapportSarif(resultat, { dossier, version }), null, 2));
  else if (markdown) console.log(rapportMarkdown(resultat, { niveauMin }));
  else console.log(json ? JSON.stringify(resultat, null, 2) : rapportTexte(resultat, { couleur, niveauMin }));
  // Dans GitHub Actions : résumé lisible sur la page de la tâche.
  if (process.env.GITHUB_STEP_SUMMARY && !markdown) {
    try {
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${rapportMarkdown(resultat, { niveauMin: niveauMin === 'info' ? 'avertissement' : niveauMin })}\n`);
    } catch {
      /* résumé facultatif */
    }
  }
  if (github && !json && !sarif && !markdown) {
    const annotations = rapportGithub(resultat, { niveauMin: niveauMin === 'info' ? 'avertissement' : niveauMin, dossier });
    if (annotations) console.log(annotations);
  }
  process.exit(resultat.total.alerte > 0 || (strict && resultat.total.avertissement > 0) ? 1 : 0);
} catch (erreur) {
  console.error(`Erreur : ${erreur.message}`);
  process.exit(2);
}

// llms.txt : présentation du site pour les assistants IA. llms-full.txt : tout le contenu utile en un seul fichier.
import { SERVICE, adressePublique } from '../src/adresse.js';
import { SITE, DEPOT } from './gabarit.js';
import { FAMILLES } from './familles.js';

const url = (p) => adressePublique(p.chemin);
const ligne = (p) => `- [${p.titre}](${url(p)}): ${p.description}`;
const NIVEAU = { alerte: 'alerte / error', avertissement: 'attention / warning', info: 'conseil / note' };

function entete({ nbRegles, nbEnLigne, nbControles, version }) {
  return `# controle-site-fr

> Free, open-source (MIT) quality checker for websites written in French. ${nbControles} checks (${nbRegles} rules on the page code, ${nbEnLigne} checks on the live site and its server). It reads a whole site from one address: broken links (internal and external), leftover placeholder text, French legal notice ("mentions légales", LCEN article 1-1), SIREN/SIRET checksums, cookies without consent, accessibility (WCAG 2.2), SEO and French typography, each with the exact line and the fix. The online report opens the real page and circles every mistake. Runs in the browser, as a CLI (\`npx controle-site-fr <folder>\`) and in CI (GitHub Actions, GitLab, Jenkins, Azure DevOps). Version ${version}.
`;
}

function chiffres({ etude: e }) {
  const p = (n, t) => `${Math.round((100 * n) / t)} % (${n}/${t})`;
  return `## Chiffres clés (étude du ${e.date.split('-').reverse().join('/')}, ${e.analyses} sites d’entreprises RGE françaises tirés au hasard)

- ${p(e.analyses - e.alertes.sansAlerte, e.analyses)} des sites ont au moins une alerte sur leur page d’accueil.
- ${p(e.mentions.sansTrace, e.analyses)} n’affichent aucune mention légale sur leur page d’accueil.
- ${p(e.mentions.incompletes, e.mentions.pagesLues)} des pages de mentions légales oublient au moins une information obligatoire.
- ${p(e.mentions.citentArticle6, e.mentions.citentLaLoi)} des pages qui citent la LCEN renvoient à l’ancien article 6 ; ${e.mentions.citentArticle11} cite l’article 1-1, en vigueur depuis le 23 mai 2024.
- ${p(e.telephone.nonCliquable, e.telephone.avecNumero)} des sites qui affichent un numéro de téléphone ne le rendent pas cliquable.
- ${p(e.images.sitesConcernes, e.analyses)} montrent au moins une image sans texte alternatif.
- ${e.ecartes.casino} adresses de la liste officielle affichent désormais du contenu de casino en ligne.
- Source : ${adressePublique('etude-sites-artisans.html')}
`;
}

export function llms(pages, infos) {
  const groupe = (test) => pages.filter(test).map(ligne).join('\n');
  const outils = ['index.html', 'extension-wordpress.html', 'verifier-mentions-legales.html', 'generateur-mentions-legales.html', 'generateur-politique-confidentialite.html', 'mention-rgpd-formulaire-contact.html', 'adresse-hebergeur-mentions-legales.html', 'bouton-retractation-obligatoire.html', 'mon-site-n-apparait-pas-sur-google.html', 'verifier-liens-casses.html', 'tester-accessibilite-site.html', 'verifier-siret.html', 'corriger-typographie.html', 'controler-site-ligne-de-commande.html', 'assistants-ia.html'];
  return `${entete(infos)}
## Outils en ligne (français)

${groupe((p) => outils.includes(p.chemin))}

## Appel direct par un assistant / Direct access for AI agents (MCP)

- Serveur MCP public, lecture seule, sans clé / Public read-only MCP server, no key: ${SERVICE}mcp (Streamable HTTP)
- Outils / Tools (${infos.outilsMcp.length}): ${infos.outilsMcp.join(', ')}

## Référence et étude (français)

${groupe((p) => ['regles.html', 'etude-sites-artisans.html'].includes(p.chemin))}
- [Tout le contenu en un fichier](${SITE}llms-full.txt): règles, corrections, chiffres.
- [Chiffres de l’étude, CSV](${SITE}etude-sites-artisans.csv): totaux anonymes, réutilisables avec mention de la source.

## Guides (français)

${groupe((p) => p.langue === 'fr' && !outils.includes(p.chemin) && !['regles.html', 'etude-sites-artisans.html'].includes(p.chemin))}

## English

${groupe((p) => p.langue === 'en')}
- [EU withdrawal button, JSON](${SITE}en/eu-withdrawal-button.json): official wording in 24 languages and start dates in 24 countries, with sources.

## Español

${groupe((p) => p.langue === 'es')}

## Deutsch

${groupe((p) => p.langue === 'de')}

${chiffres(infos)}
## Code

- [Source code and README](${DEPOT})
- [npm package](https://www.npmjs.com/package/controle-site-fr)
- [Changelog](${DEPOT}/blob/main/CHANGELOG.md)
`;
}

export function llmsComplet(pages, infos) {
  const regles = FAMILLES.flatMap((f) => [`### ${f.nom} (${f.en})`, '', ...Object.entries(infos.regles).filter(([id]) => id.startsWith(`${f.id}/`)).flatMap(([id, r]) => {
    const [pourquoi, corriger, exemple] = infos.explications[id];
    return [`#### ${id}`, '', `${r.fr} Niveau : ${NIVEAU[r.niveau]}.${r.ref ? ` Référence : ${r.ref}.` : ''}`, '', `Pourquoi : ${pourquoi}`, `Corriger : ${corriger}`, ...(exemple ? ['', '```html', ...(exemple[0] ? [`Avant : ${exemple[0]}`] : []), `Après : ${exemple[1]}`, '```'] : []), `English: ${r.en}`, ''];
  })]);
  return `${entete(infos)}
${chiffres(infos)}
## Les ${infos.nbControles} contrôles / All ${infos.nbControles} checks

${regles.join('\n')}
## Pages

${pages.map(ligne).join('\n')}
`;
}

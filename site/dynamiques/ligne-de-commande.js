// La page des développeurs : la commande, le vrai rapport du site d'essai, et les réglages pour qu'un site fautif ne parte jamais en ligne.
import { SITE, DEPOT, EDITEUR, avecSommaire, echapper, sommaire, enClair } from '../gabarit.js';
import { vitrine } from '../vitrine.js';

const CHEMIN = 'controler-site-ligne-de-commande.html';
const PUBLIE = '2027-01-01';

const code = (texte) => `<div class="commande fichier"><pre><code>${echapper(texte)}</code></pre><button type="button" data-copier="${echapper(texte).replace(/\n/g, '&#10;')}">Copier</button></div>`;
const commande = (texte) => `<div class="commande"><pre><code>${echapper(texte)}</code></pre><button type="button" data-copier="${echapper(texte)}">Copier</button></div>`;

const FAQ = [
  ['Faut-il installer quelque chose ?', 'Seulement Node.js, version 22 ou plus récente. La commande <code>npx</code> télécharge l’outil au premier lancement, puis le garde en mémoire.'],
  ['Mes fichiers quittent-ils mon ordinateur ?', 'Non. L’outil lit le dossier sur place et ne se connecte à rien. Seule l’option <code>--externe</code> interroge les sites vers lesquels vos pages font un lien.'],
  ['Cela marche-t-il avec Astro, Hugo, Eleventy ou Next.js ?', 'Oui, sur le dossier fabriqué : <code>dist</code>, <code>public</code>, <code>_site</code> ou <code>out</code>. L’outil relit le HTML final, celui que vos visiteurs reçoivent. Un site qui fabrique ses pages dans le navigateur n’a presque rien à relire : donnez alors les pages rendues.'],
  ['Comment accepter une faute volontaire ?', 'Ajoutez <code>data-controle="ignorer"</code> à la balise, ou un commentaire <code>controle-site-fr ignorer-ligne</code> suivi du nom de la règle. Pour une règle entière, le fichier de réglages s’en charge.'],
  ['L’outil peut-il casser mes fichiers ?', 'Par défaut, il n’écrit rien. L’option <code>--corriger</code> ne touche qu’à la typographie du texte en français, jamais aux balises ni au code. Enregistrez votre travail avant, pour relire les changements.'],
];

export default ({ version, explications, nbRegles, nbTests }) => {
  const v = vitrine(explications);
  const action = `- uses: Justok16/controle-site-fr@v${version}\n  with:\n    dossier: public`;
  const gitlab = `controle-site:
  image: node:22
  script:
    - npx controle-site-fr public/ --gitlab --sortie qualite.json || true
    - npx controle-site-fr public/ --junit --sortie controle.xml
  artifacts:
    when: always
    reports:
      codequality: qualite.json
      junit: controle.xml`;
  const reglages = `{
  "$schema": "https://unpkg.com/controle-site-fr/schema.json",
  "ignorer": ["typo/guillemets-droits"],
  "exclure": ["brouillons"],
  "professionnel": true,
  "externe": true,
  "externesIgnores": ["linkedin.com"]
}`;
  const programme = `import { controlerDossier } from 'controle-site-fr';

const resultat = controlerDossier('mon-site');
console.log(resultat.total); // { alerte: 0, avertissement: 2, info: 5 }`;
  const contenu = `<div class="reponse"><p>Une commande relit tout un dossier de pages HTML : <strong>${nbRegles} règles</strong>, des liens cassés aux mentions légales, avec la ligne en faute et la correction. Elle renvoie le code 1 s’il reste une alerte : votre mise en ligne s’arrête d’elle-même.</p></div>
<div class="terminal nuit">${commande('npx controle-site-fr mon-site')}<div class="t-sortie" data-controle="ignorer">${v.terminal}</div></div>
<p><code>mon-site</code> est le dossier qui contient vos fichiers <code>.html</code>. Le rapport ci-dessus est celui d’un site d’essai, raccourci.</p>

<h2>Les options utiles</h2>
<table class="fiches">
<thead><tr><th scope="col">Option</th><th scope="col">Ce qu’elle fait</th></tr></thead>
<tbody>
<tr><th scope="row"><code>--corriger</code></th><td>Corrige la typographie dans les fichiers : espaces insécables, guillemets « », points de suspension.</td></tr>
<tr><th scope="row"><code>--externe</code></th><td>Vérifie aussi les liens vers d’autres sites.</td></tr>
<tr><th scope="row"><code>--strict</code></th><td>Échoue aussi quand il reste un point à vérifier, pas seulement une alerte.</td></tr>
<tr><th scope="row"><code>--niveau alerte</code></th><td>N’affiche que les alertes.</td></tr>
<tr><th scope="row"><code>--ignorer typo,liens/http</code></th><td>Laisse de côté une famille entière, ou une règle précise.</td></tr>
<tr><th scope="row"><code>--exclure brouillons</code></th><td>Ne lit pas ce dossier ou ce fichier.</td></tr>
<tr><th scope="row"><code>--orthographe</code></th><td>Ajoute le dictionnaire français. Demande deux paquets en plus : <code>dictionary-fr</code> et <code>nspell</code>.</td></tr>
<tr><th scope="row"><code>--particulier</code></th><td>Site non professionnel : seul l’hébergeur est exigé dans les mentions légales.</td></tr>
<tr><th scope="row"><code class="uni">--json</code>, <code class="uni">--markdown</code>, <code class="uni">--sarif</code>, <code class="uni">--junit</code>, <code class="uni">--gitlab</code></th><td>Écrit le rapport pour un autre programme. Avec <code>--sortie rapport.json</code>, il va dans un fichier.</td></tr>
</tbody></table>

<h2>Bloquer une mise en ligne fautive avec GitHub</h2>
<p>Ajoutez ces lignes à votre fichier de publication, après la fabrication du site. Chaque alerte s’affiche alors sur la ligne concernée, dans la demande de fusion.</p>
${code(action)}
<p><a href="https://github.com/marketplace/actions/controle-site-fr">Voir l’action sur GitHub Marketplace</a></p>

<h2>Avec GitLab, Jenkins ou Azure DevOps</h2>
<p>GitLab montre les fautes dans la demande de fusion et dans l’onglet « Tests » :</p>
${code(gitlab)}
<p>Jenkins, Azure DevOps, CircleCI et Bitbucket lisent le même fichier JUnit, celui de la deuxième commande.</p>

<h2>Garder ses réglages</h2>
<p>Cette commande crée un fichier <code>.controle-site-fr.json</code> à la racine du site. Il évite de retaper les options, et l’éditeur de code en vérifie chaque ligne.</p>
${commande('npx controle-site-fr --init mon-site')}
${code(reglages)}

<h2>Dans un programme</h2>
<p>L’outil s’appelle aussi depuis JavaScript ou TypeScript, types compris, après <code>npm install controle-site-fr</code>.</p>
${code(programme)}

<h2>Peut-on s’y fier ?</h2>
<p>Plus de ${nbTests} tests tournent à chaque modification, sous Windows et Linux, avec Node.js 22 à 26. L’outil est aussi soumis à des milliers de pages fabriquées au hasard : il ne doit jamais planter, ni abîmer une balise. Ce site est relu par lui à chaque mise en ligne. <a href="${DEPOT}">Lire le code et la documentation complète</a>.</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', publie: PUBLIE, modifie: PUBLIE, nomCourt: 'Ligne de commande', type: 'TechArticle',
    titre: 'Contrôler un site HTML en ligne de commande (npm, CI)',
    description: `Une commande npx relit tout un dossier HTML : liens, mentions légales, accessibilité, typographie. Elle bloque la mise en ligne dans GitHub, GitLab ou Jenkins.`,
    h1: 'Contrôlez votre site à chaque mise en ligne',
    chapo: 'Le même outil, dans votre terminal. Il relit tout le dossier, corrige la typographie, et arrête la publication tant qu’il reste une alerte.',
    schemas: [
      { '@type': 'TechArticle', '@id': `${SITE}${CHEMIN}#article`, headline: 'Contrôler un site HTML en ligne de commande (npm, CI)', inLanguage: 'fr', datePublished: PUBLIE, dateModified: PUBLIE, author: EDITEUR, publisher: EDITEUR, mainEntityOfPage: `${SITE}${CHEMIN}`, about: { '@id': `${SITE}#outil` }, proficiencyLevel: 'Débutant', dependencies: 'Node.js 22 ou plus récent', isPartOf: { '@id': `${SITE}#site` } },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair(PUBLIE)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
</article>
</div>`,
  };
};

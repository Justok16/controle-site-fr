import { SITE, EDITEUR, avecSommaire, sommaire, enClair } from '../gabarit.js';

const CHEMIN = 'verifier-mentions-legales.html';
const JOUR = '2026-12-30';
const ARTICLE = 'https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614';
const FICHE = 'https://entreprendre.service-public.gouv.fr/vosdroits/F37351';

const FAQ = [
  ['Puis-je vérifier le site de quelqu’un d’autre ?', 'Oui. L’outil lit seulement ce que tout visiteur peut voir. C’est utile avant de commander à une entreprise que vous ne connaissez pas : son numéro mène à sa fiche dans l’annuaire de l’État.'],
  ['Un résultat sans faute veut-il dire que je suis en règle ?', 'Pas forcément. L’outil voit qu’une mention est présente, pas qu’elle est vraie. Il ne connaît pas non plus les obligations propres à votre métier, comme l’assurance décennale ou le médiateur de la consommation.'],
  ['L’outil ne trouve pas ma page, pourtant elle existe. Pourquoi ?', 'Certains sites ajoutent leur menu ou leur pied de page avec un script, après l’ouverture. Collez alors directement l’adresse de la page de mentions.'],
  ['Mon site est-il gardé quelque part ?', 'Non. Notre serveur va chercher la page publique, et la vérification se fait dans votre navigateur. L’adresse reste une heure dans le journal technique de l’hébergeur, puis elle est effacée.'],
];

export default ({ partIncompletes, partSansDirecteur, partArticle6, partSansMentions, analyses }) => {
  const contenu = `<div class="reponse"><p>Pour vérifier des mentions légales, cherchez <strong>six informations</strong> : qui édite le site, son adresse, son téléphone, son numéro d’inscription, le nom du directeur de la publication, et l’hébergeur avec son adresse et son téléphone. L’outil en contrôle quatre, plus le SIRET et l’article de loi cité. Le reste se relit à l’œil.</p></div>
<h2>Ce que l’outil vérifie, et ce qu’il vous laisse</h2>
<table class="fiches">
<thead><tr><th scope="col">Information</th><th scope="col">L’outil</th><th scope="col">Vous</th></tr></thead>
<tbody>
<tr><th scope="row">Page « Mentions légales »</th><td data-nom="L’outil">Cherche son lien dans le code</td><td data-nom="Vous">Le lien est-il en bas de toutes les pages ?</td></tr>
<tr><th scope="row">Nom ou raison sociale, adresse</th><td data-nom="L’outil">Ne les juge pas</td><td data-nom="Vous">Sont-ils complets et à jour ? « EI » à côté du nom d’un entrepreneur individuel ?</td></tr>
<tr><th scope="row">Téléphone</th><td data-nom="L’outil">Cherche un numéro</td><td data-nom="Vous">Est-ce le vôtre ?</td></tr>
<tr><th scope="row">Numéro d’inscription</th><td data-nom="L’outil">Contrôle la clé, puis interroge l’annuaire de l’État</td><td data-nom="Vous">L’entreprise trouvée est-elle la bonne ?</td></tr>
<tr><th scope="row">Directeur de la publication</th><td data-nom="L’outil">Cherche la mention</td><td data-nom="Vous">Est-ce le nom d’une personne ?</td></tr>
<tr><th scope="row">Hébergeur</th><td data-nom="L’outil">Cherche la mention</td><td data-nom="Vous">Nom, adresse et téléphone sont-ils là ?</td></tr>
<tr><th scope="row">Article de loi cité</th><td data-nom="L’outil">Repère l’ancien article 6</td><td data-nom="Vous">Rien à faire</td></tr>
</tbody></table>
<p>La liste vient de l’<a href="${ARTICLE}">article 1-1 de la loi n° 2004-575</a> (LCEN). La <a href="${FICHE}">fiche officielle de Service Public Entreprendre</a> y ajoute l’adresse e-mail et, s’il existe, le numéro de TVA. Le détail par statut est dans notre guide des <a href="mentions-legales-obligatoires.html">mentions légales obligatoires</a>.</p>
<h2>Les oublis les plus fréquents</h2>
<p>En décembre 2026, nous avons relu ${analyses} sites d’entreprises du bâtiment, tirés au hasard dans une liste publique :</p>
<ul>
<li><strong>${partSansMentions} %</strong> des sites n’affichent aucune mention légale sur leur page d’accueil ;</li>
<li><strong>${partIncompletes} %</strong> des pages de mentions oublient au moins une information obligatoire ;</li>
<li><strong>${partSansDirecteur} %</strong> ne nomment pas le directeur de la publication ;</li>
<li><strong>${partArticle6} %</strong> de celles qui citent la loi renvoient à un article remplacé en 2024.</li>
</ul>
<p>La méthode et les chiffres complets sont dans <a href="etude-sites-artisans.html">l’étude</a>.</p>
<h2>Corriger ce qui manque</h2>
<ol>
<li><strong>Une page à refaire :</strong> le <a href="generateur-mentions-legales.html">générateur</a> l’écrit avec vous, selon votre statut.</li>
<li><strong>L’hébergeur :</strong> copiez son <a href="adresse-hebergeur-mentions-legales.html">nom, son adresse et son téléphone</a>.</li>
<li><strong>Un numéro refusé :</strong> <a href="verifier-siret.html">vérifiez le SIRET seul</a>. Après un déménagement, il change.</li>
<li><strong>Un modèle à suivre :</strong> quatre <a href="exemples-mentions-legales.html">exemples remplis</a>, dont l’auto-entrepreneur et l’association.</li>
</ol>
<h2>Site personnel : une seule mention</h2>
<p>Un particulier qui publie à titre non professionnel peut rester anonyme. Il ne donne alors que le nom et l’adresse de son hébergeur, à condition de lui avoir communiqué son identité. Cochez « Site personnel » : l’outil ne réclame plus le reste.</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', type: 'WebApplication', publie: JOUR, modifie: JOUR, nomCourt: 'Vérifier ses mentions légales', scripts: ['controle.js', 'verifier-mentions.js'],
    titre: 'Vérifier les mentions légales d’un site gratuitement',
    description: 'Donnez l’adresse du site : l’outil trouve la page, dit quelles mentions manquent et contrôle le SIRET dans l’annuaire de l’État. Gratuit, sans compte.',
    h1: 'Vérifiez vos mentions légales',
    chapo: 'Donnez l’adresse du site. L’outil trouve la page, montre ce qui manque et cherche l’entreprise dans l’annuaire de l’État.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Adresse du site, ou de sa page de mentions</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr">
        <button type="submit" id="lancer">Vérifier les mentions</button>
      </div>
      <label class="une-page" for="personnel"><input type="checkbox" id="personnel"> Site personnel, non professionnel</label>
      <p class="garantie">Gratuit, sans compte et sans cookie.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN}#outil`, name: 'Vérificateur de mentions légales', url: `${SITE}${CHEMIN}`, description: 'Relit la page de mentions légales d’un site français à partir de son adresse : directeur de la publication, téléphone, numéro d’inscription, hébergeur, article de loi, et recherche du SIRET dans l’annuaire officiel des entreprises.', applicationCategory: 'BusinessApplication', operatingSystem: 'Navigateur', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, isPartOf: { '@id': `${SITE}#site` }, dateModified: JOUR },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<p class="hors-vue" id="annonce" role="status"></p>
<section class="cadre feuille rapport-liens" id="resultat" aria-label="Résultat" hidden></section>
<template id="a-relire"><div class="a-relire"><h2>À relire vous-même</h2><ul><li>Le nom ou la raison sociale, avec « EI » pour un entrepreneur individuel.</li><li>L’adresse : domicile, domiciliation ou siège social.</li><li>L’adresse e-mail et, s’il existe, le numéro de TVA.</li><li>Pour une société : le capital social.</li></ul></div></template>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair(JOUR)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
<p class="discret apres-questions">Cette page est une aide, pas un avis juridique. En cas de doute, demandez conseil à un professionnel du droit.</p>
</article>
</div>`,
  };
};

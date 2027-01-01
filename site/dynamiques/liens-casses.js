import { SITE, EDITEUR, avecSommaire, sommaire, enClair } from '../gabarit.js';

const CHEMIN = 'verifier-liens-casses.html';
const LU_LE = '2026-12-29'; // date de lecture de la documentation de Google citée plus bas
const DOC_404 = 'https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors?hl=fr';
const DOC_CODES = 'https://developers.google.com/crawling/docs/troubleshooting/http-status-codes?hl=fr';

const FAQ = [
  ['Combien de temps faut-il ?', 'Quelques secondes pour un petit site, une minute environ pour un site de 60 pages. Les liens cassés s’affichent au fur et à mesure, et vous pouvez arrêter quand vous voulez.'],
  ['Pourquoi certains liens ne sont-ils pas comptés ?', 'Les réseaux sociaux et beaucoup de boutiques refusent les visites automatiques. Leur refus ne prouve pas que la page a disparu : l’outil ne les compte donc pas comme cassés. Ouvrez-les vous-même de temps en temps.'],
  ['À quel moment refaire le contrôle ?', 'Avant une mise en ligne, après avoir renommé ou supprimé des pages, et de temps en temps ensuite : les liens vers d’autres sites se cassent tout seuls, sans que vous ayez rien changé.'],
  ['Mon site est-il gardé quelque part ?', 'Non. Notre serveur lit vos pages publiques, vérifie les liens et vous envoie le résultat. L’adresse reste une heure dans le journal technique de l’hébergeur, puis elle est effacée.'],
];

export default ({ etude }) => {
  const contenu = `<div class="reponse"><p>L’outil part de votre accueil, lit jusqu’à <strong>60 pages</strong> et ouvre jusqu’à <strong>500 liens</strong>, vers votre site et vers les autres. Pour chaque lien cassé, il donne l’adresse, l’erreur, le texte du lien et les pages où il se trouve.</p></div>
<h2>Que faire d’un lien cassé ?</h2>
<table class="fiches">
<thead><tr><th scope="col">Ce qui s’est passé</th><th scope="col">Ce qu’il faut faire</th></tr></thead>
<tbody>
<tr><th scope="row">L’adresse contient une faute de frappe</th><td>Corrigez le lien. Regardez aussi les majuscules et l’extension : <code>Photo.JPG</code> et <code>photo.jpg</code> sont deux fichiers différents.</td></tr>
<tr><th scope="row">La page a changé d’adresse</th><td>Écrivez la nouvelle adresse, puis redirigez l’ancienne : des gens l’ont en favori, et d’autres sites la citent.</td></tr>
<tr><th scope="row">La page n’existe plus et rien ne la remplace</th><td>Retirez le lien. L’ancienne adresse peut continuer à répondre « 404 » : c’est la bonne réponse.</td></tr>
<tr><th scope="row">L’autre site a disparu</th><td>Retirez le lien ou trouvez une autre source. Ne tardez pas : un nom de domaine abandonné peut être racheté par n’importe qui.</td></tr>
</tbody></table>
<p>Ce dernier cas n’a rien de rare. Dans <a href="etude-sites-artisans.html">notre étude</a>, ${etude.ecartes.casino} adresses d’entreprises du bâtiment, prises dans une liste officielle, montraient un casino en ligne à la place de l’artisan.</p>
<h2>Un lien cassé fait-il baisser dans Google ?</h2>
<p>Non, pas directement. Google l’écrit dans <a href="${DOC_404}">sa documentation</a>, lue le ${enClair(LU_LE)} : « le renvoi d’un code d’état 404 ou 410 pour les pages qui n’existent plus ou n’ont jamais existé est attendu », et il ne nuit pas « à l’indexation ou au classement général de votre site ».</p>
<p>Deux choses coûtent vraiment cher :</p>
<ul>
<li><strong>Le visiteur perdu.</strong> Il cherchait vos tarifs, il trouve une erreur, il repart.</li>
<li><strong>La bonne page qui a changé d’adresse sans redirection.</strong> Google <a href="${DOC_CODES}">retire de son index</a> une adresse qui répond « 404 ». La page repart de zéro à sa nouvelle adresse.</li>
</ul>
<h2>Comment l’outil décide qu’un lien est cassé</h2>
<table class="fiches">
<thead><tr><th scope="col">Réponse</th><th scope="col">Ce qu’elle veut dire</th><th scope="col">Compté cassé ?</th></tr></thead>
<tbody>
<tr><th scope="row">404</th><td>La page n’existe pas</td><td data-nom="Compté cassé">Oui, après deux essais</td></tr>
<tr><th scope="row">410</th><td>La page a été supprimée exprès</td><td data-nom="Compté cassé">Oui, après deux essais</td></tr>
<tr><th scope="row">Nom de domaine inconnu</th><td>Le site entier a disparu</td><td data-nom="Compté cassé">Oui, après deux essais</td></tr>
<tr><th scope="row">301, 302, 308</th><td>La page a déménagé, le lien suit</td><td data-nom="Compté cassé">Non</td></tr>
<tr><th scope="row">403, 429</th><td>Le site refuse les robots</td><td data-nom="Compté cassé">Non, on ne peut pas savoir</td></tr>
<tr><th scope="row">500, 503, délai dépassé</th><td>Une panne, peut-être passagère</td><td data-nom="Compté cassé">Non, réessayez plus tard</td></tr>
</tbody></table>
<h2>Rediriger une ancienne page</h2>
<p>Sur un hébergement classique (Apache), une ligne dans le fichier <code>.htaccess</code>, à la racine du site, suffit :</p>
<pre><code>Redirect 301 /ancienne-page.html /nouvelle-page.html</code></pre>
<p>Avec WordPress, une extension de redirection fait la même chose sans toucher au fichier. Avec un service en ligne comme Wix ou Shopify, cherchez « redirection 301 » dans son aide. Dans tous les cas, redirigez vers la page qui remplace l’ancienne, pas vers l’accueil.</p>
<p>Votre site est sur WordPress ? L’<a href="extension-wordpress.html">extension gratuite</a> cherche les liens cassés depuis l’administration, brouillons compris, et mène à la page à modifier.</p>
<h2>Les limites de l’outil</h2>
<ul>
<li>Un lien ajouté par un script, après l’ouverture de la page, peut lui échapper.</li>
<li>Il respecte le fichier <code>robots.txt</code> : une page interdite aux robots n’est pas lue.</li>
<li>Au-delà de 60 pages, il commence par les plus proches de l’accueil. Pour un très gros site écrit en HTML, la <a href="https://github.com/Justok16/controle-site-fr#readme">ligne de commande</a> relit tout le dossier : <code>npx controle-site-fr mon-site --externe</code>.</li>
<li>La Search Console de Google, gratuite, complète l’outil : elle montre les adresses introuvables que Google a essayé d’ouvrir, même celles qu’aucune de vos pages ne cite.</li>
</ul>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', type: 'WebApplication', publie: '2026-12-29', modifie: '2027-01-01', nomCourt: 'Liens cassés', scripts: ['liens-casses.js'],
    titre: 'Liens cassés : vérifier tout un site gratuitement',
    description: 'Donnez l’adresse : jusqu’à 60 pages et 500 liens vérifiés, vers votre site et vers les autres, avec la page où se trouve chaque lien cassé. Sans compte.',
    h1: 'Trouvez les liens cassés de votre site',
    chapo: 'Donnez son adresse. L’outil parcourt vos pages, ouvre chaque lien et vous montre où se trouvent ceux qui ne mènent plus nulle part.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Adresse du site à vérifier</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr">
        <button type="submit" id="lancer">Chercher les liens cassés</button>
      </div>
      <p class="garantie">Gratuit, sans compte et sans cookie.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN}#outil`, name: 'Vérificateur de liens cassés', url: `${SITE}${CHEMIN}`, description: 'Parcourt un site public à partir de son adresse et trouve les liens cassés, internes et externes, avec les pages qui les contiennent.', applicationCategory: 'DeveloperApplication', operatingSystem: 'Navigateur', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, isPartOf: { '@id': `${SITE}#site` } },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<p class="hors-vue" id="annonce" role="status"></p>
<section class="cadre feuille rapport-liens" id="resultat" aria-label="Résultat" hidden></section>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair('2026-12-29')}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
</article>
</div>`,
  };
};

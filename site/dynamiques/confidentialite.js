import { SITE, EDITEUR, echapper, sommaire } from '../gabarit.js';
import { HEBERGEURS } from './hebergeurs.js';
import { LIEUX, MESSAGERIES, MESURES, SERVICES, USAGES } from '../scripts/communs/confidentialite.js';

const champ = (id, etiquette, { aide = '', type = 'text', exemple = '', auto = 'off', large = false } = {}) => `<div${large ? ' class="large"' : ''}><label for="${id}">${etiquette}</label><input type="${type}" id="${id}" autocomplete="${auto}"${exemple ? ` placeholder="${echapper(exemple)}"` : ''}${aide ? ` aria-describedby="${id}-aide"` : ''}>${aide ? `<p class="aide" id="${id}-aide">${aide}</p>` : ''}</div>`;
const cases = (nom, liste, coches = []) => Object.entries(liste).map(([cle, v]) => `<label><input type="checkbox" name="${nom}" value="${cle}"${coches.includes(cle) ? ' checked' : ''}> <span>${v.nom}</span></label>`).join('\n    ');
/** « Où cette société traite-t-elle les données ? » : la même question pour l'hébergeur, l'outil de mesure et la messagerie. */
const lieu = (id, question) => `<div class="large" id="bloc-${id}" hidden><label for="${id}">${question}</label><select id="${id}" aria-describedby="${id}-aide"><option value="">Choisir…</option>${Object.entries(LIEUX).map(([cle, nom]) => `<option value="${cle}">${nom}</option>`).join('')}</select><p class="aide" id="${id}-aide">Sa politique de confidentialité le dit. <a href="#etats-unis">Ce que veulent dire ces choix</a>.</p></div>`;

const FAQ = [
  ['La politique de confidentialité est-elle obligatoire ?', 'Oui, dès que votre site recueille des données sur des personnes : un formulaire de contact, une prise de rendez-vous, une vente, une mesure de fréquentation. L’article 13 du RGPD impose de les informer, quelle que soit la taille de l’entreprise. Service Public Entreprendre range cette page parmi les mentions obligatoires d’un site.'],
  ['Quelle différence avec les mentions légales ?', 'Les mentions légales disent qui publie le site et qui l’héberge. La politique de confidentialité dit ce que vous faites des données des visiteurs. Ce sont deux obligations différentes. La CNIL demande aussi de la séparer des conditions générales de vente.'],
  ['Mes informations sont-elles envoyées ?', 'Non. Le texte est fabriqué dans votre navigateur. Rien n’est envoyé, rien n’est gardé : si vous fermez la page, tout disparaît.'],
  ['Où mettre le lien ?', 'En bas de toutes les pages, avec un nom clair comme « Politique de confidentialité » ou « Données personnelles », et sous chaque formulaire.'],
  ['Le texte suffit-il pour respecter le RGPD ?', 'Non. Il informe les visiteurs, et il doit dire vrai : si vous annoncez trois ans, supprimez les données au bout de trois ans. Il faut aussi protéger les données et répondre aux demandes sous un mois. Si vous avez désigné un délégué à la protection des données, ajoutez ses coordonnées.'],
  ['Faut-il aussi tenir un registre des traitements ?', 'À partir du 18 janvier 2027, la plupart des petites entreprises n’en ont plus besoin. Un règlement européen publié le 29 décembre 2026 en dispense les entreprises de moins de 1 000 personnes dont l’activité ne présente pas de risque élevé. Une liste simple de vos fichiers reste utile pour remplir cette page.', '<a href="https://eur-lex.europa.eu/eli/reg/2026/2835/oj/fra">Lire le règlement (UE) 2026/2835</a>.'],
];

export default () => ({
  chemin: 'generateur-politique-confidentialite.html', langue: 'fr', type: 'WebApplication', publie: '2026-12-31', modifie: '2026-12-31', nomCourt: 'Politique de confidentialité', scripts: ['confidentialite.js'],
  titre: 'Générateur de politique de confidentialité gratuit (RGPD)',
  description: 'Cochez ce que fait votre site : la politique de confidentialité s’écrit seule, d’après la CNIL, avec la phrase à mettre sous vos formulaires. Sans compte.',
  h1: 'Générez votre politique de confidentialité',
  chapo: 'Cochez ce que fait votre site. La page s’écrit en français simple, avec les durées recommandées par la CNIL et la phrase à mettre sous chaque formulaire. Rien ne quitte votre navigateur.',
  schemas: [
    { '@type': 'WebApplication', '@id': `${SITE}generateur-politique-confidentialite.html#outil`, name: 'Générateur de politique de confidentialité', url: `${SITE}generateur-politique-confidentialite.html`, description: 'Génère une politique de confidentialité conforme aux informations demandées par l’article 13 du RGPD, et la mention à placer sous chaque formulaire.', applicationCategory: 'BusinessApplication', operatingSystem: 'Navigateur', isAccessibleForFree: true, inLanguage: 'fr', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, dateModified: '2026-12-31' },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
  ],
  corps: `<div class="cadre feuille">
<div class="deux generateur" data-controle="ignorer">
<form id="donnees" novalidate>
  <fieldset class="choix"><legend class="etiquette">Ce que fait votre site</legend>
    ${cases('usages', USAGES, ['contact'])}
  </fieldset>
  <div class="champs">
    ${champ('nom', 'Nom de l’entreprise', { auto: 'organization', exemple: 'Durand Menuiserie' })}
    ${champ('courriel', 'E-mail pour les demandes', { type: 'email', auto: 'email', exemple: 'contact@mon-site.fr' })}
    ${champ('adresse', 'Adresse', { large: true, auto: 'address-line1', exemple: '12 rue des Artisans, 16700 Ruffec' })}
    <div class="large"><label for="hebergeur">Hébergeur du site</label><select id="hebergeur"><option value="">Choisir…</option>${[...HEBERGEURS.liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((h) => `<option value="${h.id}" data-societe="${echapper(h.societe)}"${h.transfert ? ` data-transfert="${h.transfert}"` : ''}${h.groupe ? ` data-groupe="${echapper(h.groupe)}"` : ''}>${h.nom}</option>`).join('')}<option value="autre">Autre hébergeur</option></select></div>
    <div class="large" id="bloc-autre" hidden><label for="autre-hebergeur">Société qui héberge le site</label><input type="text" id="autre-hebergeur" autocomplete="off"></div>
    ${lieu('autre-transfert', 'Où traite-t-elle les données&nbsp;?').replace('bloc-autre-transfert', 'bloc-transfert')}
    <div class="large"><label for="messagerie">Où arrivent vos e-mails&nbsp;?</label><select id="messagerie"><option value="">Choisir…</option>${Object.entries(MESSAGERIES).map(([cle, m]) => `<option value="${cle}">${m.nom}</option>`).join('')}</select></div>
    <div class="large" id="bloc-messagerie-nom" hidden><label for="messagerie-nom">Nom du service de messagerie</label><input type="text" id="messagerie-nom" autocomplete="off"></div>
    ${lieu('messagerie-transfert', 'Où traite-t-il les données&nbsp;?')}
    <div class="large"><label for="mesure">Comptez-vous les visites du site&nbsp;?</label><select id="mesure" aria-describedby="mesure-aide"><option value="">Non</option>${Object.entries(MESURES).map(([cle, m]) => `<option value="${cle}">${m.nom}</option>`).join('')}</select><p class="aide" id="mesure-aide">Un outil est dispensé d’accord s’il respecte les <a href="https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience">conditions de la CNIL</a>.</p></div>
    <div id="bloc-outil" hidden><label for="outil">Nom de l’outil</label><input type="text" id="outil" autocomplete="off" placeholder="Matomo"></div>
    <div id="bloc-duree-outil" hidden><label for="duree-outil">Durée de conservation</label><input type="text" id="duree-outil" autocomplete="off" placeholder="treize mois"></div>
    ${lieu('outil-transfert', 'Où cet outil traite-t-il les données&nbsp;?')}
  </div>
  <fieldset class="choix"><legend class="etiquette">Services utilisés sur le site</legend>
    <div class="colonnes">${cases('services', SERVICES)}</div>
  </fieldset>
  <p class="aide" id="alerte-accord" hidden>Votre page promet de demander l’accord du visiteur. Il faut donc un <a href="bandeau-cookies-obligatoire.html">bandeau cookies</a> qui bloque ces services avant, avec un bouton pour refuser, et un lien «&nbsp;Gérer les cookies&nbsp;» en bas de page.</p>
  <p class="aide" id="alerte-lettre" hidden>Votre outil d’envoi mesure peut-être qui ouvre vos messages. Coupez ce suivi dans ses réglages&nbsp;: la page générée n’en parle pas, et la CNIL demande souvent un <a href="https://www.cnil.fr/fr/recommandation-pixel-suivi-courriels">accord en plus</a>.</p>
</form>
<div class="resultat-mentions">
  <h2>Votre page</h2>
  <p id="manques" class="verdict" aria-live="polite">Remplissez le formulaire&nbsp;: la page s’écrit au fur et à mesure.</p>
  <div class="apercu haut" id="apercu" tabindex="0" role="region" aria-label="Aperçu de votre politique de confidentialité"></div>
  <div class="boutons">
    <button type="button" class="bouton plein" id="copier-texte">Copier le texte</button>
    <button type="button" class="bouton" id="copier-html">Copier le code HTML</button>
  </div>
  <p class="discret">Dans WordPress, Wix ou Jimdo, collez le texte. Dans un site écrit à la main, collez le code.</p>
</div>
</div>
<section class="sous-formulaires" id="sous-vos-formulaires" aria-labelledby="titre-phrases" data-controle="ignorer">
  <h2 id="titre-phrases">À mettre sous vos formulaires</h2>
  <p class="chapo-court">Le visiteur doit être informé au moment où il remplit le formulaire. Une phrase et un lien suffisent.</p>
  <div id="phrases" class="phrases"></div>
</section>
</div>
<div class="cadre feuille article">
${sommaire([['loi', 'Ce que demande la loi'], ['durees', 'Combien de temps garder les données'], ['etats-unis', 'Google, Stripe, Mailchimp : des données aux États-Unis'], ['questions', 'Questions fréquentes']])}
<article class="article-corps questions">
<h2 id="loi">Ce que demande la loi</h2>
<p>L’<a href="https://www.cnil.fr/fr/reglement-europeen-protection-donnees/chapitre3">article 13 du RGPD</a> liste ce que vous devez dire à une personne dont vous recueillez les données. La page ci-dessus répond aux points principaux :</p>
<ul>
<li>qui vous êtes et comment vous joindre ;</li>
<li>à quoi servent les données, et ce qui vous autorise à les utiliser (la « base légale ») ;</li>
<li>qui les reçoit, et si elles sortent de l’Union européenne ;</li>
<li>combien de temps elles sont gardées ;</li>
<li>les droits de la personne, et l’adresse de la CNIL si elle veut se plaindre.</li>
</ul>
<p>La CNIL demande un texte court et clair, sans jargon : elle déconseille les formules comme « nous pourrions utiliser vos données ». Elle propose de donner l’essentiel sous le formulaire, puis le détail sur une page à part (<a href="https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence">ses conseils</a>, <a href="https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-caractere-personnel">ses exemples</a>).</p>

<h2 id="durees">Combien de temps garder les données</h2>
<table class="fiches">
<thead><tr><th scope="col">Données</th><th scope="col">Durée</th><th scope="col">Source</th></tr></thead>
<tbody>
<tr><th scope="row">Personne qui vous a écrit sans devenir cliente</th><td data-nom="Durée">3 ans au plus après son dernier contact</td><td data-nom="Source"><a href="https://www.cnil.fr/sites/cnil/files/atoms/files/referentiel_traitements-donnees-caractere-personnel_gestion-activites-commerciales.pdf">CNIL, gestion commerciale (PDF)</a></td></tr>
<tr><th scope="row">Contrats et échanges avec vos clients</th><td data-nom="Durée">5 ans, ou 10 ans pour un contrat en ligne de 120 € ou plus avec un particulier</td><td data-nom="Source"><a href="https://entreprendre.service-public.gouv.fr/vosdroits/F10029">Service Public Entreprendre</a></td></tr>
<tr><th scope="row">Factures</th><td data-nom="Durée">10 ans à partir de la clôture de l’exercice</td><td data-nom="Source"><a href="https://entreprendre.service-public.gouv.fr/vosdroits/F10029">Service Public Entreprendre</a></td></tr>
<tr><th scope="row">Compte en ligne qui ne sert plus</th><td data-nom="Durée">2 ans sans connexion</td><td data-nom="Source"><a href="https://www.cnil.fr/sites/cnil/files/atoms/files/referentiel_traitements-donnees-caractere-personnel_gestion-activites-commerciales.pdf">CNIL, gestion commerciale (PDF)</a></td></tr>
<tr><th scope="row">CV gardé pour un prochain recrutement</th><td data-nom="Durée">2 ans au plus après le dernier contact, si la personne est informée et ne refuse pas</td><td data-nom="Source"><a href="https://www.cnil.fr/sites/default/files/2026-04/referentiel_durees_de_conservation_gestion_des_ressources_humaines.pdf">CNIL, ressources humaines (PDF)</a></td></tr>
<tr><th scope="row">Mesure de fréquentation dispensée d’accord</th><td data-nom="Durée">13 mois pour les cookies, 25 mois pour les données</td><td data-nom="Source"><a href="https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience">CNIL, mesure d’audience</a></td></tr>
<tr><th scope="row">Google Analytics</th><td data-nom="Durée">2 ans pour les cookies, 2 ou 14 mois pour les données, selon votre réglage</td><td data-nom="Source">Aide de Google : <a href="https://support.google.com/analytics/answer/11397207?hl=fr">cookies</a>, <a href="https://support.google.com/analytics/answer/7667196?hl=fr">données</a></td></tr>
</tbody>
</table>

<h2 id="etats-unis">Google, Stripe, Mailchimp : des données aux États-Unis</h2>
<p>Ces services peuvent traiter des données hors de l’Union européenne : votre page doit le dire, et dire ce qui l’autorise. La Commission européenne reconnaît une <a href="https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/adequacy-decisions_en">protection suffisante</a> aux entreprises américaines inscrites au cadre de protection des données UE - États-Unis. Google, Microsoft, Meta, Stripe, Calendly et Mailchimp (sous le nom d’Intuit) figurent sur la <a href="https://www.dataprivacyframework.gov/list">liste officielle</a>, lue le 31 décembre 2026.</p>
<p>D’autres sociétés, comme WordPress.com, s’engagent par contrat, avec les <a href="https://eur-lex.europa.eu/eli/dec_impl/2021/914/oj/fra">clauses types</a> de la Commission. <a href="https://www.shopify.com/legal/dpa">Shopify</a> y ajoute des règles internes à son groupe, et <a href="https://www.brevo.com/fr/legal/termsofuse/">Brevo</a>, société française, fait travailler des prestataires hors d’Europe. Le visiteur peut alors demander une copie de ces garanties.</p>
<p>Dans le formulaire, «&nbsp;selon le cadre&nbsp;» veut dire que l’entreprise figure sur cette liste officielle. «&nbsp;Pays reconnu&nbsp;» veut dire que la Commission juge sa protection suffisante, comme en Suisse ou au Royaume-Uni. Dans les autres cas, il faut des clauses types.</p>
<p>La décision sur les États-Unis est contestée devant la Cour de justice de l’Union européenne. Nous la surveillons chaque semaine : si elle tombe, le générateur changera, et il faudra recopier votre page.</p>

<h2 id="questions">Questions fréquentes</h2>
${FAQ.map(([q, r, source = '']) => `<details><summary>${q}</summary><p>${r} ${source}</p></details>`).join('\n')}
<p>Il vous manque aussi l’autre page obligatoire ? <a href="generateur-mentions-legales.html">Générez vos mentions légales</a>. Pour un seul formulaire, la <a href="mention-rgpd-formulaire-contact.html">phrase RGPD à copier</a> suffit parfois. Cette page est une aide, pas un avis juridique. Sources lues le 31 décembre 2026.</p>
</article>
</div>`,
});

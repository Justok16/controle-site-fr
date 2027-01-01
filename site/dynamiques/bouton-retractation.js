import fs from 'node:fs';
import { SITE, EDITEUR, avecSommaire, sommaire, enClair, nombre, pourCent } from '../gabarit.js';
import { accuse } from '../scripts/communs/accuse.js';

const MESURE = JSON.parse(fs.readFileSync(new URL('../retractation.json', import.meta.url), 'utf8'));
const ALLEMAGNE = JSON.parse(fs.readFileSync(new URL('../retractation-europe.json', import.meta.url), 'utf8')).pays.Germany;
const CHEMIN = 'bouton-retractation-obligatoire.html';
const JOUR = '2027-01-01';
const article = (id) => `https://www.legifrance.gouv.fr/codes/article_lc/${id}`;
const LOI = article('LEGIARTI000053310520'); // L221-21
const DECRET = article('LEGIARTI000053303365'); // D221-5
const INFORMER = article('LEGIARTI000053310511'); // L221-5
const MODELE = article('LEGIARTI000053303407'); // annexe à l'article R221-3
const EXCEPTIONS = article('LEGIARTI000044563170'); // L221-28
const EXCLUS = article('LEGIARTI000044563156'); // L221-2
const AMENDE = article('LEGIARTI000044563232'); // L242-13
const AMENDE_INFO = article('LEGIARTI000044563241'); // L242-10
const PROLONGE = article('LEGIARTI000044563199'); // L221-20
const DIRECTIVE = 'https://eur-lex.europa.eu/eli/dir/2023/2673/oj/fra';
const FICHE = 'https://www.francenum.gouv.fr/guides-et-conseils/developpement-commercial/gestion-de-la-relation-client/la-retractation-en-1-clic';
const ACHAT = 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10485';

const enAttribut = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '&#10;');
const enPage = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\[[^\]]+\]/g, '<span class="manque">$&</span>');
const copier = (texte, nom) => `<p class="copies"><button type="button" class="lien" data-copier="${enAttribut(texte)}">${nom}</button></p>`;

const LIEN = '<a href="/retractation">Renoncer au contrat ici</a>';
const FORMULAIRE = `<h1>Renoncer au contrat</h1>
<p>Vous avez 14 jours après la réception de votre commande (pour un service : après l’achat) pour changer d’avis, sans donner de raison.</p>
<form method="post" action="/retractation">
  <label for="nom">Nom et prénom</label>
  <input id="nom" name="nom" autocomplete="name" required>
  <label for="commande">Numéro de commande ou de contrat</label>
  <input id="commande" name="commande" required>
  <label for="courriel">E-mail où recevoir l’accusé de réception</label>
  <input id="courriel" name="courriel" type="email" autocomplete="email" required>
  <button type="submit">Confirmer la rétractation</button>
</form>`;
const ACCUSE = accuse({ nom: '[nom et prénom]', commande: '[numéro de commande]', courriel: '[e-mail]', jour: '[date]', heure: '[heure]', retour: '[adresse de retour]', produit: '[Seulement pour un produit] ', boutique: '[nom de la boutique]' });
// Modèle officiel d'information, annexe à l'article R221-3, note 3.
const PHRASE = 'Vous pouvez également exercer votre droit de rétractation en ligne sur [adresse de la page]. Si vous utilisez cette fonctionnalité en ligne, nous vous enverrons, dans les meilleurs délais, un accusé de réception de la rétractation sur un support durable (par exemple, par courriel), y compris son contenu ainsi que la date et l’heure de sa soumission.';

/** Ce que dit l'aide officielle de chaque outil, lue le jour dit. */
const OUTILS = [
  ['Shopify', 'Paramètres, Comptes clients : activez les retours et les annulations en libre-service, avec au moins 14 jours pour un retour, comptés depuis la livraison du dernier article. Puis mettez en bas de page un lien clair vers cet espace. Selon Shopify, ces réglages « peuvent vous aider » : vérifiez le reste avec les quatre étapes de cette page.', 'https://help.shopify.com/fr/manual/compliance/legal/eu-right-of-withdrawal'],
  ['WooCommerce', 'Depuis la version 11.1 (septembre 2026), l’option « Rétractation de commande » fournit la page, le formulaire, le bouton « Confirmer la rétractation » et l’accusé de réception. Elle est désactivée au départ : activez-la dans <b>WooCommerce &gt; Réglages &gt; Avancé &gt; Fonctionnalités</b>, puis ajoutez vous-même le lien en bas de page.', 'https://developer.woocommerce.com/2026/08/27/order-withdrawal-woocommerce-11-1/'],
  ['Wix', 'Créez une page avec un formulaire, puis un bouton qui y mène, visible sans se connecter.', 'https://support.wix.com/en/article/displaying-an-order-cancelation-button-on-your-site'],
  ['Squarespace', 'Ajoutez un bloc Formulaire au pied de page, en mode « lightbox » : il devient un bouton. L’accusé de réception reste à envoyer vous-même.', 'https://support.squarespace.com/hc/en-us/articles/46757991027213-Add-an-EU-right-of-withdrawal-Button'],
  ['PrestaShop', 'Nous n’avons pas trouvé de fonction intégrée dans son aide officielle. Il faut un module, ou une page avec votre formulaire. Avant de payer, vérifiez qu’il suit les quatre étapes de cette page.', ''],
];

const FAQ = [
  ['Le bouton de rétractation est-il obligatoire ?', 'Oui, depuis le 19 juin 2026, pour tout site qui vend en ligne à des particuliers des produits ou des services ouvrant un droit de rétractation (code de la consommation, article L221-21). Un site vitrine, sans vente en ligne, n’est pas concerné.'],
  ['Quand commence le délai de 14 jours ?', 'Pour un produit, à sa réception. Si la commande arrive en plusieurs fois, à la réception du dernier produit. Pour un service, le jour de l’achat. Le bouton doit rester en place pendant tout ce temps.'],
  ['Un lien suffit-il, ou faut-il un vrai bouton ?', 'Un lien suffit s’il se voit bien et s’il est clair. La loi parle d’une « fonctionnalité », et la directive européenne cite elle-même les liens. C’est ce qu’il y a derrière qui compte : le formulaire, la confirmation et l’accusé de réception.'],
  ['Le formulaire de contact peut-il servir de bouton de rétractation ?', 'Non, pas tel quel. Il faut un moyen nommé clairement, comme « renoncer au contrat ici », et un envoi qui dit « confirmer la rétractation ». Un formulaire de contact ordinaire ne dit ni l’un, ni l’autre.'],
  ['Peut-on demander au client pourquoi il renonce ?', 'Vous pouvez poser la question, sans obliger à y répondre : le client n’a pas à donner de raison. N’exigez que son nom, sa commande et l’adresse où envoyer l’accusé de réception. Une question facultative reste possible, par exemple les produits concernés.'],
  ['Le client peut-il encore se rétracter par e-mail ou par courrier ?', 'Oui. Toute déclaration sans ambiguïté compte, et vous devez l’accepter. Le bouton est un moyen de plus.'],
  ['Faut-il garder le formulaire à imprimer ?', 'Oui. Vous devez toujours donner au client le formulaire type de rétractation avant l’achat, dans vos conditions de vente par exemple. Le bouton s’y ajoute, il ne le remplace pas.'],
  ['L’outil peut-il se tromper ?', 'Oui. Il lit le code de dix pages au plus, sans compte client. Il ne voit pas un bouton ajouté ensuite par un script, ni un lien rangé dans l’espace client, et il ne sait pas si vos produits ouvrent ce droit. Il vous dit où regarder, vous décidez.'],
];

const barre = (n, quoi, precision) => { const p = pourCent(n, MESURE.boutiques); return `<li><span class="quoi">${quoi}<small>${precision}</small></span><span class="part">${p}\u00a0%</span><span class="piste" aria-hidden="true"><i data-l="${p}"></i></span></li>`; };

export default () => {
  const m = MESURE;
  const clair = pourCent(m.clair, m.boutiques);
  const exemple = { nom: 'Camille Durand', commande: '1042', courriel: 'camille@exemple.fr', jour: '1er\u00a0janvier\u00a02027', heure: '14\u00a0h\u00a005', retour: 'notre atelier', boutique: 'Durand Céramique' };
  const contenu = `<div class="reponse"><p>Depuis le <strong>19 juin 2026</strong>, un site qui vend en ligne à des particuliers doit leur permettre de se rétracter en ligne : un lien bien visible, comme « renoncer au contrat ici », un formulaire court, un bouton « confirmer la rétractation », puis un accusé de réception daté. Un site vitrine, sans vente en ligne, n’a rien à ajouter.</p></div>
<h2 id="exemple">Ce que voit votre client</h2>
<p>Essayez l’exemple : changez le nom ou la commande, puis confirmez. Rien n’est envoyé.</p>
<div class="etapes-client" id="demonstration" data-controle="ignorer">
<section class="ecran"><h3>1. Un lien, en bas de chaque page</h3>
<div class="vue bas-de-page"><p>Durand Céramique</p><ul><li>Livraison</li><li>Conditions de vente</li><li class="entoure"><a href="#renoncer" id="vers-renoncer">Renoncer au contrat ici</a><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M22 34C14 14 60 5 108 6c52 1 86 10 84 26-2 17-46 24-94 23C52 54 12 48 12 32 12 18 44 9 78 8"/></svg></li><li>Mentions légales</li></ul></div>
<p class="main" aria-hidden="true">les mots officiels</p></section>
<section class="ecran" id="renoncer" tabindex="-1"><h3>2. Un formulaire, trois lignes</h3>
<div class="vue"><label for="d-nom">Nom et prénom</label><input type="text" id="d-nom" value="${exemple.nom}" autocomplete="off" maxlength="60">
<label for="d-commande">Numéro de commande</label><input type="text" id="d-commande" value="${exemple.commande}" autocomplete="off" maxlength="30">
<label for="d-courriel">E-mail où recevoir l’accusé</label><input type="text" id="d-courriel" value="${exemple.courriel}" autocomplete="off" inputmode="email" maxlength="80">
<button type="button" class="bouton plein" id="d-confirmer">Confirmer la rétractation</button></div>
<p class="main" aria-hidden="true">aucune raison à donner</p></section>
<section class="ecran"><h3>3. Un accusé de réception, tout de suite</h3>
<div class="vue courriel" id="d-accuse" aria-live="polite">${accuse(exemple).split('\n\n').map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('')}</div>
<p class="main" aria-hidden="true">avec la date et l’heure</p></section>
</div>
<h2>Ce que la loi demande, étape par étape</h2>
<ol>
<li><strong>Un accès visible.</strong> La mention se lit facilement : « renoncer au contrat ici », ou des mots aussi clairs. Elle reste là pendant tout le délai, et ne coûte rien au client.</li>
<li><strong>Trois informations.</strong> Le client donne ou confirme son nom, ce qui identifie le contrat, et l’adresse où recevoir la réponse.</li>
<li><strong>Une confirmation.</strong> Un second bouton dit « confirmer la rétractation », ou des mots aussi clairs.</li>
<li><strong>Un accusé de réception.</strong> Vous l’envoyez sans tarder, par e-mail par exemple, avec le contenu de la demande, sa date et son heure.</li>
</ol>
<p>Ces règles viennent de <a href="${LOI}">l’article L221-21</a> et de <a href="${DECRET}">l’article D221-5</a> du code de la consommation. Elles appliquent une <a href="${DIRECTIVE}">directive européenne</a>, dont l’introduction explique que renoncer doit être aussi facile qu’acheter. Si l’on peut commander chez vous sans compte, ne demandez donc pas d’en créer un pour se rétracter.</p>
<h2 id="concerne">Qui est concerné</h2>
<table class="fiches">
<thead><tr><th scope="col">Votre site</th><th scope="col">Bouton à prévoir</th></tr></thead>
<tbody>
<tr><th scope="row">Boutique en ligne ouverte aux particuliers</th><td data-nom="Bouton à prévoir"><strong>Oui</strong></td></tr>
<tr><th scope="row">Cours, abonnement ou service payé en ligne</th><td data-nom="Bouton à prévoir"><strong>Oui</strong>, sauf exception ci-dessous</td></tr>
<tr><th scope="row">Bon cadeau payé en ligne, sans date fixée</th><td data-nom="Bouton à prévoir"><strong>Oui</strong>, en général : Service Public le dit pour <a href="${ACHAT}">un bon de bien-être valable un an</a></td></tr>
<tr><th scope="row">Site vitrine, avec formulaire de contact ou de devis</th><td data-nom="Bouton à prévoir">Non : rien ne s’achète sur le site. Une vente conclue par téléphone ou par e-mail ouvre quand même 14 jours au client</td></tr>
<tr><th scope="row">Devis signé en ligne par un particulier</th><td data-nom="Bouton à prévoir">Tout s’est fait à distance : <strong>oui</strong>. Vous avez rencontré le client avant : ce n’est pas sûr. Prévoyez-le par prudence, et demandez à un professionnel du droit</td></tr>
<tr><th scope="row">Vente aux professionnels seulement</th><td data-nom="Bouton à prévoir">Non, s’il est clair que les particuliers ne peuvent pas commander</td></tr>
</tbody></table>
<p>France Num, le service de l’État, <a href="${FICHE}">le résume ainsi</a> : l’obligation « s’applique à tous les contrats de consommation conclus à distance via une interface en ligne ».</p>
<h3>Les ventes sans droit de rétractation</h3>
<p>Si vous ne vendez que cela, il n’y a pas de bouton à prévoir :</p>
<ul>
<li>un objet fabriqué sur mesure ou nettement personnalisé (choisir une couleur ou une finition au catalogue ne suffit pas) ;</li>
<li>un produit qui s’abîme ou se périme vite, comme des fleurs ou des produits frais, mais pas l’épicerie sèche ;</li>
<li>une chambre d’hôtel, un repas, une location de voiture ou un loisir réservé à une date précise ;</li>
<li>un dépannage urgent à domicile, demandé par le client, pour le strict nécessaire.</li>
</ul>
<p>D’autres ventes ouvrent ce droit, que le client peut perdre ensuite. <strong>Là, le bouton reste nécessaire :</strong></p>
<ul>
<li>un produit d’hygiène ou de santé livré scellé, tant que le client ne l’a pas ouvert ;</li>
<li>un fichier à télécharger ou un service entièrement terminé : le droit ne se perd que si le client l’a accepté d’avance.</li>
</ul>
<p>La liste des exceptions est dans <a href="${EXCEPTIONS}">l’article L221-28</a>. D’autres contrats sont hors de ces règles, comme les soins ou les voyages à forfait (<a href="${EXCLUS}">article L221-2</a>). Même sans droit de rétractation, prévenez le client avant l’achat.</p>
<h2 id="copier">Les textes à copier</h2>
<div data-controle="ignorer">
<h3>Le lien, en bas de toutes les pages</h3>
<pre class="a-copier"><code>${enPage(LIEN)}</code></pre>
${copier(LIEN, 'Copier le lien')}
<h3>Le formulaire</h3>
<pre class="a-copier"><code>${enPage(FORMULAIRE)}</code></pre>
${copier(FORMULAIRE, 'Copier le formulaire')}
<p>Ce code affiche le formulaire. Il faut aussi un programme qui vous l’envoie, et qui répond au client. Sur WordPress, Wix ou Squarespace, refaites-le plutôt avec l’outil de formulaire : trois champs, et le même texte sur le bouton. Ajoutez dessous la <a href="mention-rgpd-formulaire-contact.html">phrase RGPD</a>.</p>
<h3>L’accusé de réception</h3>
<div class="apercu">${ACCUSE.split('\n\n').map((p) => `<p>${enPage(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
${copier(ACCUSE, 'Copier l’e-mail')}
<h3>La phrase pour vos conditions de vente</h3>
<div class="apercu"><p>${enPage(PHRASE)}</p></div>
${copier(PHRASE, 'Copier la phrase')}
</div>
<p><strong>Vous vendez aussi à l’étranger ?</strong> Le lien se lit dans la langue de la boutique. Les mots officiels des 24 langues de l’Union, et la date où il devient obligatoire dans 24 pays, sont sur <a href="en/eu-withdrawal-button-checker.html" hreflang="en">notre page européenne</a>, en anglais.</p>
<p>Cette phrase est celle du <a href="${MODELE}">modèle officiel</a>. Elle complète votre clause sur la rétractation, sans la remplacer. Vous devez dire au client, avant l’achat, que ce moyen existe et où le trouver (<a href="${INFORMER}">article L221-5</a>).</p>
<h2 id="outils">Shopify, WooCommerce, PrestaShop, Wix, Squarespace</h2>
<table class="fiches">
<thead><tr><th scope="col">Votre outil</th><th scope="col">Comment faire</th></tr></thead>
<tbody>
${OUTILS.map(([nom, comment, source]) => `<tr data-outil="${nom}"><th scope="row">${source ? `<a href="${source}">${nom}</a>` : nom}</th><td data-nom="Comment faire">${comment}</td></tr>`).join('\n')}
</tbody></table>
<p class="discret">Aides officielles lues le ${enClair(JOUR)}. Celles de WooCommerce, de Wix et de Squarespace sont en anglais.</p>
<h2 id="mesure">Six mois après, une boutique sur sept a un lien clair</h2>
<p>Le ${enClair(m.date)}, nous avons ouvert la page d’accueil de ${m.boutiques} boutiques en ligne en « .fr », choisies au hasard. Seules ${m.clair} y montrent un lien qui dit clairement à quoi il sert.</p>
<ul class="barres">
${barre(m.clair, 'Un lien clair dès l’accueil', '«\u00a0Renoncer au contrat ici\u00a0», «\u00a0Exercer mon droit de rétractation\u00a0»')}
${barre(m.vague, 'Un lien vague dès l’accueil', '«\u00a0Droit de rétractation\u00a0», «\u00a0Retours\u00a0»')}
${barre(m.ailleurs, 'Un lien seulement dans les conditions de vente ou l’aide', 'Parfois vers un fichier à imprimer.')}
${barre(m.rien, 'Aucun lien trouvé', 'Ni à l’accueil, ni dans les conditions de vente et l’aide.')}
</ul>
<p>En Allemagne, le même jour et avec la même méthode, ${pourCent(ALLEMAGNE.clair, ALLEMAGNE.boutiques)} % des boutiques en « .de » avaient ce lien (${ALLEMAGNE.clair} sur ${ALLEMAGNE.boutiques}). Les <a href="en/eu-withdrawal-button-checker.html#study" hreflang="en">chiffres de cinq pays</a> sont en anglais.</p>
<details class="methode"><summary>La méthode et ses limites</summary><p>${nombre(m.tires)} adresses tirées au hasard parmi les ${nombre(m.domaines)} noms en « .fr » du classement <a href="${m.liste}">Tranco</a> des sites les plus visités. ${nombre(m.ouverts)} ont laissé lire leur accueil, et ${m.boutiques + m.ecartees.professionnels + m.ecartees.illisibles} vendaient en ligne. Nous avons écarté ${m.ecartees.professionnels} boutiques réservées aux professionnels, et ${m.ecartees.illisibles} sans lien clair dans leur code, mais impossibles à ouvrir dans un navigateur : en les comptant, la part tomberait à ${pourCent(m.clair, m.boutiques + m.ecartees.illisibles)} %. Pour les autres sans lien clair, la page a été ouverte dans un vrai navigateur, scripts compris, depuis les États-Unis : un bouton réservé aux visiteurs européens a pu nous échapper. Parmi les boutiques sans lien, ${m.sansConditions} ne montraient aucune page de conditions ou d’aide que nous puissions lire.</p><p>Ce chiffre ne dit pas combien de boutiques sont en faute. Certaines ne vendent que des produits sans droit de rétractation, d’autres rangent le bouton dans l’espace client. Aucune n’est nommée.</p></details>
<h2>Ce que l’on risque</h2>
<p>L’amende administrative va jusqu’à <strong>15 000 €</strong> pour une personne, entrepreneur individuel compris, et <strong>75 000 €</strong> pour une société ou une association (<a href="${AMENDE}">article L242-13</a>). Les montants sont les mêmes si vous n’annoncez pas ce droit avant l’achat (<a href="${AMENDE_INFO}">article L242-10</a>).</p>
<p>Et le client non informé gagne du temps : son délai est <a href="${PROLONGE}">prolongé de douze mois</a>. Si vous l’informez entre-temps, il lui reste 14 jours à partir de ce moment.</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', type: 'WebApplication', publie: JOUR, modifie: JOUR, nomCourt: 'Bouton de rétractation', scripts: ['bouton-retractation.js'], moteur: 'controle.js',
    traductions: { fr: CHEMIN, en: 'en/eu-withdrawal-button-checker.html', defaut: 'en/eu-withdrawal-button-checker.html' },
    titre: 'Bouton de rétractation obligatoire : vérifiez votre site',
    description: 'Donnez l’adresse de votre boutique : l’outil cherche le bouton de rétractation, obligatoire depuis le 19 juin 2026. Textes à copier, Shopify, WooCommerce.',
    h1: 'Votre boutique a-t-elle son bouton de rétractation ?',
    chapo: 'Il est obligatoire depuis le 19 juin 2026 pour vendre en ligne à des particuliers. Donnez l’adresse : l’outil cherche le lien, le formulaire et la phrase des conditions de vente.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Adresse de votre boutique</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.ma-boutique.fr">
        <button type="submit" id="lancer">Chercher le bouton</button>
      </div>
      <p class="garantie">Gratuit, sans compte et sans cookie.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN}#outil`, name: 'Vérificateur de bouton de rétractation', url: `${SITE}${CHEMIN}`, description: `Cherche dans une boutique en ligne la fonctionnalité de rétractation obligatoire depuis le 19 juin 2026 : lien, formulaire, bouton de confirmation et mention dans les conditions de vente. Mesure du 1er janvier 2027 : ${clair} % des ${m.boutiques} boutiques en .fr relues montrent un lien clair dès l’accueil.`, applicationCategory: 'BusinessApplication', operatingSystem: 'Navigateur', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, publisher: EDITEUR },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<p class="hors-vue" id="annonce" role="status"></p>
<section class="rapport" id="resultat" tabindex="-1" aria-label="Résultat" hidden></section>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Questions fréquentes']])}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair(JOUR)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
<h2 id="questions">Questions fréquentes</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
<p class="discret apres-questions">Cette page est une aide, pas un avis juridique. Articles de loi relus sur Légifrance, dans leur version de fin décembre 2026. En cas de doute, demandez conseil à un professionnel du droit.</p>
</article>
</div>`,
  };
};

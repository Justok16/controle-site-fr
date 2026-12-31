import { avecSommaire, sommaire, echapper } from '../gabarit.js';
import { USAGES, ligneHtml, ligneTexte, phraseHtml, phrases } from '../scripts/communs/confidentialite.js';

const NOM = '[nom de votre entreprise]';
const JOUR = '2026-12-31';
const PHRASES = phrases({ nom: NOM, usages: Object.keys(USAGES) });
const enAttribut = (t) => echapper(t).replace(/\n/g, '&#10;');
const enRouge = (t) => t.replace(/\[[^\]]+\]/g, '<span class="manque">$&</span>').replace(/<a href="[^"]*">(.*?)<\/a>/g, '<span class="lien-montre">$1</span>');
const LONGUE = `Les informations de ce formulaire sont enregistrées par ${NOM}, [adresse], pour répondre à votre demande. Base légale\u00a0: notre intérêt légitime à répondre aux personnes qui nous écrivent et, pour un devis, les démarches faites à votre demande avant un contrat. Elles sont transmises à [hébergeur du site] et aux prestataires qui s’occupent de notre site et de notre messagerie, et gardées trois ans au plus après votre dernier contact. Vous pouvez les consulter, les faire corriger ou effacer, limiter leur utilisation ou récupérer celles que vous nous avez données, dans un format réutilisable, en écrivant à [e-mail]. Vous pouvez aussi vous opposer à leur utilisation, à tout moment, pour une raison liée à votre situation. Pour en savoir plus sur vos droits\u00a0: cnil.fr. Les champs marqués d’un astérisque sont obligatoires\u00a0: sans eux, nous ne pouvons pas vous répondre. Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL.`;
const boutons = (texte, code) => `<p class="copies"><button type="button" class="lien" data-copier="${enAttribut(texte)}">Copier le texte</button>${code ? ` <button type="button" class="lien" data-copier="${enAttribut(code)}">Copier le code</button>` : ''}</p>`;
const montrer = (p) => `<div data-phrase="${p.cle}"${p.cle === 'contact' ? '' : ' hidden'}><p class="phrase${p.cocher ? ' cocher' : ''}">${p.cocher ? '<span class="case"></span>' : ''}<span>${enRouge(ligneHtml(p.ligne))}</span></p>${p.cocher ? '<p class="aide">Une case à cocher, jamais cochée d’avance.</p>' : ''}${boutons(ligneTexte(p.ligne), phraseHtml(p))}</div>`;

export default () => {
  const { html, titres } = avecSommaire(`<div class="reponse" id="outil" data-controle="ignorer">
<div class="champs"><div><label for="nom">Nom de votre entreprise</label><input type="text" id="nom" autocomplete="organization" placeholder="Durand Menuiserie"></div>
<div><label for="formulaire">Votre formulaire</label><select id="formulaire">${PHRASES.map((p) => `<option value="${p.cle}">${p.pour}</option>`).join('')}</select></div></div>
<div id="phrases" aria-live="polite">
${PHRASES.map(montrer).join('\n')}
</div>
</div>
<p>Collez-la sous le bouton du formulaire. Le lien mène à votre <a href="generateur-politique-confidentialite.html">politique de confidentialité, que vous pouvez générer ici</a>. Le code suppose que son adresse est <code>/politique-de-confidentialite</code> : changez-la si besoin.</p>

<h2 id="case">Faut-il une case à cocher ?</h2>
<p><strong>Non pour un formulaire de contact ou de devis.</strong> La personne vous écrit pour que vous lui répondiez : vous n’avez pas besoin de son consentement en plus. Les deux <a href="https://www.cnil.fr/fr/exemples-de-formulaire-de-collecte-de-donnees-caractere-personnel">exemples de la CNIL</a> ne comportent pas de case.</p>
<p><strong>Oui pour une lettre d’information envoyée à des particuliers.</strong> Il faut leur accord, donc une case à part, décochée au départ (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F24270">Service Public Entreprendre</a>). Ne la rendez pas obligatoire pour envoyer un message : ce ne serait plus un choix.</p>
<p><strong>Une exception : vos clients.</strong> Vous pouvez leur écrire sans accord préalable, pour des produits ou services proches de ceux qu’ils ont déjà achetés. Mettez sur le formulaire une case non cochée « Je ne veux pas recevoir vos offres », puis un lien de refus dans chaque envoi (<a href="https://entreprendre.service-public.gouv.fr/vosdroits/F24270">Service Public Entreprendre</a>). Votre politique de confidentialité doit alors citer votre intérêt légitime, pas le consentement.</p>
<p>Votre outil d’envoi mesure qui ouvre vos messages pour adapter vos campagnes ? La CNIL demande <a href="https://www.cnil.fr/fr/recommandation-pixel-suivi-courriels">un accord pour ce suivi</a> aussi. Le plus simple est de le couper dans les réglages.</p>

<h2 id="dire">Ce que la phrase doit dire</h2>
<p>La CNIL demande de mettre en avant trois informations (<a href="https://www.cnil.fr/fr/conformite-rgpd-information-des-personnes-et-transparence">ses conseils</a>). Le reste peut attendre la page complète, si le lien est juste à côté.</p>
<ul>
<li><strong>Qui</strong> : le nom de l’entreprise, pas seulement « nous ».</li>
<li><strong>Pourquoi</strong> : l’usage réel. « Répondre à votre demande », pas « améliorer nos services ».</li>
<li><strong>Quels droits</strong> : le lien vers la page qui les explique.</li>
</ul>
<p>Signalez aussi les champs obligatoires, avec un astérisque par exemple, et ne demandez que l’utile : pour un devis, la date de naissance ne sert à rien.</p>

<h2 id="eviter">Les formules à éviter</h2>
<table class="fiches">
<thead><tr><th scope="col">Formule</th><th scope="col">Pourquoi</th></tr></thead>
<tbody>
<tr><th scope="row">« Vos données pourront être utilisées par nos partenaires »</th><td data-nom="Pourquoi">Trop vague. La CNIL écarte les formules comme « nous pourrions utiliser vos données », et l’article 13 demande qui les reçoit.</td></tr>
<tr><th scope="row">« En envoyant ce formulaire, j’accepte de recevoir vos offres »</th><td data-nom="Pourquoi">Deux choses mélangées. L’accord pour la publicité se donne à part.</td></tr>
<tr><th scope="row">« Conformément à la loi du 6 janvier 1978, vous disposez d’un droit d’accès »</th><td data-nom="Pourquoi">Incomplet : le RGPD demande aussi l’usage, la durée, les destinataires et les autres droits.</td></tr>
</tbody>
</table>

<h2 id="longue">Sans page à part : la version complète</h2>
<p>Votre site n’a qu’un formulaire et pas de politique de confidentialité ? Tout peut tenir dessous, sauf si votre hébergeur ou votre messagerie traite des données hors de l’Union européenne, comme Wix, Shopify, WordPress.com, Gmail ou Outlook : <a href="generateur-politique-confidentialite.html">générez alors la page complète</a>. Ce texte suit le premier exemple de la CNIL :</p>
<div data-phrase data-controle="ignorer"><p class="phrase"><span>${enRouge(LONGUE)}</span></p>${boutons(LONGUE)}</div>

<h2 id="verifier">Vérifier votre site</h2>
<p><a href="./">controle-site-fr</a> lit chaque page et signale les formulaires sans lien vers une politique de confidentialité. Dans <a href="etude-sites-artisans.html">notre étude de {{analyses}} sites</a>, il en a trouvé sur {{formulairesSansLien}} pages d’accueil.</p>
<p class="discret">Cette page est une aide, pas un avis juridique. Sources lues le 31 décembre 2026.</p>`);
  return {
    chemin: 'mention-rgpd-formulaire-contact.html', langue: 'fr', type: 'Article', publie: JOUR, modifie: JOUR, nomCourt: 'Phrase RGPD', scripts: ['phrases.js'],
    titre: 'Mention RGPD d’un formulaire de contact : phrase à copier',
    description: 'La phrase RGPD à mettre sous un formulaire de contact, de devis ou d’inscription, prête à copier. Case à cocher ou non, d’après les exemples de la CNIL.',
    h1: 'La phrase RGPD à mettre sous un formulaire de contact',
    chapo: 'Une phrase et un lien suffisent : qui utilise les données, pourquoi, et où lire la suite. La voici, prête à copier.',
    corps: `<div class="cadre feuille article">${sommaire(titres)}<article class="article-corps">${html}</article></div>`,
  };
};

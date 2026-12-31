import { SITE, EDITEUR, echapper, sommaire } from '../gabarit.js';
import { HEBERGEURS } from './hebergeurs.js';

const champ = (id, etiquette, { aide = '', large = false, type = 'text', pour = '', exemple = '', auto = 'off' } = {}) => `<div class="${large ? 'large' : ''}"${pour ? ` data-pour="${pour}"` : ''}><label for="${id}">${etiquette}</label><input type="${type}" id="${id}" autocomplete="${auto}"${exemple ? ` placeholder="${echapper(exemple)}"` : ''}${aide ? ` aria-describedby="${id}-aide"` : ''}>${aide ? `<p class="aide" id="${id}-aide">${aide}</p>` : ''}</div>`;

const FAQ = [
  ['Ce générateur suffit-il pour être en règle ?', 'Il couvre les mentions d’identification de l’article 1-1 de la LCEN. Selon votre métier, d’autres s’ajoutent : vente en ligne, médiateur de la consommation, assurance décennale, profession réglementée, politique de confidentialité. La fiche officielle de Service Public Entreprendre les liste.'],
  ['Mes informations sont-elles envoyées ?', 'Non. Le texte est fabriqué dans votre navigateur. Rien n’est envoyé, rien n’est gardé : si vous fermez la page, tout disparaît.'],
  ['Qui est le directeur de la publication ?', 'La personne responsable de ce qui est publié. Pour une entreprise individuelle, c’est vous. Pour une société, c’est en général le gérant ou le président.'],
  ['Où mettre la page ?', 'Créez une page « Mentions légales » et placez son lien en bas de toutes les pages du site.'],
];

export default () => ({
  chemin: 'generateur-mentions-legales.html', langue: 'fr', type: 'WebApplication', publie: '2026-12-29', modifie: '2026-12-31', nomCourt: 'Générateur', scripts: ['controle.js', 'generateur.js'],
  titre: 'Générateur de mentions légales gratuit, à jour de la loi SREN',
  description: 'Remplissez, copiez : des mentions légales à jour de l’article 1-1 de la LCEN. SIRET vérifié, adresse de l’hébergeur déjà remplie. Gratuit, sans compte.',
  h1: 'Générez vos mentions légales',
  chapo: 'Le texte suit l’article 1-1 de la LCEN, en vigueur depuis mai 2024. Votre SIRET est vérifié, l’adresse de votre hébergeur est déjà remplie, et rien ne quitte votre navigateur.',
  schemas: [
    { '@type': 'WebApplication', '@id': `${SITE}generateur-mentions-legales.html#outil`, name: 'Générateur de mentions légales', url: `${SITE}generateur-mentions-legales.html`, description: 'Génère une page de mentions légales à jour de l’article 1-1 de la LCEN, avec vérification du SIRET et coordonnées de l’hébergeur.', applicationCategory: 'BusinessApplication', operatingSystem: 'Navigateur', isAccessibleForFree: true, inLanguage: 'fr', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, dateModified: '2026-12-31' },
    { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
  ],
  corps: `<div class="cadre feuille">
<div class="deux generateur" data-controle="ignorer">
<form id="mentions" novalidate>
  <fieldset class="choix"><legend class="etiquette">Vous êtes</legend>
    <label><input type="radio" name="type" value="ei" checked> Entreprise individuelle, micro-entreprise</label>
    <label><input type="radio" name="type" value="societe"> Société (SARL, SAS, EURL…)</label>
    <label><input type="radio" name="type" value="association"> Association</label>
    <label><input type="radio" name="type" value="particulier"> Particulier, site non professionnel</label>
  </fieldset>
  <div class="champs" id="identite">
    ${champ('nom', 'Prénom et nom', { pour: 'ei', auto: 'name', exemple: 'Camille Durand' })}
    ${champ('commercial', 'Nom commercial', { pour: 'ei', exemple: 'Durand Menuiserie', aide: 'S’il est différent de votre nom. La mention EI est ajoutée à votre nom.' })}
    ${champ('raison', 'Nom de la société ou de l’association', { pour: 'societe association', large: true, auto: 'organization', exemple: 'Durand Menuiserie' })}
    ${champ('forme', 'Forme juridique et capital', { pour: 'societe', large: true, exemple: 'SARL au capital de 5 000 €' })}
    ${champ('adresse', 'Adresse', { large: true, auto: 'address-line1', exemple: '12 rue des Artisans, 16700 Ruffec', aide: 'Entreprise individuelle : votre domicile, ou l’adresse où l’entreprise est domiciliée. Sinon : le siège social.' })}
    ${champ('telephone', 'Téléphone', { type: 'tel', auto: 'tel', exemple: '05 45 00 00 00' })}
    ${champ('courriel', 'E-mail', { type: 'email', auto: 'email', exemple: 'contact@mon-site.fr' })}
    ${champ('siret', 'SIRET', { exemple: '14 chiffres', aide: 'La clé de contrôle est vérifiée.' })}
    ${champ('registre', 'Registre', { exemple: 'RCS Angoulême ou RNE', aide: 'RCS pour les commerçants et les sociétés, RNE pour les autres.' })}
    ${champ('tva', 'Numéro de TVA', { pour: 'ei societe', large: true, exemple: 'FR 12 345678901', aide: 'Si vous en avez un.' })}
    ${champ('directeur', 'Directeur de la publication', { large: true, exemple: 'Camille Durand', aide: 'Une personne, pas une société. Laissez vide si c’est vous.' })}
  </div>
  <div class="champs">
    <div class="large"><label for="hebergeur">Hébergeur du site</label><select id="hebergeur"><option value="">Choisir…</option>${[...HEBERGEURS.liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map((h) => `<option value="${h.id}" data-societe="${echapper(h.societe)}" data-adresse="${echapper(h.adresse)}" data-telephone="${h.telephone || ''}">${h.nom}</option>`).join('')}<option value="autre">Autre hébergeur</option></select></div>
    ${champ('h-societe', 'Société qui héberge')}
    ${champ('h-telephone', 'Téléphone de l’hébergeur', { type: 'tel' })}
    ${champ('h-adresse', 'Adresse de l’hébergeur', { large: true })}
  </div>
</form>
<div class="resultat-mentions">
  <h2>Votre page</h2>
  <p id="manques" class="verdict" aria-live="polite">Remplissez le formulaire : la page s’écrit au fur et à mesure.</p>
  <div class="apercu" id="apercu"></div>
  <div class="boutons">
    <button type="button" class="bouton plein" id="copier-texte">Copier le texte</button>
    <button type="button" class="bouton" id="copier-html">Copier le code HTML</button>
  </div>
  <p class="discret">Dans WordPress, Wix ou Jimdo, collez le texte. Dans un site écrit à la main, collez le code.</p>
  <p>Votre site a un formulaire ? <a id="vers-confidentialite" href="generateur-politique-confidentialite.html">Faites aussi votre politique de confidentialité</a>, avec les mêmes coordonnées.</p>
</div>
</div>
</div>
<div class="cadre feuille article">
${sommaire([['loi', 'Ce que demande la loi'], ['questions', 'Questions fréquentes']])}
<article class="article-corps questions">
<h2 id="loi">Ce que demande la loi</h2>
<p>L’<a href="https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614">article 1-1 de la loi n° 2004-575 du 21 juin 2004</a> impose à un site professionnel son identité, son adresse, son téléphone, son numéro d’inscription, le nom du directeur de la publication, et les coordonnées de l’hébergeur. La fiche officielle y ajoute l’adresse e-mail, le numéro de TVA quand il existe, et la mention « EI » à côté du nom d’un entrepreneur individuel. Un particulier peut rester anonyme : il ne donne que son hébergeur.</p>
<p>Dans <a href="etude-sites-artisans.html">notre étude de {{analyses}} sites</a>, {{partIncompletes}} % des pages de mentions légales oublient au moins une de ces informations, et {{partArticle6}} % de celles qui citent la loi renvoient à l’ancien article.</p>
<h2 id="questions">Questions fréquentes</h2>
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
<p>Votre site a déjà une page ? <a href="verifier-mentions-legales.html">Vérifiez vos mentions légales</a> à partir de son adresse. Pour aller plus loin : la <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F37351">fiche officielle de Service Public Entreprendre</a>, notre <a href="mentions-legales-obligatoires.html">guide des mentions obligatoires</a> et des <a href="exemples-mentions-legales.html">exemples déjà remplis</a>. Cette page est une aide, pas un avis juridique.</p>
</article>
</div>`,
});

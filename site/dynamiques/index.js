import { SITE, DEPOT, EDITEUR, echapper, pourCent, nombre } from '../gabarit.js';
import { ESSAI } from '../../wordpress/demo.js';
import { SERVICE } from '../../src/adresse.js';
import { EPREUVE } from './epreuve.js';
import { FAMILLES } from '../familles.js';
import { morceaux } from '../scripts/communs/texte.js';
import { COPIES, vitrine } from '../vitrine.js';
import { OUTILS, guide, ligneGuide } from '../guides.js';

/** Les trois guides montrés sur l'accueil ; tous les autres sont à un clic. */
const A_LA_UNE = ['checklist-mise-en-ligne.html', 'mentions-legales-obligatoires.html', 'bandeau-cookies-obligatoire.html'];

const enHtml = (t) => morceaux(t).map((m) => (m.code ? `<code>${echapper(m.texte)}</code>` : echapper(m.texte))).join('');
const enCode = (t) => echapper(t).replace(/&nbsp;/g, '&amp;nbsp;');

const FAQ = [
  ['Qu’est-ce que controle-site-fr ?', 'controle-site-fr est un outil gratuit et libre qui relit un site internet en français. Vous donnez l’adresse : il lit jusqu’à 25 pages, ouvre 220 liens et vérifie {{nbControles}} points, des liens cassés aux mentions légales, du SIRET à l’accessibilité et au référencement. Il montre chaque faute à sa ligne, avec la correction à écrire.'],
  ['Est-ce vraiment gratuit ?', 'Oui. L’outil est un logiciel libre sous licence MIT : aucun compte, aucun essai limité, aucune publicité. Le code est public, vous pouvez le lire, le copier et le modifier.'],
  ['Mes fichiers sont-ils envoyés quelque part ?', 'Non. Quand vous choisissez un dossier ou collez du code, tout se passe dans votre navigateur. Quand vous donnez une adresse, notre serveur va lire les pages publiques de ce site et ouvre leurs liens. Il garde la lecture trois minutes en mémoire, pour la resservir à qui demande la même adresse, puis l’oublie : rien n’est écrit sur un disque. Le rapport affiche ensuite la page relue : votre navigateur charge ses images et ses styles, mais aucun de ses scripts ne se lance. L’adresse reste une heure dans le journal technique de l’hébergeur, puis elle est effacée.'],
  ['Pour quels sites ?', 'Tous les sites en français, quel que soit l’outil de création : WordPress, Wix, Jimdo, Webflow ou un site écrit à la main. L’adresse du site suffit : l’outil trouve les pages tout seul, en suivant les liens et le plan du site. Un site pas encore en ligne se relit avec son dossier.'],
  ['Combien de temps faut-il ?', 'Une dizaine de secondes pour un petit site, une minute au plus. Les pages s’affichent au fur et à mesure, et vous pouvez arrêter quand vous voulez.'],
  ['Que veut dire « alerte » ?', 'Une alerte se corrige avant la mise en ligne : lien cassé, image sans description, faux texte oublié. Un point « à vérifier » mérite un regard. Un conseil améliore le site, sans urgence.'],
  ['L’outil peut-il se tromper ?', 'Oui. Nous l’avons passé sur plus de mille vrais sites pour corriger ses fausses alertes, mais il en reste. Chaque règle peut être désactivée, et un signalement sur GitHub aide tout le monde.'],
  ['Ce contrôle remplace-t-il un avis juridique ?', 'Non. Il repère une mention légale absente ou un cookie sans accord. Il ne dit pas si votre site est conforme à toutes les lois qui s’appliquent à votre métier.'],
];

export default ({ etude, version, nbControles, regles, compteFamille, explications }) => {
  const faq = FAQ.map(([q, r]) => [q, r.replace('{{nbControles}}', nbControles)]);
  const v = vitrine(explications);
  const { mentions: m, telephone: t, analyses: n, sitesParRegle: s } = etude;
  const mesures = [
    [pourCent(m.citentArticle6, m.citentLaLoi), 'des pages qui citent la loi sur les mentions légales renvoient à un article remplacé en 2024', `${m.citentArticle6} pages sur ${m.citentLaLoi}. Aucune ne cite le nouveau.`, true],
    [pourCent(s['liens/sans-nom'], n), 'ont au moins un lien sans nom, muet pour un lecteur d’écran', 'Souvent une icône seule.'],
    [pourCent(m.incompletes, m.pagesLues), 'des pages de mentions légales oublient une information obligatoire', 'Directeur de la publication, numéro d’entreprise, hébergeur ou téléphone.'],
    [pourCent(t.nonCliquable, t.avecNumero), 'des sites qui affichent un numéro de téléphone ne le rendent pas cliquable', 'Sur un téléphone, il faut le recopier.'],
  ];
  return {
    chemin: 'index.html', type: 'WebApplication', langue: 'fr', publie: '2026-12-09', modifie: '2027-01-02', nomCourt: 'Accueil',
    traductions: { fr: 'index.html', en: 'en/index.html' }, scripts: ['accueil.js'], moteur: 'controle.js',
    titre: 'Tester son site internet gratuitement | controle-site-fr',
    description: 'Audit gratuit et sans compte : collez l’adresse, corrigez liens cassés, textes oubliés, mentions légales, accessibilité et référencement.',
    h1: 'Vérifiez votre site avant vos clients.',
    schemas: [
      { '@type': ['SoftwareApplication', 'WebApplication'], '@id': `${SITE}#outil`, name: 'controle-site-fr', alternateName: 'Contrôle site FR', url: SITE, description: `Outil libre et gratuit qui contrôle ${nbControles} points d’un site en français : liens cassés, textes de brouillon, mentions légales, SIRET, typographie, accessibilité, référencement.`, applicationCategory: 'DeveloperApplication', operatingSystem: 'Navigateur, Windows, macOS, Linux', softwareVersion: version, inLanguage: 'fr', isAccessibleForFree: true, screenshot: `${SITE}apercus/copie.webp`, license: 'https://opensource.org/licenses/MIT', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, sameAs: [DEPOT, 'https://www.npmjs.com/package/controle-site-fr', 'https://github.com/marketplace/actions/controle-site-fr'], featureList: ['La vraie page avec chaque faute entourée et la correction dans la marge', ...OUTILS.map((o) => o.nom), ...FAMILLES.map((f) => f.nom)] },
      { '@type': 'FAQPage', '@id': `${SITE}#questions`, mainEntity: faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    bandeau: `  <div class="cadre une" id="zone">
    <div>
      <h1>Vérifiez votre site avant vos clients.</h1>
      <p class="chapo">Donnez son adresse : liens cassés, mentions légales, accessibilité, référencement, tout est relu en une minute, avec la correction à écrire. Gratuit, sans compte et sans cookie.</p>
      <form class="adresse" id="formulaire">
        <label for="url">Adresse du site à relire</label>
        <div class="rang">
          <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr">
          <button type="submit" id="lancer">Relire le site</button>
        </div>
        <div class="sous-champ">
          <label class="une-page" for="une-page"><input type="checkbox" id="une-page"> Seulement cette page</label>
          <button type="button" class="en-lien" id="exemple">Voir un exemple</button>
        </div>
      </form>
      <p class="hors-ligne">Pas encore en ligne ? <button type="button" class="en-lien" id="choisir">Relisez son dossier</button> ou <button type="button" class="en-lien" id="montrer-code">collez son code HTML</button>.</p>
      <input type="file" id="dossier" multiple hidden aria-label="Dossier du site à relire">
    </div>
    ${EPREUVE}
  </div>`,
    corps: `<section class="rapport" id="zone-code" aria-label="Relire du code HTML" hidden>
  <div class="cadre"><div class="feuille">
    <label for="html">Code HTML de la page</label>
    <textarea id="html" class="code" spellcheck="false"></textarea>
    <div class="boutons">
      <button type="button" class="bouton plein" id="coller">Relire ce code</button>
      <button type="button" class="bouton" id="corriger">Corriger la typographie</button>
      <button type="button" class="bouton" id="copier" hidden>Copier le code corrigé</button>
    </div>
    <p class="discret" id="corrige" aria-live="polite" hidden></p>
  </div></div>
</section>
<p class="hors-vue" id="annonce" role="status"></p>
<section class="rapport" id="resultat" aria-label="Rapport" hidden></section>

<section class="partie vitrine">
  <div class="cadre vitrine-tete">
    <h2>Votre vraie page, corrigée dans la marge</h2>
    <div>
      <p class="intro">Le rapport ouvre votre vraie page, entoure chaque faute et dit comment la corriger. Ici, le site d’essai d’une menuiserie : ${v.alertes} alertes, ${v.attention} points à vérifier, ${v.conseils} conseils.</p>
      <p><button type="button" class="bouton plein" data-exemple>Ouvrir ce rapport</button></p>
    </div>
  </div>
  <div class="cadre">
    <picture class="copie-image">
      ${COPIES.map(({ fichier, media, largeur, hauteur }) => `<source media="${media}" srcset="apercus/${fichier}" width="${largeur}" height="${hauteur}">`).join('')}
      <img src="apercus/${COPIES[COPIES.length - 1].fichier}" width="${COPIES[COPIES.length - 1].largeur}" height="${COPIES[COPIES.length - 1].hauteur}" loading="lazy" decoding="async" alt="La page d’accueil de la Menuiserie Durand dans le rapport : six fautes entourées et numérotées. Dans la marge, en écriture d’école : image sans description, image introuvable, taille à indiquer, espace oubliée, texte de brouillon, lien cassé.">
    </picture>
    <h3 class="etal-titre">Et toutes les pages, étalées sur la table</h3>
  </div>
  <ul class="etal" tabindex="0" aria-label="Les ${v.pages} pages du site d’essai">
    ${v.feuillets.join('\n    ')}
  </ul>
  <div class="cadre">
    <ul class="corrections">
      ${v.corrections.join('\n      ')}
    </ul>
  </div>
</section>

<section class="partie blanche">
  <div class="cadre">
    <h2>Une seule question ? Un seul outil</h2>
    <p class="intro">Les mêmes contrôles, un par un. Gratuits, sans compte, avec la réponse tout de suite.</p>
    <ul class="guides">
      ${OUTILS.filter((o) => o.page !== 'extension-wordpress.html').map((o) => ligneGuide(o)).join('\n      ')}
    </ul>
  </div>
</section>

<section class="partie">
  <div class="cadre deux">
    <div>
      <h2>Ce qui manque sur ${nombre(n)} vrais sites d’artisans</h2>
      <p class="intro">En décembre 2026, nous avons passé l’outil sur ${nombre(n)} sites d’entreprises du bâtiment, tirés au hasard dans une liste publique. ${pourCent(n - etude.alertes.sansAlerte, n)} % ont au moins une alerte dès la page d’accueil.</p>
      <p><a href="etude-sites-artisans.html">Lire l’étude, sa méthode et ses limites</a></p>
    </div>
    <ul class="barres">
      ${mesures.map(([p, quoi, detail, fort]) => `<li${fort ? ' class="fort"' : ''}><span class="quoi">${quoi}<small>${detail}</small></span><span class="part">${p} %</span><span class="piste" aria-hidden="true"><i data-l="${p}"></i></span></li>`).join('\n      ')}
    </ul>
  </div>
</section>

<section class="partie blanche">
  <div class="cadre">
    <h2>${nbControles} points relus, de la virgule à la loi</h2>
    <p class="intro">Chaque signalement dit pourquoi il compte et comment corriger. Les règles d’accessibilité citent le critère WCAG, les règles légales citent l’article.</p>
    <div class="familles">
      ${FAMILLES.filter((f) => f.accueil).map((f, i) => {
    const [pourquoi, corriger, exemple] = explications[f.vedette];
    const n = compteFamille(f.id);
    return `<details name="familles"${i ? '' : ' open'}>
        <summary><h3>${f.nom}</h3><span class="quoi">${f.accueil}</span><span class="n">${n} ${n > 1 ? 'points' : 'point'}</span></summary>
        <div class="famille-corps">
          <div>
            <p class="vedette"${f.id === 'brouillon' ? ' data-controle="ignorer"' : ''}>${enHtml(regles[f.vedette].fr.replace(/\.$/, ''))}</p>
            <p>${enHtml(pourquoi)}</p>
            <p><strong>Corriger.</strong> ${enHtml(corriger)}</p>
            <p><a href="regles.html#${f.id}">${n > 1 ? `Les ${n} contrôles : ${f.nom.toLowerCase()}` : 'Le contrôle en détail'}</a></p>
          </div>
          ${exemple ? `<div class="exemple" data-controle="ignorer">${exemple[0] ? `<div><span>Avant</span><pre class="avant"><code>${enCode(exemple[0])}</code></pre></div>` : ''}<div><span>Après</span><pre><code>${enCode(exemple[1])}</code></pre></div></div>` : ''}
        </div>
      </details>`;
  }).join('\n      ')}
    </div>
  </div>
</section>

<section class="partie sur-wordpress">
  <div class="cadre deux">
    <div>
      <h2>Votre site est sur WordPress ?</h2>
      <p class="intro">Une extension gratuite relit toutes vos pages sans quitter l’administration, brouillons compris. Elle mène à la page à modifier, et corrige la typographie en un clic.</p>
      <div class="boutons">
        <a class="bouton plein" href="extension-wordpress.html">Voir l’extension</a>
        <a class="bouton" href="${ESSAI.replace(/&/g, '&amp;')}">L’essayer maintenant</a>
      </div>
      <p class="discret">L’essai ouvre un vrai WordPress dans votre navigateur. Sans compte, rien à installer.</p>
    </div>
    <div class="fenetre"><picture><source media="(max-width: 40rem)" srcset="apercus/wordpress-telephone.webp 1080w" sizes="22rem" width="1080" height="2340"><img src="apercus/wordpress-rapport-petit.webp" srcset="apercus/wordpress-rapport-petit.webp 1160w, apercus/wordpress-rapport.webp 2320w" sizes="(max-width: 62rem) 92vw, 680px" width="1160" height="1124" loading="lazy" decoding="async" alt="Le rapport de l’extension dans l’administration de WordPress : trois alertes à corriger, les pages du site en vignettes, et la page d’accueil annotée au stylo."></picture></div>
  </div>
</section>

<section class="partie nuit courte">
  <div class="cadre nuit-tete">
    <div>
      <h2>À chaque mise en ligne, sans y penser</h2>
      <p class="intro">Le même outil, en une commande. Il relit tout le dossier et bloque la publication tant qu’il reste une alerte.</p>
    </div>
    <div>
      <div class="commande seule"><pre><code>npx controle-site-fr mon-site</code></pre><button type="button" data-copier="npx controle-site-fr mon-site">Copier</button></div>
      <p><a href="controler-site-ligne-de-commande.html">Les options, GitHub, GitLab et les autres</a></p>
    </div>
  </div>
</section>

<section class="partie">
  <div class="cadre deux egales">
    <div>
      <h2>Ou demandez à votre assistant IA</h2>
      <p class="intro">Claude, ChatGPT et Mistral peuvent appeler l’outil tout seuls, et relire le site entier. Ils répondent avec les vraies erreurs, sans deviner.</p>
      <p class="etiquette">L’adresse à coller dans l’assistant</p>
      <div class="commande adresse"><pre><code>${SERVICE}mcp</code></pre><button type="button" data-copier="${SERVICE}mcp">Copier</button></div>
      <p class="discret">Gratuit, sans compte. L’outil lit des pages publiques et ne modifie rien.</p>
      <p><a href="assistants-ia.html">Le brancher, pas à pas</a></p>
    </div>
    <figure class="echange">
      <p class="demande">Vérifie mon site avant que je l’annonce à mes clients.</p>
      <div class="replique">
        <p>J’ai relu les ${v.pages} pages : ${v.alertes} alertes à corriger avant l’annonce. Les trois plus pressées :</p>
        <ol>${v.reponse}</ol>
        <p>Je vous donne le code corrigé ?</p>
      </div>
      <figcaption>Exemple de réponse, d’après le rapport du site d’essai.</figcaption>
    </figure>
  </div>
</section>

<section class="partie blanche">
  <div class="cadre deux">
    <div>
      <h2>Ce que l’outil ne voit pas</h2>
      <p class="intro">Un relecteur honnête dit où il s’arrête.</p>
    </div>
    <div>
      <p><strong>Le sens.</strong> Un tarif faux, une mauvaise adresse, une promesse intenable : relisez-les vous-même, ou faites-les relire par le client.</p>
      <p><strong>Ce que la page fabrique après coup.</strong> Un menu ou un bandeau de cookies ajouté par un script n’est pas toujours visible dans le code de la page.</p>
      <p><strong>La beauté et la vitesse réelle.</strong> Pour la vitesse, <a href="https://pagespeed.web.dev/">PageSpeed Insights</a>, de Google, est gratuit.</p>
      <p><strong>Le fond d’un très grand site.</strong> Avec une adresse, l’outil relit jusqu’à 25 pages et 220 liens, en commençant par les plus proches de l’accueil. Avec le dossier du site, il relit tout.</p>
    </div>
  </div>
</section>

<section class="partie">
  <div class="cadre">
    <h2>Les guides pour corriger</h2>
    <ul class="guides">
      ${A_LA_UNE.map((p) => ligneGuide(guide(p))).join('\n      ')}
    </ul>
    <p class="tous"><a class="bouton" href="guides.html">Tous les guides</a></p>
  </div>
</section>

<section class="partie blanche questions">
  <div class="cadre deux">
    <h2>Questions fréquentes</h2>
    <div>
      ${faq.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n      ')}
    </div>
  </div>
</section>`,
    regles,
  };
};

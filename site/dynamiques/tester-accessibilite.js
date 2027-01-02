import { SITE, EDITEUR, avecSommaire, sommaire, enClair, pourCent } from '../gabarit.js';
import { A_LA_MAIN, RGAA, VUS } from '../accessibilite.js';

const CHEMIN = 'tester-accessibilite-site.html';
const JOUR = '2026-12-31';
const CRITERES = 'https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/';
const ESSENTIELS = 'https://design.numerique.gouv.fr/outils/audit-rapide/';
const CHAMP = 'https://accessibilite.numerique.gouv.fr/obligations/champ-application/';
const DGCCRF = 'https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/professionnels-vos-produits-et-services-doivent-etre-conformes-la-directive-accessibilite';
const DISPENSE = 'https://entreprendre.service-public.gouv.fr/actualites/A18669';

const nb = Object.keys(RGAA).length;
const FAQ = [
  ['Un résultat sans défaut veut-il dire que mon site est accessible ?', `Non. L’outil cherche ${nb} défauts précis dans le code. Il ne sait pas si un texte alternatif dit vrai, si le menu marche au clavier ou si une couleur se lit bien. Aucun outil automatique ne le sait vraiment : seule une personne peut le dire.`],
  ['L’outil donne-t-il un taux de conformité au RGAA ?', 'Non, et méfiez-vous d’un outil qui en donne un tout seul. Le taux se calcule après l’examen des 106 critères par une personne formée. Ara, l’outil gratuit de l’État, guide cet audit et rédige le rapport.'],
  ['Quelle différence entre le RGAA et les WCAG ?', 'Les WCAG sont les règles internationales, écrites par le W3C. Le RGAA est la méthode française pour vérifier qu’un site les respecte. Notre rapport donne les deux numéros de critère. Une version 5 du RGAA est en préparation.'],
  ['Mon site est-il gardé quelque part ?', 'Non. Notre serveur va chercher vos pages publiques, et le test se fait dans votre navigateur. L’adresse reste une heure dans le journal technique de l’hébergeur, puis elle est effacée.'],
];

const geste = ([nom, quoi, criteres]) => `<li><strong>${nom}.</strong> ${quoi} <span class="discret">(${criteres.length > 1 ? 'critères' : 'critère'} ${criteres.join(', ')})</span></li>`;
const gestes = A_LA_MAIN.map(geste).join('\n');
const CONTRASTE = 'Un texte gris clair sur fond blanc fatigue tout le monde. Il faut un rapport de 4,5 entre le texte et son fond : <a href="https://webaim.org/resources/contrastchecker/">ce calculateur</a> (en anglais) le donne à partir des deux couleurs. <span class="discret">(critère 3.2)</span>';
const LOUPE = 'Agrandissez la page à 200 % avec Ctrl et +, ou Cmd et + sur un Mac. Rien ne doit être coupé ni se chevaucher. <span class="discret">(critère 10.4)</span>';

export default ({ etude, analyses }) => {
  const part = (regle) => `${pourCent(etude.sitesParRegle[regle], etude.analyses)} %`;
  const contenu = `<div class="reponse"><p>L’État publie une liste de <a href="${ESSENTIELS}">25 critères « absolument essentiels »</a> pour qu’un site soit utilisable par tous. Cet outil en examine <strong>${VUS.length} tout seul</strong>, sur 25 pages au plus. Les ${25 - VUS.length} autres se vérifient à la main : ${['', '', '', '', '', 'cinq', 'six', 'sept', 'huit'][A_LA_MAIN.length]} gestes simples suffisent pour commencer.</p></div>
<h2>Ce que l’outil teste tout seul</h2>
<table class="fiches">
<thead><tr><th scope="col">Ce qu’il cherche</th><th scope="col">Critère RGAA</th></tr></thead>
<tbody>
${VUS.map(([n, quoi]) => `<tr><th scope="row">${quoi}</th><td data-nom="Critère RGAA"><a href="${CRITERES}#${n}">${n}</a></td></tr>`).join('\n')}
</tbody></table>
<p>Il relève aussi quatre défauts hors de cette liste : un texte alternatif qui ne décrit rien, comme « IMG_2043 » (critère 1.3), une vidéo ou une carte intégrée sans titre (2.1), le même titre sur plusieurs pages (8.6) et le zoom bloqué sur téléphone (10.4).</p>
<h2 id="a-la-main-guide">Ce qui se vérifie à la main</h2>
<ol>
${gestes}
</ol>
<p>Deux vérifications de plus, hors de la liste des 25, changent vraiment la lecture :</p>
<ul>
<li><strong>Le contraste.</strong> ${CONTRASTE}</li>
<li><strong>La loupe.</strong> ${LOUPE}</li>
</ul>
<h2>Votre site doit-il être accessible ?</h2>
<table class="fiches">
<thead><tr><th scope="col">Votre cas</th><th scope="col">Ce que dit la règle</th></tr></thead>
<tbody>
<tr><th scope="row">Site vitrine, sans vente en ligne</th><td>Il ne figure pas dans la <a href="${DGCCRF}">liste des services concernés</a> depuis le 28 juin 2025.</td></tr>
<tr><th scope="row">Boutique en ligne, petite entreprise</th><td><a href="${DISPENSE}">Dispensée</a> : aucune obligation pour un prestataire de services de moins de 10 salariés, avec moins de 2 millions d’euros de chiffre d’affaires ou de bilan.</td></tr>
<tr><th scope="row">Boutique en ligne, au-delà</th><td>Obligatoire depuis le 28 juin 2025. Chaque infraction peut coûter 7&nbsp;500&nbsp;€.</td></tr>
<tr><th scope="row">Administration, délégataire de service public, entreprise de plus de 250 millions d’euros de chiffre d’affaires</th><td><a href="${CHAMP}">Obligatoire</a>, avec une déclaration d’accessibilité à publier.</td></tr>
</tbody></table>
<p>Sources : fiche de la DGCCRF mise à jour le 22 octobre 2026 et rappel du champ d’application du RGAA, lus le ${enClair(JOUR)}. Ce tableau résume, il ne remplace pas un avis juridique.</p>
<h2>Les défauts que nous trouvons le plus</h2>
<p>En décembre 2026, nous avons relu la page d’accueil de ${analyses} sites d’entreprises du bâtiment, <a href="etude-sites-artisans.html">tirés au hasard</a> :</p>
<ul>
<li><strong>${part('accessibilite/titre-saute')}</strong> sautent un niveau de titre ;</li>
<li><strong>${part('liens/sans-nom')}</strong> ont au moins un lien sans nom, souvent une icône de réseau social ;</li>
<li><strong>${part('images/alt-vide-dans-lien')}</strong> ont une image cliquable muette ;</li>
<li><strong>${part('formulaires/champ-sans-nom')}</strong> ont un champ de formulaire sans étiquette ;</li>
<li><strong>${part('accessibilite/zoom-bloque')}</strong> empêchent d’agrandir la page sur un téléphone.</li>
</ul>
<p>Presque tous se corrigent en une ligne de code. Pour les images, suivez notre guide du <a href="texte-alternatif-image.html">texte alternatif</a>. Pour le reste, chaque <a href="regles.html#accessibilite">contrôle expliqué</a> montre le code avant et après.</p>
<h2>Aller plus loin</h2>
<ul>
<li><a href="https://wave.webaim.org/">WAVE</a> (en anglais) montre les défauts d’une page à leur place, contrastes compris.</li>
<li><a href="https://ara.numerique.gouv.fr/">Ara</a>, de l’État, guide un audit complet. Il ne teste rien tout seul : il faut connaître la méthode.</li>
</ul>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'fr', type: 'WebApplication', publie: JOUR, modifie: JOUR, nomCourt: 'Tester l’accessibilité', scripts: ['tester-accessibilite.js'], moteur: 'controle.js',
    titre: 'Test d’accessibilité d’un site web, gratuit et en ligne',
    description: `Donnez l’adresse : ${nb} défauts d’accessibilité cherchés sur 25 pages, chacun à sa ligne, avec la correction et le critère RGAA. Gratuit, sans compte.`,
    h1: 'Testez l’accessibilité de votre site',
    chapo: 'Donnez son adresse. L’outil montre ce qui gêne une personne aveugle, malvoyante ou qui navigue sans souris, et comment le corriger.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Adresse du site à tester</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.mon-site.fr">
        <button type="submit" id="lancer">Tester le site</button>
      </div>
      <p class="garantie">Gratuit, sans compte et sans cookie.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN}#outil`, name: 'Test d’accessibilité d’un site web', url: `${SITE}${CHEMIN}`, description: `Relit jusqu’à 25 pages d’un site à partir de son adresse et signale ${nb} défauts d’accessibilité, avec la ligne, la correction, le critère WCAG 2.2 et le critère RGAA.`, applicationCategory: 'DeveloperApplication', operatingSystem: 'Navigateur', inLanguage: 'fr', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, author: EDITEUR, isPartOf: { '@id': `${SITE}#site` }, dateModified: JOUR },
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
</article>
</div>
<template id="a-la-main"><section class="point a-la-main"><h3>À vérifier vous-même</h3><p>Ces points sont aussi importants que les précédents, et aucun robot ne sait les juger.</p><ol>
${gestes}
<li><strong>Mesurez le contraste.</strong> ${CONTRASTE}</li>
<li><strong>Sortez la loupe.</strong> ${LOUPE}</li>
</ol></section></template>`,
  };
};

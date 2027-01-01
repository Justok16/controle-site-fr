// Ce que les pages sur le bouton de rétractation ont en commun, quelle que soit la langue :
// les textes à recopier, l'exemple que l'on essaie, les mesures, et la page elle-même pour l'espagnol et l'allemand.
import fs from 'node:fs';
import { EDITEUR, SITE, avecSommaire, echapper, enClair, pourCent, sommaire } from './gabarit.js';
import { ACCUSES } from './scripts/communs/accuse.js';

const lire = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
/** La phrase des conditions de vente, dans chaque langue. */
export const PHRASES = lire('retractation-phrases.json');
/** Les lois nationales, leurs dates et leurs sources. */
export const PAYS = lire('retractation-pays.json');
const EUROPE = lire('retractation-europe.json');

const TOUTE_L_UNION = 'en/eu-withdrawal-button-checker.html';
/** Les versions de la page : hreflang, menu des langues. Qui ne lit aucune de ces langues reçoit l'anglaise, qui parle de toute l'Union. */
export const TRADUCTIONS = { fr: 'bouton-retractation-obligatoire.html', en: TOUTE_L_UNION, es: 'es/boton-de-desistimiento.html', de: 'de/widerrufsbutton-pruefen.html', defaut: TOUTE_L_UNION };

/** « § 356a BGB », « Abs. 2 » et « art. 105 » ne se coupent pas en fin de ligne. Pas dans une balise : une adresse reste telle quelle. */
const articlesEntiers = (html) => html.replace(/<pre[\s\S]*?<\/pre>|<[^>]+>|(?:§§?|\bAbs\.|\bArt\.|\bartículo) (?=\d)|(?<=\d[a-z]?) (?=(?:BGB|UWG|FAGG|bis)\b)/g, (m) => (m === ' ' ? '\u00a0' : m[0] === '<' ? m : m.replace(' ', '\u00a0')));

const enAttribut = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '&#10;');
/** Un texte à recopier : ce qui reste à remplir, entre crochets, est en rouge. */
export const enPage = (t) => echapper(t).replace(/\[[^\]]+\]/g, '<span class="manque">$&</span>');
/** Le bouton qui copie un texte de la page. id : pour un texte qui change sous les yeux du visiteur. */
export const copier = (texte, nom, id) => `<p class="copies"><button type="button" class="lien"${id ? ` id="${id}"` : ''} data-copier="${enAttribut(texte)}">${nom}</button></p>`;
/** Un message, paragraphe par paragraphe, puis son bouton. */
export const message = (texte, nom) => `<div class="apercu">${texte.split('\n\n').map((p) => `<p>${enPage(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>\n${copier(texte, nom)}`;
/** Le trait de crayon qui entoure le lien de l'exemple. */
export const OVALE = '<svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M14 39C6 15 56 5 108 6c52 1 86 10 84 26-2 17-46 24-94 23C52 54 12 48 12 32 12 18 44 9 78 8"/></svg>';

/** Les pays mesurés, du plus avancé au moins avancé. France : même tirage, mêmes règles, dans retractation.json. */
export const MESURES = [...Object.entries(EUROPE.pays).map(([nom, m]) => ({ nom, ...m })), { nom: 'France', ...lire('retractation.json') }].map((m) => ({ ...m, part: pourCent(m.clair, m.boutiques) })).sort((a, b) => b.clair / b.boutiques - a.clair / a.boutiques);
export const mesure = (nom) => MESURES.find((m) => m.nom === nom);
export const BOUTIQUES = MESURES.reduce((n, m) => n + m.boutiques, 0);
export const ecartees = (champ) => MESURES.reduce((n, m) => n + m.ecartees[champ], 0);
/** noms : les pays dans la langue de la page ; detail(m) : la ligne sous le nom. */
export const barres = (noms, detail, pourCent = '%') => `<ul class="barres">
${MESURES.map((m) => `<li><span class="quoi">${noms[m.nom] || m.nom}<small>${detail(m)}</small></span><span class="part">${m.part}${pourCent}</span><span class="piste" aria-hidden="true"><i data-l="${m.part}"></i></span></li>`).join('\n')}
</ul>`;
/** titres : [pays, boutiques, clair, vague, ailleurs, rien] ; courts : les mêmes, pour l'en-tête du tableau. */
export const tableauDesPays = (noms, titres, courts = titres) => `<table class="fiches chiffrees-pays"><thead><tr>${courts.map((t, i) => `<th scope="col"${i ? ' class="n"' : ''}>${t}</th>`).join('')}</tr></thead>
<tbody>${MESURES.map((m) => `<tr><th scope="row">${noms[m.nom] || m.nom}</th>${['boutiques', 'clair', 'vague', 'ailleurs', 'rien'].map((c, i) => `<td class="n" data-nom="${titres[i + 1]}">${m[c]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

/** Un tableau « votre cas / ce qu'il faut ». lignes : [cas, réponse, outil reconnu] ; l'outil sert au bilan, voir verifier-retractation.js. */
export const fiches = ([a, b], lignes) => `<table class="fiches">
<thead><tr><th scope="col">${a}</th><th scope="col">${b}</th></tr></thead>
<tbody>
${lignes.map(([cas, reponse, outil]) => `<tr${outil ? ` data-outil="${outil}"` : ''}><th scope="row">${cas}</th><td data-nom="${b}">${reponse}</td></tr>`).join('\n')}
</tbody></table>`;

/**
 * Trois écrans que l'on essaie : le lien, le formulaire, l'accusé de réception. scripts/communs/exemple-retractation.js les fait vivre.
 * t : { langue, boutique, retour, pied: [avant, après], titres, lien, confirmer, champs, exemple, copies, mains }
 */
export const demonstration = (t) => `<div class="etapes-client" id="demonstration" data-boutique="${t.boutique}" data-retour="${t.retour}">
<section class="ecran"><h3>${t.titres[0]}</h3>
<div class="vue bas-de-page"><p>${t.boutique}</p><ul>${t.pied[0].map((l) => `<li>${l}</li>`).join('')}<li class="entoure"><a href="#exemple" id="vers-renoncer">${t.lien}</a>${OVALE}</li>${t.pied[1].map((l) => `<li>${l}</li>`).join('')}</ul></div>
${copier(t.lien, t.copies[0])}</section>
<section class="ecran" id="exemple" tabindex="-1"><h3>${t.titres[1]}</h3>
<div class="vue"><label for="d-nom">${t.champs[0]}</label><input type="text" id="d-nom" value="${t.exemple.nom}" autocomplete="off" maxlength="60">
<label for="d-commande">${t.champs[1]}</label><input type="text" id="d-commande" value="${t.exemple.commande}" autocomplete="off" maxlength="30">
<label for="d-courriel">${t.champs[2]}</label><input type="text" id="d-courriel" value="${t.exemple.courriel}" autocomplete="off" inputmode="email" maxlength="80">
<button type="button" class="bouton plein" id="d-confirmer">${t.confirmer}</button></div>
${copier(t.confirmer, t.copies[1])}</section>
<section class="ecran"><h3>${t.titres[2]}</h3>
<div class="vue courriel" id="d-accuse" aria-live="polite">${ACCUSES[t.langue]({ ...t.exemple, retour: t.retour, boutique: t.boutique }).split('\n\n').map((p) => `<p>${echapper(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
<p class="main" aria-hidden="true">${t.main}</p></section>
</div>`;

/** La page d'un pays : son vérificateur, ses textes, sa loi. Le contenu vient de dynamiques/, tout le reste est ici. */
export function pageDuPays({ langue, jour, titre, description, h1, chapo, nomCourt, adresse, garantie, outil, contenu, questions, faq, avis, resultat, miseAJour }) {
  const chemin = TRADUCTIONS[langue];
  const { html, titres } = avecSommaire(contenu);
  const url = `${SITE}${chemin}`;
  return {
    chemin, langue, type: 'WebApplication', publie: jour, modifie: jour, nomCourt, titre, description, h1, chapo: articlesEntiers(chapo), scripts: ['retractation-pays.js'], moteur: 'controle.js', traductions: TRADUCTIONS,
    entete: `<form class="adresse" id="formulaire">
      <label for="url">${adresse.nom}</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="${adresse.exemple}">
        <button type="submit" id="lancer">${adresse.bouton}</button>
      </div>
      <p class="garantie">${garantie}</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${url.replace('.html', '')}#outil`, name: outil.nom, url, description: outil.description, applicationCategory: 'BusinessApplication', operatingSystem: outil.navigateur, inLanguage: langue, isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, publisher: EDITEUR },
      { '@type': 'FAQPage', inLanguage: langue, mainEntity: faq.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: articlesEntiers(`<p class="hors-vue" id="annonce" role="status"></p>
<section class="rapport" id="resultat" tabindex="-1" aria-label="${resultat}" hidden></section>
<div class="cadre feuille article">
${sommaire([...titres, [questions.id, questions.nom]], langue)}
<article class="article-corps">
<p class="dates">${miseAJour(enClair(jour, langue))}</p>
${html}
<h2 id="${questions.id}">${questions.nom}</h2>
<div class="questions">
${faq.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
<p class="discret apres-questions">${avis}</p>
</article>
</div>`),
  };
}

import { echapper, nombre, pourCent } from '../gabarit.js';
import { ancre } from '../../src/catalogue.js';
import { FAMILLES, sommaireFamilles } from '../familles.js';
import { remedes } from '../scripts/communs/remedes.js';
import { morceaux } from '../scripts/communs/texte.js';

const NIVEAUX = { alerte: 'Alerte', avertissement: 'Attention', info: 'Conseil' };
const enHtml = (t) => morceaux(t).map((m) => (m.code ? `<code>${echapper(m.texte)}</code>` : echapper(m.texte))).join('');
const enCode = (t) => echapper(t).replace(/&nbsp;/g, '&amp;nbsp;');

/** Part des vrais sites où la règle s'est déclenchée, avec son vrai dénominateur. */
export function frequence(id, etude) {
  const { mentions: m, analyses, sitesParRegle } = etude;
  const juridique = { 'legal/mentions-legales': [m.sansTrace, analyses], 'legal/directeur-publication-absent': [m.sansDirecteur, m.pagesLues], 'legal/numero-absent': [m.sansNumero, m.pagesLues], 'legal/hebergeur-absent': [m.sansHebergeur, m.pagesLues], 'legal/telephone-absent': [m.sansTelephone, m.pagesLues], 'legal/article-perime': [m.citentArticle6, m.citentLaLoi] };
  if (juridique[id]) return { n: juridique[id][0], total: juridique[id][1], quoi: id === 'legal/mentions-legales' ? 'sites' : id === 'legal/article-perime' ? 'pages qui citent la loi' : 'pages de mentions légales' };
  return sitesParRegle[id] ? { n: sitesParRegle[id], total: analyses, quoi: 'sites' } : null;
}

export default ({ regles, nbControles, nbRegles, nbEnLigne, explications, etude }) => {
  const fiche = ([id, r]) => {
    const [pourquoi, corriger, exemple] = explications[id];
    const f = frequence(id, etude);
    const part = f && `${pourCent(f.n, f.total) || 'moins de 1'} %`;
    return `<article class="regle ${r.niveau}" id="${ancre(id)}" data-niveau="${r.niveau}"><details class="pli">
<summary><span class="niveau">${NIVEAUX[r.niveau]}</span><h3${id === 'brouillon/texte-oublie' ? ' data-controle="ignorer"' : ''}>${enHtml(r.fr.replace(/\.$/, ''))}</h3><span class="fois">${f ? `${part} des ${f.quoi === 'sites' ? 'sites' : 'mentions'}` : ''}</span></summary>
<div class="regle-corps">
<div>
<p>${enHtml(pourquoi)}</p>
<p><strong>Corriger.</strong> ${enHtml(corriger)}</p>
${remedes(id).length ? `<p class="remedes">${remedes(id).map(([page, nom]) => `<a href="${page}">${nom}</a>`).join(' ')}</p>\n` : ''}${exemple ? `<div class="exemple" data-controle="ignorer">${exemple[0] ? `<div><span>Avant</span><pre class="avant"><code>${enCode(exemple[0])}</code></pre></div>` : ''}<div><span>Après</span><pre><code>${enCode(exemple[1])}</code></pre></div></div>` : ''}
</div>
<div class="cote">
<p class="cle">${id}</p>
${f ? `<p>Vu sur ${part} des ${nombre(f.total)} ${f.quoi} de <a href="etude-sites-artisans.html">notre étude</a>.</p>` : ''}
${r.ref ? `<p>${/^WCAG/.test(r.ref) ? `<a href="https://www.w3.org/Translations/WCAG22-fr/">${r.ref.replace(' — ', ', critère ')}</a>` : r.ref.replace(' / GDPR', '')}</p>` : ''}
</div>
</div>
</details></article>`;
  };
  return {
    chemin: 'regles.html', langue: 'fr', type: 'Article', publie: '2026-12-29', modifie: '2026-12-31', nomCourt: 'Les contrôles',
    traductions: { fr: 'regles.html', en: 'en/rules.html' }, scripts: ['regles.js'],
    titre: `Les ${nbControles} erreurs à chercher sur un site, et leur correction`,
    description: `Accessibilité, mentions légales, liens, images, référencement, typographie : ${nbControles} erreurs de site expliquées, avec le code corrigé et leur fréquence réelle.`,
    h1: `Les ${nbControles} contrôles, expliqués`,
    h1Partage: 'Chaque contrôle, expliqué', // sans nombre : une règle de plus ne demande pas de refaire l'image de partage
    chapo: `Pour chaque erreur : pourquoi elle compte, comment la corriger et combien de vrais sites la font. ${nbRegles} règles relisent le code des pages, ${nbEnLigne} contrôles regardent le site en ligne et son serveur. <a href="./">Relire un site</a>.`,
    corps: `<div class="cadre feuille">
<div class="recherche" id="recherche" hidden>
  <div><label for="filtre">Chercher une règle</label><input type="text" id="filtre" autocomplete="off" placeholder="téléphone, alt, SIRET…"></div>
  <div class="filtres" role="group" aria-label="Afficher ou masquer">
    ${[['alerte', 'Alertes'], ['avertissement', 'Attention'], ['info', 'Conseils']].map(([n, t]) => `<button type="button" class="f-${n}" data-filtre="${n}" aria-pressed="true">${t}</button>`).join('')}
  </div>
</div>
<p class="discret" id="compte" aria-live="polite">${Object.values(regles).filter((r) => r.niveau === 'alerte').length} alertes à corriger avant la mise en ligne, ${Object.values(regles).filter((r) => r.niveau === 'avertissement').length} points d’attention, ${Object.values(regles).filter((r) => r.niveau === 'info').length} conseils.</p>
${sommaireFamilles(regles)}
${FAMILLES.map((f) => `<section class="famille" id="${f.id}">
<h2>${f.nom}</h2>
${Object.entries(regles).filter(([id]) => id.startsWith(`${f.id}/`)).map(fiche).join('\n')}
<p class="retour"><a href="#familles">Revenir aux familles</a></p>
</section>`).join('\n')}
</div>`,
  };
};

import { echapper } from '../gabarit.js';
import { ancre } from '../../src/catalogue.js';
import { FAMILLES, sommaireFamilles } from '../familles.js';
import { morceaux } from '../scripts/communs/texte.js';

const LEVELS = { alerte: 'Error', avertissement: 'Warning', info: 'Note' };
const html = (t) => morceaux(t).map((m) => (m.code ? `<code>${echapper(m.texte)}</code>` : echapper(m.texte))).join('');
const code = (t) => echapper(t).replace(/&nbsp;/g, '&amp;nbsp;');

export default ({ regles, nbControles, explications }) => ({
  chemin: 'en/rules.html', langue: 'en', type: 'Article', publie: '2026-12-29', modifie: '2026-12-30', nomCourt: 'Rules',
  traductions: { fr: 'regles.html', en: 'en/rules.html' },
  titre: `${nbControles} checks for French websites, with fixes`,
  description: `Every rule controle-site-fr runs on a French website: accessibility (WCAG 2.2), French legal notice, SIRET checksum, links, SEO and French typography.`,
  h1: `All ${nbControles} checks`,
  chapo: 'Errors block a release, warnings deserve a look, notes are suggestions. Each rule can be turned off, or set to another level.',
  corps: `<div class="cadre feuille">
${sommaireFamilles(regles, 'en')}
${FAMILLES.map((f) => `<section class="famille" id="${f.id}">
<h2>${f.en}</h2>
${Object.entries(regles).filter(([id]) => id.startsWith(`${f.id}/`)).map(([id, r]) => {
    const exemple = explications[id][2];
    return `<article class="regle ${r.niveau}" id="${ancre(id)}">
<div><h3>${html(r.en.replace(/\.$/, ''))}</h3>
${exemple ? `<div class="exemple" lang="fr" data-controle="ignorer">${exemple[0] ? `<div><span lang="en">Before</span><pre class="avant"><code>${code(exemple[0])}</code></pre></div>` : ''}<div><span lang="en">After</span><pre><code>${code(exemple[1])}</code></pre></div></div>` : ''}</div>
<div class="cote"><span class="niveau">${LEVELS[r.niveau]}</span><p class="cle">${id}</p>${r.ref ? `<p>${/^WCAG/.test(r.ref) ? `<a href="https://www.w3.org/TR/WCAG22/">${r.ref.replace(' — ', ', criterion ')}</a>` : `<span lang="fr">${r.ref}</span>`}</p>` : ''}</div>
</article>`;
  }).join('\n')}
<p class="retour"><a href="#familles">Back to the families</a></p>
</section>`).join('\n')}
</div>`,
});

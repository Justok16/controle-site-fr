import { echapper } from '../gabarit.js';
import { ancre } from '../../src/catalogue.js';
import { FAMILLES, sommaireFamilles } from '../familles.js';
import { morceaux } from '../scripts/communs/texte.js';

const LEVELS = { alerte: 'Error', avertissement: 'Warning', info: 'Note' };
const html = (t) => morceaux(t).map((m) => (m.code ? `<code>${echapper(m.texte)}</code>` : echapper(m.texte))).join('');
const code = (t) => echapper(t).replace(/&nbsp;/g, '&amp;nbsp;');

export default ({ regles, nbControles, explications }) => ({
  chemin: 'en/rules.html', langue: 'en', type: 'Article', publie: '2026-12-29', modifie: '2026-12-31', nomCourt: 'Rules', scripts: ['regles.js'],
  traductions: { fr: 'regles.html', en: 'en/rules.html' },
  titre: `${nbControles} checks for French websites, with fixes`,
  description: `Every rule controle-site-fr runs on a French website: accessibility (WCAG 2.2), French legal notice, SIRET checksum, links, SEO and French typography.`,
  h1: `All ${nbControles} checks`,
  h1Partage: 'Every check, explained',
  chapo: 'Errors block a release, warnings deserve a look, notes are suggestions. Each rule can be turned off, or set to another level.',
  corps: `<div class="cadre feuille">
<div class="recherche" id="recherche" hidden>
  <div><label for="filtre">Search the checks</label><input type="text" id="filtre" autocomplete="off" placeholder="alt, SIRET, link…"></div>
  <div class="filtres" role="group" aria-label="Show or hide">
    ${[['alerte', 'Errors'], ['avertissement', 'Warnings'], ['info', 'Notes']].map(([n, t]) => `<button type="button" class="f-${n}" data-filtre="${n}" aria-pressed="true">${t}</button>`).join('')}
  </div>
</div>
<p class="discret" id="compte" aria-live="polite">${['alerte', 'avertissement', 'info'].map((n, i) => `${Object.values(regles).filter((r) => r.niveau === n).length} ${['errors', 'warnings', 'notes'][i]}`).join(', ')}.</p>
${sommaireFamilles(regles, 'en')}
${FAMILLES.map((f) => `<section class="famille" id="${f.id}">
<h2>${f.en}</h2>
${Object.entries(regles).filter(([id]) => id.startsWith(`${f.id}/`)).map(([id, r]) => {
    const exemple = explications[id][2];
    return `<article class="regle ${r.niveau}" id="${ancre(id)}" data-niveau="${r.niveau}"><details class="pli">
<summary><span class="niveau">${LEVELS[r.niveau]}</span><h3>${html(r.en.replace(/\.$/, ''))}</h3></summary>
<div class="regle-corps"><div>
${exemple ? `<div class="exemple" lang="fr" data-controle="ignorer">${exemple[0] ? `<div><span lang="en">Before</span><pre class="avant"><code>${code(exemple[0])}</code></pre></div>` : ''}<div><span lang="en">After</span><pre><code>${code(exemple[1])}</code></pre></div></div>` : ''}</div>
<div class="cote"><p class="cle">${id}</p>${r.ref ? `<p>${/^WCAG/.test(r.ref) ? `<a href="https://www.w3.org/TR/WCAG22/">${r.ref.replace(' — ', ', criterion ')}</a>` : `<span lang="fr">${r.ref}</span>`}</p>` : ''}</div></div>
</details></article>`;
  }).join('\n')}
<p class="retour"><a href="#familles">Back to the families</a></p>
</section>`).join('\n')}
</div>`,
});

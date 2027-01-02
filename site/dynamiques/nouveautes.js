// « Nouveautés » : ce qui a changé, jour par jour. La liste est dans site/nouveautes.js.
import { SITE, enClair } from '../gabarit.js';
import { FIL, NOUVEAUTES } from '../nouveautes.js';

const enFrancais = new Intl.DisplayNames('fr', { type: 'language' });

export default () => {
  const jours = [...new Set(NOUVEAUTES.map((n) => n.date))];
  const ligne = ({ page, titre, texte, langue }) => `<li${langue ? ` lang="${langue}"` : ''}><h3><a href="${page === 'index.html' ? './' : page}"${langue ? ` hreflang="${langue}"` : ''}>${titre}</a></h3><p>${texte}</p>${langue ? `<p class="en-langue" lang="fr">Page en ${enFrancais.of(langue)}</p>` : ''}</li>`;
  return {
    chemin: 'nouveautes.html', type: 'WebPage', langue: 'fr', publie: '2027-01-02', modifie: NOUVEAUTES[0].date, nomCourt: 'Nouveautés',
    titre: 'Nouveautés de l’outil de contrôle de site en français',
    description: 'Les nouveaux outils et les nouvelles pages, jour par jour : extension WordPress, bouton de rétractation, accessibilité, mentions légales.',
    h1: 'Ce qui a changé',
    chapo: 'Les nouveaux outils et les nouvelles pages, les plus récents d’abord.',
    entete: `<p class="garantie">Pour les suivre sans revenir ici, donnez <a href="${FIL}">ce fil Atom</a> à votre lecteur de flux.</p>`,
    schemas: [{ '@type': 'CollectionPage', '@id': `${SITE}nouveautes.html#page`, url: `${SITE}nouveautes.html`, name: 'Les nouveautés de controle-site-fr', inLanguage: 'fr', dateModified: NOUVEAUTES[0].date, isPartOf: { '@id': `${SITE}#site` } }],
    corps: `<div class="cadre feuille journal">
${jours.map((jour) => `<section><h2><time datetime="${jour}">${enClair(jour)}</time></h2><ul>${NOUVEAUTES.filter((n) => n.date === jour).map(ligne).join('\n')}</ul></section>`).join('\n')}
<p class="journal-suite">Le détail technique, version par version, est dans <a href="https://github.com/Justok16/controle-site-fr/blob/main/CHANGELOG.md">le journal du code</a>.</p>
</div>`,
  };
};

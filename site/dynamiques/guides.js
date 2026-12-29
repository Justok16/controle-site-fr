import { SITE } from '../gabarit.js';
import { RAYONS, ligneGuide } from '../guides.js';

export default (infos) => {
  const nu = (t) => t.replace('{{nbControles}}', infos.nbControles).replace('{{analyses}}', infos.analyses);
  const liens = RAYONS.flatMap((r) => r.liens);
  return {
    chemin: 'guides.html', type: 'WebPage', langue: 'fr', publie: '2026-12-09', modifie: '2026-12-29', nomCourt: 'Guides',
    titre: 'Guides pour réussir la mise en ligne d’un site',
    description: 'Guides gratuits et à jour : mentions légales, bandeau cookies, texte alternatif, espace insécable, outils de test, liste avant mise en ligne.',
    h1: 'Les guides',
    chapo: 'Des réponses courtes aux questions que se posent les artisans, les indépendants et les petites entreprises avant de publier leur site. Chaque guide cite les textes officiels.',
    schemas: [{ '@type': 'CollectionPage', '@id': `${SITE}guides.html#page`, url: `${SITE}guides.html`, name: 'Les guides de controle-site-fr', inLanguage: 'fr', isPartOf: { '@id': `${SITE}#site` }, mainEntity: { '@type': 'ItemList', itemListElement: liens.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: nu(g.nom), url: SITE + g.page })) } }],
    corps: `<div class="cadre feuille rayons">
${RAYONS.map((r) => `<section class="rayon"><h2>${r.nom}</h2><ul class="guides">${r.liens.map((g) => ligneGuide(g)).join('\n')}</ul></section>`).join('\n')}
</div>`,
  };
};

import { avecSommaire, sommaire, enClair, nombre, pourCent as p } from '../gabarit.js';
import { jeuDeDonnees } from './etude.js';

const bar = (n, what, detail = '') => `<li><span class="quoi">${what}${detail ? `<small>${detail}</small>` : ''}</span><span class="part">${n}%</span><span class="piste" aria-hidden="true"><i data-l="${n}"></i></span></li>`;

export default ({ etude: e }) => {
  const { mentions: m, telephone: t, images: i, analyses: n, sitesParRegle: s } = e;
  const f = (x) => nombre(x, 'en');
  const { html, titres } = avecSommaire(`<div class="reponse"><p>Of ${f(n)} randomly drawn French trade websites, <strong>${p(n - e.alertes.sansAlerte, n)}% have at least one blocking error</strong> on their home page. ${p(m.sansTrace, n)}% show no legal notice there, although French law requires one. Of the legal notices that cite the law, ${p(m.citentArticle6, m.citentLaLoi)}% cite an article replaced in May 2024.</p></div>
<h2>Legal notices cite a law that has moved</h2>
<p>French law requires every professional website to identify its publisher and its host. Since 23 May 2024 this duty sits in <a href="https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614" hreflang="fr">article 1-1 of the LCEN</a>. We read ${m.pagesLues} legal notices: ${m.citentLaLoi} cite the LCEN, ${m.citentArticle6} still point to the former article 6, and none cites article 1-1.</p>
<p>${p(m.incompletes, m.pagesLues)}% of the notices miss at least one required item:</p>
<ul class="barres">
${bar(p(m.sansDirecteur, m.pagesLues), 'Publication director')}
${bar(p(m.sansNumero, m.pagesLues), 'Company registration number')}
${bar(p(m.sansHebergeur, m.pagesLues), 'Hosting provider')}
${bar(p(m.sansTelephone, m.pagesLues), 'Phone number')}
</ul>
<h2>Accessibility and phone numbers</h2>
<ul class="barres">
${bar(p(s['liens/sans-nom'], n), 'At least one link with no accessible name')}
${bar(p(t.nonCliquable, t.avecNumero), 'Phone number shown, never clickable', `Among the ${t.avecNumero} sites that show a number.`)}
${bar(p(i.sitesConcernes, n), 'At least one image with no alt attribute', `${f(i.sansAlt)} images out of ${f(i.total)}.`)}
${bar(p(s['formulaires/champ-sans-nom'], n), 'At least one form field with no label')}
${bar(p(s['accessibilite/zoom-bloque'], n), 'Zoom blocked on phones')}
</ul>
<h2>Expired domains now show online casinos</h2>
<p>${e.ecartes.casino} addresses in the official list display gambling content today. Seven are most likely expired domain names bought by someone else. The eighth is a real company site with hidden casino links. All were excluded from the figures.</p>
<h2>Method and limits</h2>
<p>The sample comes from the public <a href="https://data.ademe.fr/datasets/liste-des-entreprises-rge-2" hreflang="fr">list of RGE-certified companies</a> published by ADEME: mostly building trades, plus some architects and engineering offices. From ${f(e.domaines)} company-owned domains we drew ${f(e.tires)} at random and read ${f(e.lus)} home pages on ${enClair(e.date, 'en')}, respecting robots.txt. ${e.ecartes.attenteOuVide + e.ecartes.etrangers + e.ecartes.casino} were set aside (placeholder, foreign-language or casino pages).</p>
<p>The margin of error is about 3 points on the full sample at 95% confidence, and 5 points on the ${m.citentLaLoi} notices that cite the law. Only the home page and the legal notice were checked, with our own open-source tool, which can be wrong.</p>
<p><strong>Correction, ${enClair(e.corrigee, 'en')}.</strong> The first version reported 131 notices without a registration number and 39% incomplete notices. Our rule missed numbers written without the word “SIRET” or given only inside the VAT number. Same pages, fixed rule: ${m.sansNumero} notices and ${p(m.incompletes, m.pagesLues)}%.</p>
<h2>Reuse the data</h2>
<p><a href="../etude-sites-artisans.csv" download>Download the anonymous totals (CSV, in French)</a>. Reuse is free under the <a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/" hreflang="fr">French Open Licence</a>, crediting “controle-site-fr, December 2026 study” with a link. The <a href="../etude-sites-artisans.html" hreflang="fr">full study in French</a> has every figure.</p>`);
  return {
    chemin: 'en/study.html', langue: 'en', type: 'Article', publie: '2026-12-29', modifie: e.corrigee, nomCourt: '2026 study',
    traductions: { fr: 'etude-sites-artisans.html', en: 'en/study.html' },
    titre: `What is broken on ${f(n)} French trade websites (2026)`,
    description: `Measured on ${f(n)} randomly drawn sites: ${p(n - e.alertes.sansAlerte, n)}% have a blocking error, ${p(m.sansTrace, n)}% show no legal notice, ${p(m.citentArticle6, m.citentLaLoi)}% cite a repealed legal reference. Method and data.`.replace('a repealed legal reference', 'an outdated law article'),
    h1: `What is broken on ${f(n)} French trade websites`,
    chapo: 'In December 2026 we checked the home pages and legal notices of French building companies, drawn at random from a public list.',
    schemas: [jeuDeDonnees(e, 'en', 'en/study.html')],
    corps: `<div class="cadre feuille article">
${sommaire(titres, 'en')}
<article class="article-corps">
<p class="dates">Data collected on ${enClair(e.date, 'en')} by <a href="https://dig16.fr/" hreflang="fr">DIG16</a>.</p>
${html}
</article>
</div>`,
  };
};

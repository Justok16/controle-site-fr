// La page en anglais du bouton de rétractation : toute l'Union, ses 24 langues et ses lois nationales.
import fs from 'node:fs';
import { SITE, EDITEUR, avecSommaire, sommaire, echapper, enClair, nombre, pourCent } from '../gabarit.js';
import { LIBELLES, NATIONAUX } from '../scripts/communs/retractation-libelles.js';

const lire = (f) => JSON.parse(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const PHRASES = lire('retractation-phrases.json');
const PAYS = lire('retractation-pays.json');
const EUROPE = lire('retractation-europe.json');
const FRANCE = lire('retractation.json');
const CHEMIN = 'en/eu-withdrawal-button-checker.html';
const JOUR = '2027-01-01';
const DIRECTIVE = 'https://eur-lex.europa.eu/eli/dir/2023/2673/oj/eng';
const DROITS = 'https://eur-lex.europa.eu/eli/dir/2011/83/2022-05-28/eng';
const ROME = 'https://eur-lex.europa.eu/eli/reg/2008/593/oj/eng';
const NOTIFIEES = 'https://eur-lex.europa.eu/legal-content/EN/NIM/?uri=CELEX:32023L2673';
const VISER = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:62008CJ0585';
const LUXEMBOURG = 'https://www.chd.lu/fr/dossier/8758';

const enAttribut = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '&#10;');
const enPage = (t) => echapper(t).replace(/\[[^\]]+\]/g, '<span class="manque">$&</span>');
const copier = (texte, nom) => `<p class="copies"><button type="button" class="lien" data-copier="${enAttribut(texte)}">${nom}</button></p>`;

/** Les 24 langues, avec les mots de la loi nationale quand elle a changé ceux de la directive, et l'Irlande à la suite de l'anglais. */
const MOTS = LIBELLES.flatMap((l) => [NATIONAUX.find((n) => n[0] === l[0]) || l, ...NATIONAUX.filter((n) => n[0].startsWith(`${l[0]}-`))]).map(([code, nom, propre, texte, confirmer]) => ({ code, nom, propre, texte, confirmer }));
const DIRECTIVE_DIT = (code) => LIBELLES.find((l) => l[0] === code)[3];
const A_TEMPS = PAYS.liste.filter((p) => p.date === '2026-06-19').length;
const TARD = PAYS.liste.length - A_TEMPS;
/** Les mots, les dates et leurs sources, pour ceux qui écrivent une extension : site/construire.js en fait en/eu-withdrawal-button.json. */
export const DONNEES = 'eu-withdrawal-button.json';
export const donneesRetractation = () => ({
  name: 'EU withdrawal button: official wording and start dates',
  page: `${SITE}en/eu-withdrawal-button-checker`,
  updated: JOUR,
  terms: 'Free to reuse with a link to the page above. Official wording: © European Union, and the national laws listed in “source”. Not legal advice.',
  wording: MOTS.map((m) => ({ language: m.code, name: m.nom, link: m.texte, confirm: m.confirmer, termsOfSale: PHRASES[m.code], from: NATIONAUX.some((n) => n[0] === m.code) ? 'national law' : 'Directive (EU) 2023/2673' })),
  countries: PAYS.liste.map((p) => ({ country: p.pays, requiredFrom: p.date, law: enTexte(p.article), ...(p.note ? { note: enTexte(p.note) } : {}), source: p.source })),
});
const enTexte = (t) => t.replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ');
const DEPART = MOTS.find((m) => m.code === 'de');

const FORMULAIRE = `<h1>Withdraw from your contract</h1>
<p>You have 14 days after you receive your order (for a service: after you buy it) to change your mind, without giving a reason.</p>
<form method="post" action="/withdrawal">
  <label for="name">Full name</label>
  <input id="name" name="name" autocomplete="name" required>
  <label for="order">Order or contract number</label>
  <input id="order" name="order" required>
  <label for="email">E-mail address for the acknowledgement</label>
  <input id="email" name="email" type="email" autocomplete="email" required>
  <button type="submit">Confirm withdrawal</button>
</form>`;
const ACCUSE = `Subject: We have received your withdrawal, order [number]

Hello [name],

We received your withdrawal on [date] at [time].

What you sent us: [name], order [number], [e-mail address].

[For goods only] Please send the goods back to [return address] within 14 days. We refund you within 14 days of your withdrawal, and may wait until the goods are back or you prove that you have sent them.

[Shop name]`;

const OUTILS = [
  ['Shopify', 'Turn on self-serve returns and cancellations, with a return window of at least 14 days, and link to them clearly. Shopify says these rules “help meet” the requirement: check the rest against the steps on this page.', 'https://help.shopify.com/en/manual/compliance/legal/eu-right-of-withdrawal'],
  ['WooCommerce', 'Since version 11.1 (September 2026), “Order withdrawal” gives you the page, the form, the last button and the acknowledgement. It is switched off by default: turn it on in <b>WooCommerce &gt; Settings &gt; Advanced &gt; Features</b>. Then add the link yourself, in the footer for example, and compare the translated labels with the official words on this page: they are not always the same.', 'https://developer.woocommerce.com/2026/08/27/order-withdrawal-woocommerce-11-1/'],
  ['Wix', 'Add a page with a form, then a button that opens it. Change the suggested text, “Cancel a Contract”, to the official words.', 'https://support.wix.com/en/article/displaying-an-order-cancelation-button-on-your-site'],
  ['Squarespace', 'Add a form block to the footer, in lightbox mode: it becomes a button. You still have to send the acknowledgement yourself.', 'https://support.squarespace.com/hc/en-us/articles/46757991027213-Add-an-EU-right-of-withdrawal-Button'],
];

const FAQ = [
  ['What is the EU withdrawal button?', 'It is a link or button that lets a consumer cancel an online purchase from the same website or app, within the 14-day withdrawal period. It was created by Directive (EU) 2023/2673, which added article 11a to the Consumer Rights Directive. The law calls it a “withdrawal function”.'],
  ['Since when is the withdrawal button required?', 'The directive set 19 June 2026 for the whole European Union. Each country had to change its own law by 19 December 2025, and several were late: Austria requires it from 1 October 2026, and Spain from 25 January 2027. Check the table for the countries you sell to.'],
  ['Is a link enough, or must it be a real button?', 'A link is enough if it is easy to see and clearly worded. Recital 37 of the directive mentions hyperlinks itself. What matters is what comes next: the form, the confirmation button and the acknowledgement.'],
  ['Does it apply to shops outside the European Union?', 'Yes, if the shop directs its sales to consumers in an EU country. A website that can merely be opened from there is not enough; prices in the local currency, or advertising aimed at that country, count. Under the Rome I regulation, those consumers keep the protection of their own country’s law, even if the terms of sale choose another law.'],
  ['Can I ask customers to log in first?', 'You should not, if they can buy without an account: withdrawing should be as easy as buying. A customer who is already logged in does not have to identify again.'],
  ['Can I ask why the customer is withdrawing?', 'You may ask, but you cannot require an answer. Only the name, what identifies the contract and the address for the acknowledgement are needed.'],
  ['Can the customer return only part of an order?', 'The directive lets you offer it, but does not require it: recital 37 says that the shop “can” let the customer withdraw from a part of the contract. Your national law may say more.'],
  ['Does the button replace the model withdrawal form?', 'No. You still have to give customers the model withdrawal form and the information about their right before they buy. The button comes on top.'],
  ['Is the wording the same in every country?', `Almost. Most countries copied the words of the directive. Ireland chose “cancel contract here” and “confirm cancellation”. Croatia chose “raskid ugovora” and “potvrditi raskid ugovora”. Czechia chose “Odstoupit od smlouvy” and “Potvrdit odstoupení od smlouvy”. Hungary gives the exact words, with no alternative. Finland, the Netherlands and Sweden do not impose any words, as long as they are clear.`],
  ['Can the checker be wrong?', 'Yes. It reads the code of ten pages at most, without a customer account. It does not see a button added later by a script, or a link kept in the customer area, and it cannot tell whether your products are exempt. It shows you where to look, and you decide.'],
];

/** Les petits chiffres d'un article, « 11¹ », n'ont pas tous le même dessin : la page les écrit en vrais exposants, le fichier JSON les garde. */
const exposants = (t) => t.replace(/[⁰¹²³⁴-⁹]+/g, (e) => `<sup>${[...e].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')}</sup>`);
const phraseDate = (d) => enClair(d, 'en').replace(/\u00a0/g, ' ').replace(' ', '\u00a0');

export default () => {
  const mesures = [...Object.entries(EUROPE.pays).map(([nom, m]) => ({ nom, ...m })), { nom: 'France', ...FRANCE }].sort((a, b) => b.clair / b.boutiques - a.clair / a.boutiques);
  const total = mesures.reduce((n, m) => n + m.boutiques, 0);
  const part = (nom) => { const m = mesures.find((x) => x.nom === nom); return pourCent(m.clair, m.boutiques); };
  const somme = (champ) => mesures.reduce((n, m) => n + m.ecartees[champ], 0);
  const contenu = `<div class="reponse"><p>Since <strong>19 June 2026</strong>, EU law requires online shops that sell to consumers to let them cancel online: a clear link such as “withdraw from contract here”, a short form, a “confirm withdrawal” button, then a dated acknowledgement. In ${TARD} of the ${PAYS.liste.length} national laws we read, the date is later, up to ${phraseDate(PAYS.liste.at(-1).date)} in ${PAYS.liste.at(-1).pays}. Shops outside the EU are covered too when they target EU consumers.</p></div>
<h2 id="copier">The official words, in your customer’s language</h2>
<p>The link should be in the language of your shop. Choose one: the words below come from the Official Journal of the European Union, not from a translation tool.</p>
<div class="choix-langue"><label for="langue">Language of your shop</label>
<select id="langue">${MOTS.map((m) => `<option value="${m.code}"${m === DEPART ? ' selected' : ''}>${m.nom}${m.propre && m.propre !== m.nom ? ` – ${m.propre}` : ''}</option>`).join('')}</select></div>
<div class="etapes-client mots-officiels" id="demonstration">
<section class="ecran"><h3>1. A link, for example at the bottom of every page</h3>
<div class="vue bas-de-page"><p>Durand Ceramics</p><ul><li>Delivery</li><li>Terms of sale</li><li class="entoure"><a href="#renoncer" id="d-lien" lang="de">${DEPART.texte}</a><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M22 34C14 14 60 5 108 6c52 1 86 10 84 26-2 17-46 24-94 23C52 54 12 48 12 32 12 18 44 9 78 8"/></svg></li><li>Contact</li></ul></div>
<p class="copies"><button type="button" class="lien" id="c-lien" data-copier="${enAttribut(DEPART.texte)}">Copy the link text</button></p></section>
<section class="ecran" id="renoncer" tabindex="-1"><h3>2. A short form, and a clear last button</h3>
<div class="vue"><label for="d-nom">Full name</label><input type="text" id="d-nom" value="Camille Durand" autocomplete="off" maxlength="60">
<label for="d-commande">Order number</label><input type="text" id="d-commande" value="1042" autocomplete="off" maxlength="30">
<label for="d-courriel">E-mail for the acknowledgement</label><input type="text" id="d-courriel" value="camille@example.com" autocomplete="off" inputmode="email" maxlength="80">
<button type="button" class="bouton plein" id="d-confirmer" lang="de">${DEPART.confirmer}</button>
<p class="recu-le" id="d-recu" role="status"></p></div>
<p class="copies"><button type="button" class="lien" id="c-confirmer" data-copier="${enAttribut(DEPART.confirmer)}">Copy the button text</button></p></section>
<section class="ecran"><h3>3. A sentence in your terms of sale</h3>
<div class="vue"><p id="d-phrase" lang="de">${enPage(PHRASES.de)}</p></div>
<p class="copies"><button type="button" class="lien" id="c-phrase" data-copier="${enAttribut(PHRASES.de)}">Copy the sentence</button></p></section>
</div>
<p>The sentence comes from the EU’s model withdrawal instructions. Add it to your clause on withdrawal, and put the address of your withdrawal page between the brackets.</p>
<h3>The form</h3>
<pre class="a-copier"><code>${enPage(FORMULAIRE)}</code></pre>
${copier(FORMULAIRE, 'Copy the form')}
<p>This code only shows the form. You also need something that sends it to you and answers the customer. On a hosted platform, rebuild it with the form tool: three fields, and the official words on the button.</p>
<h3>The acknowledgement e-mail</h3>
<div class="apercu">${ACCUSE.split('\n\n').map((p) => `<p>${enPage(p)}</p>`).join('')}</div>
${copier(ACCUSE, 'Copy the e-mail')}
<h2 id="words">The wording in all 24 EU languages</h2>
<table class="fiches langues">
<caption>The link comes first, then the last button.</caption>
<thead><tr><th scope="col">Language</th><th scope="col">The link</th><th scope="col">The last button</th></tr></thead>
<tbody>
${MOTS.map((m) => `<tr data-langue="${m.code}"><th scope="row">${m.nom}</th><td data-nom="The link" lang="${m.code}">${m.texte}</td><td data-nom="The last button" lang="${m.code}">${m.confirmer}</td></tr>`).join('\n')}
</tbody></table>
<p>These are the words of article&nbsp;11a in each language version of <a href="${DIRECTIVE}">Directive (EU) 2023/2673</a>, capitals included. The directive allows other words if they are just as clear, but not every country does: Hungary imposes both labels, and Ireland imposes “confirm cancellation” on the last button. <strong>Three countries chose their own words</strong>, and the table gives theirs: Ireland, Croatia (the directive says <span lang="hr">“${DIRECTIVE_DIT('hr')}”</span>) and Czechia (<span lang="cs">“${DIRECTIVE_DIT('cs')}”</span>).</p>
<p>Writing a plugin or a theme? <a href="${DONNEES}">All the words, dates and sources are in one JSON file</a>, free to reuse with a link to this page.</p>
<details class="methode phrases"><summary>The sentence for your terms of sale, in 24 languages</summary>
<dl>${MOTS.filter((m) => PHRASES[m.code]).map((m) => `<dt>${m.nom}</dt><dd data-langue="${m.code}" lang="${m.code}">${echapper(PHRASES[m.code])}</dd>`).join('')}</dl></details>
<h2>What the law asks for, step by step</h2>
<ol>
<li><strong>Information before the purchase.</strong> You tell customers, before they buy, that this function exists and where to find it.</li>
<li><strong>A visible link.</strong> It is easy to read, prominent and easy to reach, and it stays there for the whole withdrawal period.</li>
<li><strong>Three pieces of information.</strong> The customer gives or confirms a name, what identifies the contract, and where to send the acknowledgement.</li>
<li><strong>A confirmation.</strong> A second button says “confirm withdrawal”, or the words your national law requires.</li>
<li><strong>An acknowledgement.</strong> You send it without undue delay, by e-mail for example, with the content of the request, its date and its time.</li>
</ol>
<p>The first step is in article 6(1)(h) of the Consumer Rights Directive, the others in article 11a, both as changed by <a href="${DIRECTIVE}">Directive (EU) 2023/2673</a>. Its recitals 36 and 37 add that withdrawing should not be harder than buying, and that customers should not have to download an app to do it if they did not buy through one.</p>
<h2 id="dates">When it starts, country by country</h2>
<p>A directive does not apply by itself: each country writes it into its own law. We read ${PAYS.liste.length} of these laws one by one: ${A_TEMPS} apply from 19&nbsp;June 2026, ${TARD} from a later date.</p>
<table class="fiches dates-pays">
<thead><tr><th scope="col">Country</th><th scope="col">Required from</th><th scope="col">National law</th></tr></thead>
<tbody>
${PAYS.liste.map((p) => `<tr><th scope="row">${p.pays}</th><td data-nom="Required from"><strong>${phraseDate(p.date)}</strong></td><td data-nom="National law"><a href="${p.source}">${exposants(p.article)}</a>${p.note ? `<small>${p.note}</small>` : ''}</td></tr>`).join('\n')}
</tbody></table>
<p class="discret">National texts read on ${enClair(PAYS.lu, 'en')}. Luxembourg was still examining <a href="${LUXEMBOURG}">its bill</a> on 21&nbsp;December 2026. We found no adopted law in Poland or Portugal either, and <a href="${NOTIFIEES}">none of the three has declared one to the European Commission</a>. A shop there that sells to other EU countries still has to follow their laws. The directive is also marked as relevant for Norway, Iceland and Liechtenstein: we have not read their laws.</p>
<h2 id="who">Who needs the button</h2>
<table class="fiches">
<thead><tr><th scope="col">Your site</th><th scope="col">Withdrawal button</th></tr></thead>
<tbody>
<tr><th scope="row">Online shop in the EU that sells to consumers</th><td data-nom="Withdrawal button"><strong>Yes</strong></td></tr>
<tr><th scope="row">Course, subscription or service bought online</th><td data-nom="Withdrawal button"><strong>Yes</strong>, unless an exception applies</td></tr>
<tr><th scope="row">Shop outside the EU that targets EU consumers</th><td data-nom="Withdrawal button"><strong>Yes</strong></td></tr>
<tr><th scope="row">Shop that only sells to businesses</th><td data-nom="Withdrawal button">No, if it is clear that consumers cannot order</td></tr>
<tr><th scope="row">Website without online sales</th><td data-nom="Withdrawal button">No</td></tr>
</tbody></table>
<h3>Sales without a right of withdrawal</h3>
<p>If this is all you sell, there is nothing to withdraw from, so no button to add:</p>
<ul>
<li>goods made to the customer’s specifications or clearly personalised;</li>
<li>goods that spoil or expire quickly, such as flowers or fresh food;</li>
<li>hotel rooms, meals, car rental or leisure booked for a specific date;</li>
<li>urgent repairs at home that the customer asked for.</li>
</ul>
<p>Other sales do open the right, but the customer can lose it later. <strong>There, the button is still needed:</strong></p>
<ul>
<li>sealed goods that cannot be returned for health or hygiene reasons, until the customer opens them;</li>
<li>digital content, once the download or streaming has started, if the customer agreed to start at once, accepted losing the right, and received your confirmation of both;</li>
<li>a service, once it is complete, if the customer agreed to this beforehand.</li>
</ul>
<p>The full list is in <a href="${DROITS}">articles 3(3) and 16 of the Consumer Rights Directive</a>. Passenger transport, package holidays, healthcare and gambling are left out too.</p>
<h3>Selling from outside the EU</h3>
<p>A shop in London, Zurich or New York is covered as soon as it directs its sales to consumers in an EU country. The EU’s Court of Justice <a href="${VISER}">lists the signs</a>: a foreign language or currency in which customers can order, an international phone code, paid ads aimed at that country, a domain name such as .de or .eu, or customers from abroad quoted on the site. A website that can merely be opened from that country is not enough.</p>
<p>Under <a href="${ROME}">article 6 of the Rome I regulation</a>, the law of the customer’s country applies. Choosing another law in your terms of sale cannot take that protection away.</p>
<h2>Shopify, WooCommerce, Wix and Squarespace</h2>
<table class="fiches">
<thead><tr><th scope="col">Your platform</th><th scope="col">What to do</th></tr></thead>
<tbody>
${OUTILS.map(([nom, comment, source]) => `<tr data-outil="${nom}"><th scope="row"><a href="${source}">${nom}</a></th><td data-nom="What to do">${comment}</td></tr>`).join('\n')}
</tbody></table>
<p class="discret">Official help pages read on ${enClair(JOUR, 'en')}.</p>
<h2 id="study">We checked ${nombre(total, 'en')} shops in five countries</h2>
<p>On ${enClair(JOUR, 'en')} we opened the home page of ${nombre(total, 'en')} online shops picked at random. In Germany, ${part('Germany')}% showed a clear withdrawal link. In Spain, where the law only starts on 25&nbsp;January 2027, ${part('Spain')}% did.</p>
<ul class="barres">
${mesures.map((m) => { const p = pourCent(m.clair, m.boutiques); return `<li><span class="quoi">${m.nom}<small>${m.clair} of ${m.boutiques} shops show a clear link on their home page</small></span><span class="part">${p}%</span><span class="piste" aria-hidden="true"><i data-l="${p}"></i></span></li>`; }).join('\n')}
</ul>
<details class="methode"><summary>How we counted, and the limits</summary>
<p>For each country, 3,000 addresses were drawn at random from the national domain names (.de, .fr, .it, .nl, .es) in the <a href="https://tranco-list.eu/">Tranco</a> ranking of the most visited sites. We kept the sites that had a shopping cart and whose home page our tool could read. A link counts as clear when its words say what it does, such as “withdraw from contract here”. “Right of withdrawal” alone does not.</p>
<table class="fiches chiffrees-pays"><thead><tr><th scope="col">Country</th><th scope="col" class="n">Shops</th><th scope="col" class="n">Clear</th><th scope="col" class="n">Vague</th><th scope="col" class="n">Elsewhere</th><th scope="col" class="n">None</th></tr></thead>
<tbody>${mesures.map((m) => `<tr><th scope="row">${m.nom}</th><td class="n" data-nom="Shops">${m.boutiques}</td><td class="n" data-nom="Clear link">${m.clair}</td><td class="n" data-nom="Vague link">${m.vague}</td><td class="n" data-nom="Only in the terms or help">${m.ailleurs}</td><td class="n" data-nom="No link found">${m.rien}</td></tr>`).join('')}</tbody></table>
<p>Shops with no clear link in their code were opened again in a real browser, scripts included, from the United States: we may have missed a button shown only to European visitors. We left out ${somme('professionnels')} shops that only sell to businesses, and ${somme('illisibles')} that could not be opened in the browser.</p>
<p>These figures do not say how many shops break the law. Some only sell exempt products, others keep the button in the customer area. No shop is named.</p></details>
<h2>What you risk</h2>
<p>Customers who were not told about their right of withdrawal have <strong>12 more months</strong> to use it. This information now includes where the withdrawal function is. If you give it in the meantime, they have 14 days from that moment (<a href="${DROITS}">article 10</a>).</p>
<p>Each country sets its own fines. For infringements handled jointly by several countries, the maximum must be at least 4% of the trader’s yearly turnover in the countries concerned, or €2&nbsp;million if the turnover is not known (<a href="${DROITS}">article 24</a>).</p>
<h2>After a withdrawal</h2>
<p>After a withdrawal, you refund the customer within 14 days, standard delivery included. For goods, you can wait until they are back, or until the customer proves that they were sent (<a href="${DROITS}">article 13</a>).</p>`;
  const { html, titres } = avecSommaire(contenu);
  return {
    chemin: CHEMIN, langue: 'en', type: 'WebApplication', publie: JOUR, modifie: JOUR, nomCourt: 'Withdrawal button', scripts: ['withdrawal-button.js'], moteur: 'controle.js',
    traductions: { fr: 'bouton-retractation-obligatoire.html', en: CHEMIN, defaut: CHEMIN },
    titre: 'EU withdrawal button checker: test your online shop',
    description: 'Free check: does your shop have the withdrawal button EU law requires? Official wording in 24 languages, start date in each country, texts to copy.',
    h1: 'Does your online shop have its EU withdrawal button?',
    chapo: 'Consumers in the EU must be able to cancel an online purchase with a clear link. Enter your address: the tool looks for the link, the form and the sentence in your terms.',
    entete: `<form class="adresse" id="formulaire">
      <label for="url">Address of your shop</label>
      <div class="rang">
        <input type="text" id="url" name="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" placeholder="www.my-shop.com">
        <button type="submit" id="lancer">Find the button</button>
      </div>
      <p class="garantie">Free. Reads shops in all 24 EU languages. No account, no cookies.</p>
    </form>`,
    schemas: [
      { '@type': 'WebApplication', '@id': `${SITE}${CHEMIN.replace('.html', '')}#tool`, name: 'EU withdrawal button checker', url: `${SITE}${CHEMIN}`, description: `Looks for the withdrawal function required by article 11a of Directive 2011/83/EU on an online shop: link, form, confirmation button and terms of sale, in the 24 official languages of the European Union. Measured on ${enClair(JOUR, 'en')}: ${mesures.map((m) => `${pourCent(m.clair, m.boutiques)}% of shops in ${m.nom}`).join(', ')} show a clear link on their home page.`, applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser', inLanguage: 'en', isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' }, publisher: EDITEUR },
      { '@type': 'FAQPage', mainEntity: FAQ.map(([q, r]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: r } })) },
    ],
    corps: `<p class="hors-vue" id="annonce" role="status"></p>
<section class="rapport" id="resultat" tabindex="-1" aria-label="Result" hidden></section>
<div class="cadre feuille article">
${sommaire([...titres, ['questions', 'Common questions']], 'en')}
<article class="article-corps">
<p class="dates">Updated on ${enClair(JOUR, 'en')} by <a href="https://dig16.fr/" hreflang="fr">DIG16</a>.</p>
${html}
<h2 id="questions">Common questions</h2>
<div class="questions">
${FAQ.map(([q, r]) => `<details><summary>${q}</summary><p>${r}</p></details>`).join('\n')}
</div>
<p class="discret apres-questions">This page is a guide, not legal advice. EU texts: © European Union, read in the Official Journal and on EUR-Lex. If in doubt, ask a lawyer in the country you sell to.</p>
</article>
</div>`,
  };
};

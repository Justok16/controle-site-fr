// La « fonctionnalité de rétractation » d'une boutique en ligne, obligatoire depuis le 19 juin 2026.
// Sources, lues sur Légifrance le 1er janvier 2027 : code de la consommation, articles L221-5, L221-21 et D221-5.
// Commun au serveur (serveur/site.js) et à la page bouton-retractation-obligatoire.html. Fonctions pures, testées avec Node.
import { lirePage } from '../../../src/page.js';
import { estCache } from '../../../src/nom.js';

/** Sans accent ni majuscule, apostrophes et espaces ordinaires : on compare des mots, pas une typographie. */
const simple = (t) => (t || '').replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&eacute;/gi, 'é').replace(/[’`´]|&#0?39;|&rsquo;/g, '\'').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Une page déjà lue, ou son code : chaque page n'est découpée qu'une fois. */
const lue = (code) => (typeof code === 'string' ? lirePage(code) : code);

const PLATEFORMES = [
  ['WooCommerce', /plugins\/woocommerce|\bwoocommerce-(?:js|page|cart)\b|wc-block/i],
  ['Shopify', /cdn\.shopify\.com|Shopify\.theme|\/cdn\/shop\//],
  ['PrestaShop', /var prestashop\b|\/modules\/(?:ps_|blockcart)|content="PrestaShop"/i],
  ['Magento', /Magento_(?:Checkout|Catalog|Customer)|\/static\/version\d+\/frontend/],
  ['Wix', /wixstores|wix-ecommerce/i],
  ['Squarespace', /sqs-add-to-cart|squarespace-commerce/i],
];
const PANIER = /(?:^|[/=])(?:mon-?)?(?:panier|cart|basket|checkout)(?:[/?#.]|$)/i;
const ACHETER = /^(?:ajouter au panier|ajouter au caddie|acheter|acheter maintenant|mettre au panier|add to cart|voir (?:le|mon) panier|(?:mon )?panier(?: ?\(?\d*\)?)?)$/;
const PROS = /(?:reserve|destine|vente)e?s? (?:exclusivement |uniquement |strictement )?aux (?:seuls )?professionnels|site b ?to ?b|grossiste (?:en|pour)/;

/** Le site vend-il en ligne ? Rend { outil, pros } ou null. Il faut un panier, pas seulement un logiciel de boutique installé. */
export function boutique(code) {
  const page = lue(code);
  const { html } = page;
  const outil = PLATEFORMES.find(([, signe]) => signe.test(html))?.[0] || '';
  const panier = page.tous('a[href]').some((a) => PANIER.test((a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')));
  const ajouter = /ajouter[ -]au[ -]panier|\badd[-_]to[-_]cart\b/i.test(html) || page.tous('button, a, input[type="submit"]').some((b) => ACHETER.test(simple(b.text || b.getAttribute('value'))));
  if (!(outil ? panier || ajouter : panier && ajouter)) return null;
  return { outil, pros: PROS.test(simple(page.texteSuivi())) };
}

/** « renoncer au contrat ici » ou une formule analogue dénuée d'ambiguïté (article D221-5). « Rétraction » est une faute fréquente : on la comprend. */
const CLAIR = /\brenonce[rz]? (?:a|au|aux|ici)\b|\b(?:se|me|vous|nous) retracter\b|(?<!\ba )\bretracte[rz]\b|\bexerce[rz]? (?:\w+ )?droit (?:de|a la) retrac(?:ta)?tion|\b(?:demandes?|declaration|declarer|formulaire|bouton|envoyer|faire|notifier|confirmer|soumettre)(?: (?:une|la|ma|votre|de|d'))* ?retrac(?:ta)?tion|\bretrac(?:ta)?tion (?:en ligne|ici|de contrat|du contrat|d'un contrat|d'une commande|de commande)|\bwithdraw (?:from )?(?:(?:the|my|your|this|a) )?(?:contract|order|purchase)|\b(?:withdrawal|cancellation) (?:form|request|button|function)|\bannuler (?:mon|le|un|votre) (?:contrat|achat)\b/;
/** Un lien qui en parle, sans dire qu'il sert à renoncer. « Annuler la commande » peut ne viser que les commandes pas encore parties. */
const FLOU = /\bretrac(?:ta)?tion\b|\bwithdrawal\b|\bannuler (?:ma|la|une|votre) commande\b/;
const PAPIER = /\.(?:pdf|docx?|odt|rtf)(?:[?#]|$)/i;
/** Un module de rétractation est installé, même si son bouton n'apparaît qu'ensuite. */
const MODULE = /\bwiderruf|\bwithdrawal[-_]|[-_]withdrawal\b|\bretractation[-_](?:form|modal|btn|button|popup)/i;

/** Une page qui traite de la vente ou de la rétractation : serveur/site.js la lit avant les autres. */
export const PAGE_DE_VENTE = /r[ée]trac(?:ta)?tion|%C3%A9tractation|renoncer[-_ ]|withdraw|\bcgv\b|conditions?[-_ ]+(?:de[-_ ]+)?ventes?\b|conditions?[-_ ]+g[ée]n[ée]rales?(?![a-z]|[-_ ]+d[-_ '’]?utilisation)|termes?[-_ ]+et[-_ ]+conditions|terms[-_ ]+(?:and|of)[-_ ]+(?:conditions|sales?|service)|refund[-_ ]policy|politique[-_ ]+(?:de[-_ ]+)?(?:retour|remboursement)/i;
const memePage = (a, b) => { const n = (x) => x.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/#.*$/, '').replace(/\/+$/, ''); return n(a) === n(b); };
const chemin = (adresse) => { const url = new URL(adresse); try { return decodeURI(url.pathname); } catch { return url.pathname; } };

/** Les liens et boutons qui servent à se rétracter, le plus clair en premier : [{ texte, adresse, clair, papier, cache, ligne }]. */
export function liensRetractation(code, base) {
  const page = lue(code);
  const trouves = [];
  const sommaire = PAGE_DE_VENTE.test(chemin(base)) && !/r[ée]tract|renoncer|withdraw/i.test(chemin(base));
  for (const e of page.tous('a[href], button, input[type="submit"], input[type="button"]')) {
    const texte = (e.text || e.getAttribute('value') || e.getAttribute('aria-label') || e.getAttribute('title') || '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const dit = simple(texte);
    const href = (e.getAttribute('href') || '').trim();
    // Une question d'aide ou le titre d'un article en parlent, sans servir à se rétracter.
    if (!dit || dit.length > 70 || dit.endsWith('?') || !(CLAIR.test(dit) || FLOU.test(dit) || /retractation/i.test(href))) continue;
    const adresse = href && !/^(?:javascript:|#$)/i.test(href) && URL.canParse(href, base) ? new URL(href, base).href : '';
    if (adresse.includes('#') && sommaire && memePage(adresse, base)) continue; // le sommaire des conditions de vente mène à un paragraphe, pas à un formulaire
    trouves.push({ texte, adresse, clair: CLAIR.test(dit), papier: PAPIER.test(adresse), cache: estCache(e), ligne: page.ligne(e) });
  }
  return trouves.sort((a, b) => a.cache - b.cache || a.papier - b.papier || b.clair - a.clair);
}

/** Certains boutons cachent leur message d'attente après leur nom : on ne cite que le début. */
const abreger = (t) => (t.length > 48 ? `${t.slice(0, 48).replace(/\s+\S*$/, '')}…` : t);

/** Le formulaire de rétractation d'une page, s'il y en a un : ce qu'il demande et ce que dit son bouton. */
export function formulaireRetractation(code) {
  const page = lue(code);
  for (const f of page.tous('form')) {
    if (estCache(f)) continue;
    const champs = f.querySelectorAll('input, textarea, select').filter((c) => !/^(?:hidden|submit|button|search|checkbox|radio|password)$/i.test(c.getAttribute('type') || ''));
    if (champs.length < 2) continue;
    const bouton = f.querySelectorAll('button, input[type="submit"]').map((b) => (b.text || b.getAttribute('value') || '').replace(/\s+/g, ' ').trim()).filter(Boolean).at(-1) || '';
    const dit = simple(`${f.text} ${champs.map((c) => `${c.getAttribute('name') || ''} ${c.getAttribute('placeholder') || ''} ${c.getAttribute('type') || ''} ${c.getAttribute('aria-label') || ''}`).join(' ')}`);
    if (!/commande|contrat|order|facture|reference/.test(dit)) continue;
    return { nom: /\bnom\b|name|prenom/.test(dit), commande: true, courriel: /mail|courriel/.test(dit), bouton: abreger(bouton), confirme: /confirme[rz]?.{0,20}retractation|confirm.{0,20}withdrawal/.test(simple(bouton)) };
  }
  return null;
}

/** Aucun de ces mots dans le code : ce n'est pas une boutique, inutile d'aller plus loin. */
const INDICE = /panier|\bcart\b|basket|checkout|woocommerce|shopify|prestashop/i;

const GRAVITE = ['alerte', 'avertissement', 'info', 'bon'];
const CGV = /\bcgv\b|conditions?[-_ ]+(?:de[-_ ]+)?ventes?\b|condition\w*[-_ ]+g[ée]n[ée]rales?(?![a-z]|[-_ ]+d[-_ '’]?utilisation)|termes?[-_ ]+et[-_ ]+conditions|terms[-_ ]+(?:and|of)[-_ ]+(?:conditions|sales?|service)/i;
const CGV_EN_PARLENT = /fonctionnalite[^.]{0,60}retract|renoncer au contrat|confirmer la retractation|(?:retractation|retracter)[^.]{0,60}(?:\ben ligne\b|directement sur (?:le|notre|ce) site|sur la page|via le (?:formulaire|bouton|lien))/;
const nommer = (adresse) => (chemin(adresse) === '/' ? 'l’accueil' : `«\u00a0${chemin(adresse)}\u00a0»`);

/** Ce que les pages lues disent de la vente et de la rétractation. pages : [{ url, html }], l'accueil en premier. */
export function lireRetractation(pages) {
  const lues = pages.map((p) => ({ url: p.url, page: lirePage(p.html) }));
  const vente = lues.map((p) => boutique(p.page)).filter(Boolean);
  const liens = lues.flatMap((p) => liensRetractation(p.page, p.url).map((l) => ({ ...l, page: p.url })));
  const formulaires = lues.map((p) => ({ page: p.url, lien: liens.some((l) => l.adresse && memePage(l.adresse, p.url)) || /r[ée]tract|renoncer|withdraw/i.test(chemin(p.url)), ...formulaireRetractation(p.page) })).filter((f) => f.commande && f.lien);
  return {
    lues,
    vente: vente.length ? { outil: vente.find((v) => v.outil)?.outil || '', pros: vente.some((v) => v.pros) } : null,
    liens,
    formulaires,
  };
}

/**
 * Le bilan de la page bouton-retractation-obligatoire.html. pages : [{ url, html }], la page demandée en premier.
 * Rend { verdict, vente, trouve, points: [{ etat: 'bon' | 'info' | 'avertissement', nom, texte }] }.
 */
export function bilanRetractation(pages) {
  const { lues, vente, liens, formulaires } = lireRetractation(pages);
  const points = [];
  const point = (etat, nom, texte) => points.push({ etat, nom, texte });
  const enLigne = liens.filter((l) => !l.papier && !l.cache);
  const clair = enLigne.find((l) => l.clair);
  const cache = liens.find((l) => l.cache && l.clair && !l.papier);
  const flou = enLigne[0];
  const papier = liens.find((l) => l.papier && !l.cache);

  const surAccueil = (l) => chemin(l.page) === '/' || memePage(l.page, pages[0].url);
  if (!vente && !(clair && surAccueil(clair))) {
    point('info', 'Vente en ligne', 'L’outil n’a trouvé ni panier, ni bouton d’achat dans les pages lues. Un site qui présente un métier, avec un formulaire de contact ou de devis, n’a rien à ajouter.');
    point('info', 'À vérifier vous-même', 'Un client peut payer une réservation, un cours ou un abonnement sur votre site\u00a0? C’est aussi un contrat conclu en ligne\u00a0: lisez «\u00a0Qui est concerné\u00a0», plus bas.');
    return { verdict: 'Pas de boutique trouvée sur ce site', vente, points, trouve: null };
  }
  if (vente) point('bon', 'Vente en ligne', `Ce site a un panier${vente.outil ? `, avec ${vente.outil}` : ''}.${vente.pros ? ' Il dit vendre aux professionnels\u00a0: l’obligation ne joue que pour les ventes à des particuliers.' : ' L’obligation s’applique dès qu’un particulier peut commander, sauf si tous vos produits en sont exclus.'}`);

  if (clair) {
    const vu = enLigne.filter((l) => l.clair);
    const devant = vu.find(surAccueil);
    const nombre = new Set(vu.map((l) => l.page)).size;
    if (devant) point('bon', 'Le lien', `«\u00a0${devant.texte}\u00a0» se lit dès ${nommer(devant.page)}${nombre > 1 ? `, et sur ${nombre} des ${pages.length} pages lues` : ''}.`);
    else point('avertissement', 'Le lien', `«\u00a0${clair.texte}\u00a0» existe, mais l’outil ne l’a vu que dans ${nommer(clair.page)}. La loi demande un accès direct et facile\u00a0: mettez-le aussi en bas de toutes les pages.`);
  } else if (cache) point('info', 'Le lien', `«\u00a0${cache.texte}\u00a0» est dans le code de la page, mais caché. Un script l’affiche peut-être ensuite\u00a0: ouvrez votre site sur un téléphone, et cherchez-le.`);
  else if (flou) point('avertissement', 'Le lien', `L’outil a trouvé «\u00a0${flou.texte}\u00a0», dans ${nommer(flou.page)}. Ces mots ne disent pas que l’on peut renoncer ici. Les mots officiels sont plus clairs\u00a0: «\u00a0renoncer au contrat ici\u00a0».`);
  else if (papier) point('avertissement', 'Le lien', `«\u00a0${papier.texte}\u00a0» mène à un fichier à remplir et à renvoyer. Il reste utile, mais il ne remplace pas la rétractation en ligne, obligatoire depuis le 19 juin 2026.`);
  else point(vente.pros ? 'info' : 'avertissement', 'Le lien', `Aucun lien ni bouton de rétractation dans ${pages.length > 1 ? `les ${pages.length} pages lues` : 'la page lue'}. S’il est seulement dans le compte client, ou ajouté par un script, l’outil ne le voit pas\u00a0: vérifiez-le à l’œil.`);

  const f = formulaires[0];
  if (f) {
    const manque = [!f.nom && 'le nom et le prénom', !f.courriel && 'l’adresse où envoyer l’accusé de réception'].filter(Boolean);
    if (manque.length) point(f.confirme ? 'avertissement' : 'info', 'Le formulaire', `Il est dans ${nommer(f.page)}, mais l’outil n’y voit pas ${manque.join(', ni ')}.${f.confirme ? '' : ' S’il y a une étape de plus, vérifiez qu’elle le demande.'}`);
    else point('bon', 'Le formulaire', `Dans ${nommer(f.page)}, il demande le nom, la commande et l’adresse e-mail.`);
    if (f.confirme) point('bon', 'Le bouton d’envoi', `Il dit «\u00a0${f.bouton}\u00a0».`);
    else if (f.bouton) point('info', 'Le bouton d’envoi', `Il dit «\u00a0${f.bouton}\u00a0». Le dernier bouton, lui, doit dire «\u00a0confirmer la rétractation\u00a0», ou des mots aussi clairs\u00a0: allez au bout, comme un client.`);
  } else if (clair) point('info', 'Le formulaire', 'L’outil n’a pas pu le lire\u00a0: il s’ouvre peut-être avec un script, ou après connexion. Essayez-le comme un client, sans compte.');

  const cgv = lues.find((p) => CGV.test(chemin(p.url).replace(/[-_/]/g, ' ')) || CGV.test(p.page.un('h1')?.text || ''));
  if (!cgv) point('info', 'Les conditions de vente', 'L’outil n’a pas lu de page de conditions générales de vente. Elle doit dire où se trouve ce lien.');
  else if (CGV_EN_PARLENT.test(simple(cgv.page.texteSuivi()))) point('bon', 'Les conditions de vente', 'Elles parlent de la rétractation en ligne. Vérifiez qu’elles donnent l’adresse exacte du lien.');
  else point(clair ? 'avertissement' : 'info', 'Les conditions de vente', `${clair ? 'Elles ne disent pas' : 'Elles devront dire'} où se rétracter en ligne. La phrase officielle est à copier plus bas.`);

  points.sort((a, b) => GRAVITE.indexOf(a.etat) - GRAVITE.indexOf(b.etat));
  const aFaire = points.filter((p) => p.etat === 'avertissement').length;
  const verdict = !clair ? (cache ? 'Un bouton caché, à vérifier' : flou ? 'Un lien à rendre plus clair' : 'Pas de bouton de rétractation trouvé') : !enLigne.some((l) => l.clair && surAccueil(l)) ? 'Un lien existe, mais il est difficile à trouver' : aFaire ? `Le bouton est là, ${aFaire}\u00a0${aFaire > 1 ? 'points' : 'point'} à corriger` : 'Le bouton de rétractation est en place';
  return { verdict, vente, points, trouve: Boolean(clair || cache) };
}

/** Pour le rapport d'un site entier : ce qui manque, ou null. On se tait dès qu'un lien en parle, ou si le site ne vend qu'aux professionnels. */
export function sansRetractation(pages) {
  if (!pages.some((p) => INDICE.test(p.html))) return null;
  const { vente, liens, formulaires } = lireRetractation(pages);
  if (!vente || vente.pros || formulaires.length || liens.some((l) => !l.papier) || pages.some((p) => MODULE.test(p.html))) return null;
  return `Boutique en ligne sans moyen de se rétracter en ligne, d’après ${pages.length > 1 ? `les ${pages.length} pages lues` : 'la page lue'}. C’est obligatoire depuis le 19 juin 2026, sauf si aucun de vos produits n’ouvre ce droit.`;
}

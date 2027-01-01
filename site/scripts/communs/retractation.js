// La « fonctionnalité de rétractation » d'une boutique en ligne, obligatoire depuis le 19 juin 2026.
// Sources, lues sur Légifrance le 1er janvier 2027 : code de la consommation, articles L221-5, L221-21 et D221-5.
// Commun au serveur (serveur/site.js) et à la page bouton-retractation-obligatoire.html. Fonctions pures, testées avec Node.
// Les mots et les phrases sont rangés dans FRANCAIS, plus bas ; ceux des autres langues de l'Union, dans retractation-ue.js.
import { lirePage } from '../../../src/page.js';
import { estCache } from '../../../src/nom.js';

/** Sans accent ni majuscule, apostrophes et espaces ordinaires : on compare des mots, pas une typographie. */
export const simple = (t) => (t || '').replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&eacute;/gi, 'é').replace(/[’`´]|&#0?39;|&rsquo;/g, '\'').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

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
const AJOUTER = /ajouter[ -]au[ -]panier|\badd[-_]to[-_]cart\b/i;
const PANIER = /(?:^|[/=])(?:mon-?)?(?:panier|cart|basket|checkout)(?:[/?#.]|$)/i;
const ACHETER = /^(?:ajouter au panier|ajouter au caddie|acheter|acheter maintenant|mettre au panier|add to cart|voir (?:le|mon) panier|(?:mon )?panier(?: ?\(?\d*\)?)?)$/;
const PROS = /(?:reserve|destine|vente)e?s? (?:exclusivement |uniquement |strictement )?aux (?:seuls )?professionnels|site b ?to ?b|grossiste (?:en|pour)/;

/** Le site vend-il en ligne ? Rend { outil, pros } ou null. Il faut un panier, pas seulement un logiciel de boutique installé. */
export function boutique(code, mots = FRANCAIS) {
  const page = lue(code);
  const { html } = page;
  const outil = mots.plateformes.find(([, signe]) => signe.test(html))?.[0] || '';
  const panier = page.tous('a[href]').some((a) => mots.panier.test((a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')));
  const ajouter = mots.ajouter.test(html) || page.tous('button, a, input[type="submit"]').some((b) => mots.acheter.test(simple(b.text || b.getAttribute('value'))));
  if (!(outil ? panier || ajouter : panier && ajouter)) return null;
  return { outil, pros: mots.pros.test(simple(page.texteSuivi())) };
}

/** « renoncer au contrat ici » ou une formule analogue dénuée d'ambiguïté (article D221-5). « Rétraction » est une faute fréquente : on la comprend. */
const CLAIR = /\brenonce[rz]? (?:ici\b|(?:a|au|aux)(?: \w+){0,2} (?:contrats?|achats?|commandes?|ventes?|abonnements?|reservations?|inscriptions?|services?)\b|(?:au|aux) (?:contrats?|achats?|services?)\b)|\b(?:se|me|vous|nous) retracter\b|(?:^|[^\w\s]|(?:^|[^a]|\wa)\s)retracte[rz]\b|\bexerce[rz]? (?:\w+ )?droit (?:de|a la) retrac(?:ta)?tion|\b(?:demandes?|declaration|declarer|formulaire|bouton|envoyer|faire|notifier|confirmer|soumettre)(?: (?:une|la|ma|votre|de|d'))* ?retrac(?:ta)?tion|\bretrac(?:ta)?tion (?:en ligne|ici|de contrat|du contrat|d'un contrat|d'une commande|de commande)|\bwithdraw (?:from )?(?:(?:the|my|your|this|a) )?(?:contract|order|purchase)|\b(?:withdrawal|cancellation) (?:form|request|button|function)|\bannuler (?:mon|le|un|votre) (?:contrat|achat)\b/;
/** Un lien qui en parle, sans dire qu'il sert à renoncer. « Annuler la commande » peut ne viser que les commandes pas encore parties. */
const FLOU = /\bretrac(?:ta)?tion\b|\bwithdrawal\b|\bannuler (?:ma|la|une|votre) commande\b/;
const PAPIER = /\.(?:pdf|docx?|odt|rtf)(?:[?#]|$)/i;
/** « Download Widerrufsformular » : le mot le dit, même quand l'adresse ne finit pas par « .pdf ». */
const A_TELECHARGER = /\b(?:telecharge\w*|download\w*|herunterladen|descarga\w*|scarica\w*|pobierz|pdf)\b/;
/** Un module de rétractation est installé, même si son bouton n'apparaît qu'ensuite. */
const MODULE = /\bwiderruf|\bwithdrawal[-_]|[-_]withdrawal\b|\bretractation[-_](?:form|modal|btn|button|popup)/i;

/** Une page qui traite de la vente ou de la rétractation : serveur/site.js la lit avant les autres. */
export const PAGE_DE_VENTE = /r[ée]trac(?:ta)?tion|%C3%A9tractation|renoncer[-_ ]|withdraw|\bcgv\b|conditions?[-_ ]+(?:de[-_ ]+)?ventes?\b|conditions?[-_ ]+g[ée]n[ée]rales?(?![a-z]|[-_ ]+d[-_ '’]?utilisation)|termes?[-_ ]+et[-_ ]+conditions|terms[-_ ]+(?:and|of)[-_ ]+(?:conditions|sales?|service)|refund[-_ ]policy|politique[-_ ]+(?:de[-_ ]+)?(?:retour|remboursement)/i;
const memePage = (a, b) => { const n = (x) => x.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/#.*$/, '').replace(/\/+$/, ''); return n(a) === n(b); };
const chemin = (adresse) => { const url = new URL(adresse); try { return decodeURI(url.pathname); } catch { return url.pathname; } };

/** Les liens et boutons qui servent à se rétracter, le plus clair en premier : [{ texte, adresse, clair, papier, cache, ligne }]. */
export function liensRetractation(code, base, mots = FRANCAIS) {
  const page = lue(code);
  const trouves = [];
  const sommaire = mots.pageDeVente.test(chemin(base)) && !mots.chemin.test(chemin(base));
  for (const e of page.tous('a[href], button, input[type="submit"], input[type="button"]')) {
    const texte = (e.text || e.getAttribute('value') || e.getAttribute('aria-label') || e.getAttribute('title') || '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const dit = simple(texte);
    const href = (e.getAttribute('href') || '').trim();
    // Une question d'aide ou le titre d'un article en parlent, sans servir à se rétracter.
    if (!dit || dit.length > 70 || dit.endsWith('?') || mots.autreChose?.test(dit)) continue;
    const clair = mots.clair.test(dit) && !mots.modele?.test(dit);
    if (!clair && !mots.flou.test(dit) && !mots.adresse.test(href)) continue;
    const adresse = href && !/^(?:javascript:|#$)/i.test(href) && URL.canParse(href, base) ? new URL(href, base).href : '';
    if (adresse.includes('#') && sommaire && memePage(adresse, base)) continue; // le sommaire des conditions de vente mène à un paragraphe, pas à un formulaire
    trouves.push({ texte, adresse, clair, papier: PAPIER.test(adresse) || A_TELECHARGER.test(dit), cache: estCache(e), ligne: page.ligne(e) });
  }
  return trouves.sort((a, b) => a.cache - b.cache || a.papier - b.papier || b.clair - a.clair);
}

/** Certains boutons cachent leur message d'attente après leur nom : on ne cite que le début. */
const abreger = (t) => (t.length > 48 ? `${t.slice(0, 48).replace(/\s+\S*$/, '')}…` : t);

/** Le formulaire de rétractation d'une page, s'il y en a un : ce qu'il demande et ce que dit son bouton. */
export function formulaireRetractation(code, mots = FRANCAIS) {
  const page = lue(code);
  for (const f of page.tous('form')) {
    if (estCache(f)) continue;
    const champs = f.querySelectorAll('input, textarea, select').filter((c) => !/^(?:hidden|submit|button|search|checkbox|radio|password)$/i.test(c.getAttribute('type') || ''));
    if (champs.length < 2) continue;
    const bouton = f.querySelectorAll('button, input[type="submit"]').map((b) => (b.text || b.getAttribute('value') || '').replace(/\s+/g, ' ').trim()).filter(Boolean).at(-1) || '';
    const dit = simple(`${f.text} ${champs.map((c) => `${c.getAttribute('name') || ''} ${c.getAttribute('placeholder') || ''} ${c.getAttribute('type') || ''} ${c.getAttribute('aria-label') || ''}`).join(' ')}`);
    if (!mots.commande.test(dit) || mots.acheter.test(simple(bouton))) continue; // une fiche produit demande aussi une quantité et un nom
    return { nom: mots.nom.test(dit), commande: true, courriel: mots.courriel.test(dit), bouton: abreger(bouton), confirme: mots.confirme.test(simple(bouton)) };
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
export function lireRetractation(pages, mots = FRANCAIS) {
  const lues = pages.map((p) => ({ url: p.url, page: lirePage(p.html) }));
  const vente = lues.map((p) => boutique(p.page, mots)).filter(Boolean);
  const liens = lues.flatMap((p) => liensRetractation(p.page, p.url, mots).map((l) => ({ ...l, page: p.url })));
  const formulaires = lues.map((p) => ({ page: p.url, lien: liens.some((l) => l.adresse && memePage(l.adresse, p.url)) || mots.chemin.test(chemin(p.url)), ...formulaireRetractation(p.page, mots) })).filter((f) => f.commande && f.lien);
  return {
    lues,
    vente: vente.length ? { outil: vente.find((v) => v.outil)?.outil || '', pros: vente.some((v) => v.pros) } : null,
    liens,
    formulaires,
  };
}

/** Les mots et les phrases du français. Une autre langue donne les mêmes clés : voir retractation-ue.js. */
export const FRANCAIS = {
  plateformes: PLATEFORMES, panier: PANIER, ajouter: AJOUTER, acheter: ACHETER, pros: PROS,
  clair: CLAIR, flou: FLOU, adresse: /retractation|withdraw-order/i, chemin: /r[ée]tract|renoncer|withdraw/i,
  pageDeVente: PAGE_DE_VENTE, cgv: CGV, cgvEnParlent: CGV_EN_PARLENT,
  commande: /commande|contrat|order|facture|reference/, nom: /\bnom\b|name|prenom/, courriel: /mail|courriel/,
  confirme: /confirme[rz]?.{0,20}retractation|confirm.{0,20}withdrawal/,
  dire: {
    page: nommer,
    vente: 'Vente en ligne',
    pasDeBoutique: 'L’outil n’a trouvé ni panier, ni bouton d’achat dans les pages lues. Un site qui présente un métier, avec un formulaire de contact ou de devis, n’a rien à ajouter.',
    soiMeme: ['À vérifier vous-même', 'Un client peut payer une réservation, un cours ou un abonnement sur votre site\u00a0? C’est aussi un contrat conclu en ligne\u00a0: lisez «\u00a0Qui est concerné\u00a0», plus bas.'],
    boutique: (outil, pros) => `Ce site a un panier${outil ? `, avec ${outil}` : ''}.${pros ? ' Il dit vendre aux professionnels\u00a0: l’obligation ne joue que pour les ventes à des particuliers.' : ' L’obligation s’applique dès qu’un particulier peut commander, sauf si tous vos produits en sont exclus.'}`,
    lien: 'Le lien',
    lienClair: (texte, page, nombre, total) => `«\u00a0${texte}\u00a0» se lit dès ${page}${nombre > 1 ? `, et sur ${nombre} des ${total} pages lues` : ''}.`,
    lienLoin: (texte, page) => `«\u00a0${texte}\u00a0» existe, mais l’outil ne l’a vu que dans ${page}. La loi demande un accès direct et facile\u00a0: mettez-le aussi en bas de toutes les pages.`,
    lienCache: (texte) => `«\u00a0${texte}\u00a0» est dans le code de la page, mais caché. Un script l’affiche peut-être ensuite\u00a0: ouvrez votre site sur un téléphone, et cherchez-le.`,
    lienFlou: (texte, page) => `L’outil a trouvé «\u00a0${texte}\u00a0», dans ${page}. Ces mots ne disent pas que l’on peut renoncer ici. Les mots officiels sont plus clairs\u00a0: «\u00a0renoncer au contrat ici\u00a0».`,
    lienPapier: (texte) => `«\u00a0${texte}\u00a0» mène à un fichier à remplir et à renvoyer. Il reste utile, mais il ne remplace pas la rétractation en ligne, obligatoire depuis le 19 juin 2026.`,
    lienAbsent: (total) => `Aucun lien ni bouton de rétractation dans ${total > 1 ? `les ${total} pages lues` : 'la page lue'}. S’il est seulement dans le compte client, ou ajouté par un script, l’outil ne le voit pas\u00a0: vérifiez-le à l’œil.`,
    formulaire: 'Le formulaire',
    sansNom: 'le nom et le prénom',
    sansCourriel: 'l’adresse où envoyer l’accusé de réception',
    formulaireIncomplet: (page, manque, confirme) => `Il est dans ${page}, mais l’outil n’y voit pas ${manque.join(', ni ')}.${confirme ? '' : ' S’il y a une étape de plus, vérifiez qu’elle le demande.'}`,
    formulaireComplet: (page) => `Dans ${page}, il demande le nom, la commande et l’adresse e-mail.`,
    formulaireIllisible: 'L’outil n’a pas pu le lire\u00a0: il s’ouvre peut-être avec un script, ou après connexion. Essayez-le comme un client, sans compte.',
    envoi: 'Le bouton d’envoi',
    envoiBon: (texte) => `Il dit «\u00a0${texte}\u00a0».`,
    envoiAutre: (texte) => `Il dit «\u00a0${texte}\u00a0». Le dernier bouton, lui, doit dire «\u00a0confirmer la rétractation\u00a0», ou des mots aussi clairs\u00a0: allez au bout, comme un client.`,
    conditions: 'Les conditions de vente',
    conditionsAbsentes: 'L’outil n’a pas lu de page de conditions générales de vente. Elle doit dire où se trouve ce lien.',
    conditionsBonnes: 'Elles parlent de la rétractation en ligne. Vérifiez qu’elles donnent l’adresse exacte du lien.',
    conditionsMuettes: (clair) => `${clair ? 'Elles ne disent pas' : 'Elles devront dire'} où se rétracter en ligne. La phrase officielle est à copier plus bas.`,
    verdicts: {
      pasDeBoutique: 'Pas de boutique trouvée sur ce site',
      cache: 'Un bouton caché, à vérifier',
      flou: 'Un lien à rendre plus clair',
      absent: 'Pas de bouton de rétractation trouvé',
      loin: 'Un lien existe, mais il est difficile à trouver',
      aCorriger: (n) => `Le bouton est là, ${n}\u00a0${n > 1 ? 'points' : 'point'} à corriger`,
      enPlace: 'Le bouton de rétractation est en place',
    },
  },
};

/**
 * Le bilan des quatre pages sur le bouton de rétractation. pages : [{ url, html }], la page demandée en premier.
 * Rend { verdict, vente, trouve, points: [{ etat: 'bon' | 'info' | 'avertissement', nom, texte }] }.
 */
export function bilanRetractation(pages, mots = FRANCAIS) {
  const { dire } = mots;
  const { lues, vente, liens, formulaires } = lireRetractation(pages, mots);
  const points = [];
  const point = (etat, nom, texte) => points.push({ etat, nom, texte });
  const enLigne = liens.filter((l) => !l.papier && !l.cache);
  const clair = enLigne.find((l) => l.clair);
  const cache = liens.find((l) => l.cache && l.clair && !l.papier);
  const flou = enLigne[0];
  const papier = liens.find((l) => l.papier && !l.cache);

  const surAccueil = (l) => chemin(l.page) === '/' || memePage(l.page, pages[0].url);
  if (!vente && !(clair && surAccueil(clair))) {
    point('info', dire.vente, dire.pasDeBoutique);
    point('info', ...dire.soiMeme);
    return { verdict: dire.verdicts.pasDeBoutique, vente, points, trouve: null };
  }
  if (vente) point('bon', dire.vente, dire.boutique(vente.outil, vente.pros));

  if (clair) {
    const vu = enLigne.filter((l) => l.clair);
    const devant = vu.find(surAccueil);
    if (devant) point('bon', dire.lien, dire.lienClair(devant.texte, dire.page(devant.page), new Set(vu.map((l) => l.page)).size, pages.length));
    else point('avertissement', dire.lien, dire.lienLoin(clair.texte, dire.page(clair.page)));
  } else if (cache) point('info', dire.lien, dire.lienCache(cache.texte));
  else if (flou) point('avertissement', dire.lien, dire.lienFlou(flou.texte, dire.page(flou.page)));
  else if (papier) point('avertissement', dire.lien, dire.lienPapier(papier.texte));
  else point(vente.pros ? 'info' : 'avertissement', dire.lien, dire.lienAbsent(pages.length));

  const f = formulaires[0];
  if (f) {
    const manque = [!f.nom && dire.sansNom, !f.courriel && dire.sansCourriel].filter(Boolean);
    if (manque.length) point(f.confirme ? 'avertissement' : 'info', dire.formulaire, dire.formulaireIncomplet(dire.page(f.page), manque, f.confirme));
    else point('bon', dire.formulaire, dire.formulaireComplet(dire.page(f.page)));
    if (f.bouton) point(f.confirme ? 'bon' : 'info', dire.envoi, f.confirme ? dire.envoiBon(f.bouton) : dire.envoiAutre(f.bouton));
  } else if (clair) point('info', dire.formulaire, dire.formulaireIllisible);

  // Les mots du lien, répétés au bas de chaque page, ne sont pas une clause : on compte ce que les conditions disent de plus que l'accueil.
  const cgv = lues.filter((p) => !formulaires.some((x) => x.page === p.url) && (mots.cgv.test(chemin(p.url).replace(/[-_/]/g, ' ')) || mots.cgv.test(p.page.un('h1')?.text || '')));
  const mentions = (p) => simple(p.page.texteSuivi()).match(new RegExp(mots.cgvEnParlent.source, 'gi'))?.length || 0;
  if (!cgv.length) point('info', dire.conditions, dire.conditionsAbsentes);
  else if (cgv.some((p) => mentions(p) > (p === lues[0] ? 0 : mentions(lues[0])))) point('bon', dire.conditions, dire.conditionsBonnes);
  else point(clair ? 'avertissement' : 'info', dire.conditions, dire.conditionsMuettes(Boolean(clair)));

  points.sort((a, b) => GRAVITE.indexOf(a.etat) - GRAVITE.indexOf(b.etat));
  const aFaire = points.filter((p) => p.etat === 'avertissement').length;
  const v = dire.verdicts;
  const verdict = !clair ? (cache ? v.cache : flou ? v.flou : v.absent) : !enLigne.some((l) => l.clair && surAccueil(l)) ? v.loin : aFaire ? v.aCorriger(aFaire) : v.enPlace;
  return { verdict, vente, points, trouve: Boolean(clair || cache) };
}

/** Pour le rapport d'un site entier : ce qui manque, ou null. On se tait dès qu'un lien en parle, ou si le site ne vend qu'aux professionnels. */
export function sansRetractation(pages) {
  if (!pages.some((p) => INDICE.test(p.html))) return null;
  const { vente, liens, formulaires } = lireRetractation(pages);
  if (!vente || vente.pros || formulaires.length || liens.some((l) => !l.papier) || pages.some((p) => MODULE.test(p.html))) return null;
  return `Boutique en ligne sans moyen de se rétracter en ligne, d’après ${pages.length > 1 ? `les ${pages.length} pages lues` : 'la page lue'}. C’est obligatoire depuis le 19 juin 2026, sauf si aucun de vos produits n’ouvre ce droit.`;
}

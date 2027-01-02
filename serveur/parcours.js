// Parcourt un site entier : ses pages, puis tous ses liens. Ne sait rien d'internet : ce sont les « outils » qu'on lui donne qui vont chercher.
// Sur notre serveur, ils passent par reseau.js. Dans l'extension WordPress, c'est le navigateur de la personne qui lit son propre site.
import { lirePage } from '../src/page.js';
import { lirePlan } from '../src/regles/referencement.js';
import { POIDS_MAX } from '../src/regles/images.js';
import { enToutesLettres } from '../site/scripts/communs/dates.js';
import { estPageDeMentions, lienMentions } from '../site/scripts/communs/lien-mentions.js';
import { estHebergeur, numerosDe } from '../site/scripts/communs/numeros.js';
import { cacheeAGoogle, resumer } from '../site/scripts/communs/resumer.js';
import { PAGE_DE_VENTE_UE } from '../site/scripts/communs/retractation-ue.js';
import { cle, cleDuDossier, disparue, FICHIER, hote, liensDe } from './adresses.js';
import { lireRegles } from './robots.js';

const LIMITES = { pages: 25, liens: 220, budget: 45_000, octets: 12_000_000 };
const SECONDAIRE = /\/(?:tag|etiquette|author|auteur|category|categorie|page|feed|comments|wp-json|cart|panier|checkout|commande|mon-compte|my-account)\b/i;
const PLANS = ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml'];
const LENT = 1500;
const secondes = (ms) => `${(ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;

/** Temps de réponse : la durée du milieu, sur toutes les pages lues. */
export function vitesse(durees) {
  if (durees.length < 3) return { constats: [], vus: [] };
  const milieu = [...durees].sort((a, b) => a - b)[Math.floor(durees.length / 2)];
  if (milieu > LENT) return { constats: [{ regle: 'en-ligne/serveur-lent', niveau: 'info', message: `Le serveur met ${secondes(milieu)} à répondre, mesuré sur ${durees.length} pages depuis Paris.` }], vus: [] };
  return { constats: [], vus: [`Réponse du serveur en ${secondes(Math.max(milieu, 50))}, mesurée sur ${durees.length} pages`] };
}

/** Les adresses du plan du site, en suivant au plus trois plans de plan. Rend null s'il n'y en a pas. */
async function lirePlans(base, declares, outils, signal) {
  const essayer = async (adresse) => {
    try {
      const url = await outils.adresseSure(new URL(adresse, base).href);
      if (hote(url) !== hote(new URL(base))) return null;
      const { texte, url: finale } = await outils.telecharger(url, { html: false, signal });
      return /<(?:urlset|sitemapindex)[\s>]/i.test(texte) ? { ...lirePlan(texte), adresse: finale } : null;
    } catch {
      return null;
    }
  };
  for (const adresse of declares.length ? declares.slice(0, 3) : PLANS) {
    const plan = await essayer(adresse);
    if (!plan) continue;
    if (!plan.index) return plan;
    const enfants = (await Promise.all(plan.adresses.slice(0, 3).map((a) => essayer(a.adresse)))).filter(Boolean);
    return { adresse: plan.adresse, adresses: enfants.flatMap((e) => e.adresses.map((a) => ({ ...a, plan: e.adresse }))) };
  }
  return null;
}

/** Le titre et tout le texte : deux adresses qui disent la même chose mènent à la même page. */
const direTout = (html) => { const page = lirePage(html); return `${page.un('title')?.text || ''}\n${page.texteSuivi()}`; };
const profondeur = (adresse) => new URL(adresse).pathname.split('/').filter(Boolean).length;

async function enParallele(nombre, suivant) {
  await Promise.all(Array.from({ length: nombre }, async () => { while (await suivant()); }));
}

const MESSAGES = {
  'liens/page-introuvable': ['Lien cassé : la page ou le fichier n’existe pas', 'alerte'],
  'liens/fichier-introuvable': ['Fichier appelé par la page mais introuvable', 'alerte'],
  'images/fichier-absent': ['Le fichier de l’image est introuvable', 'alerte'],
};

/**
 * demande : l'adresse donnée. envoyer(evenement) reçoit, dans l'ordre :
 *   { type: 'depart', url, limite }                          la première page a répondu
 *   { type: 'page', url, html, duree, noindex, connues }      une page lue
 *   { type: 'liens', verifies, total }                        avancement
 *   { type: 'constat', regle, niveau, message, extrait, adresse, code, externe, citations: [{ page, ligne, extrait, texte }], fois }
 *   { type: 'serveur', constats, vus }                        hébergement et entreprise
 *   { type: 'fin', … }                                        les totaux
 * outils : { ouvrir, adresseSure, telecharger, interroger, lireRobots, controlerHebergement, chercherEntreprise }.
 * signal : arrête tout. avecHtml : false pour ne recevoir que les liens.
 * choisies : la liste des pages à lire, donnée par quelqu'un qui connaît son site. Seules les mentions légales s'y ajoutent : sans elles, le rapport les croirait en ordre. robots.txt ne cache rien à son propriétaire.
 * plans : l'adresse du plan du site, si elle est connue et que robots.txt ne la donne pas.
 * autresSites : vérifie aussi les liens vers d'autres sites.
 * parallele : combien de liens vérifiés à la fois.
 */
export async function parcourir(demande, envoyer, { outils, signal: arret, avecHtml = true, choisies = null, plans: plansConnus = null, autresSites = true, parallele = 10, ...limites }) {
  const max = { ...LIMITES, ...limites };
  const debut = Date.now();
  const minuterie = AbortSignal.timeout(max.budget);
  const signal = arret && AbortSignal.any ? AbortSignal.any([arret, minuterie]) : arret || minuterie;

  const premiere = await outils.ouvrir(demande, signal);
  const site = hote(new URL(premiere.url));
  const accueil = choisies ? premiere.url : new URL('/', premiere.url).href; // un site peut vivre dans un dossier : /blog/
  const demandee = hote(new URL(/^https?:/i.test(demande) ? demande : `https://${demande}`));
  await envoyer({ type: 'depart', url: premiere.url, limite: max.pages, ...(demandee === site ? {} : { renvoi: demandee }) });

  const robots = await outils.lireRobots(premiere.url, { signal });
  const { permis: pourTous, plans } = lireRegles(robots);
  const permis = choisies ? () => true : pourTous;
  // Un site rangé dans un dossier partage le robots.txt de la racine : le plan qu'il cite est peut-être celui du voisin.
  const dossier = `${cle(premiere.url).replace(/\/$/, '')}/`;
  const siens = plansConnus ? plans.filter((p) => URL.canParse(p) && cle(p).startsWith(dossier)) : plans;
  const plan$ = lirePlans(premiere.url, siens.length || !plansConnus ? siens : plansConnus, outils, signal);

  // --- Les pages ---
  const files = [[], [], [], []]; // de la plus utile à la moins utile
  const connues = new Set([cle(premiere.url)]);
  const lues = new Map(); // clé → { url, noindex }
  const jumelles = new Set(); // « /index.html » quand « / » est déjà lue : la même page, comptée une fois
  const parDossier = new Map(); // clé sans « index.html » → ce que la page dit
  const dejaLue = (adresse) => lues.has(cle(adresse)) || jumelles.has(cle(adresse));
  const liens = new Map(); // adresse → { …, citations, fois }
  const absentes = new Set(); // pages dont la lecture a répondu 404 ou 410
  const illisibles = []; // pages en erreur ou sans réponse : [{ adresse, code }]
  const durees = [];
  const refusees = new Set();
  let mentions = null;
  let mentionsAilleurs = null; // un lien vers un autre site : ni relu, ni compté comme absent
  let texteMentions = '';
  let octets = 0;
  let pageAccueil = null;

  const proposer = (adresse, rang) => {
    const c = cle(adresse);
    if (connues.has(c)) return;
    if (!permis(adresse)) { refusees.add(c); return; }
    connues.add(c);
    files[rang].push(adresse);
  };
  const accueillir = async (page) => {
    const c = cle(page.url);
    connues.add(c);
    if (lues.has(c) || hote(new URL(page.url)) !== site) return;
    const rangement = cleDuDossier(page.url);
    const contenu = parDossier.get(rangement);
    const ceQuElleDit = direTout(page.texte);
    if (contenu === ceQuElleDit) {
      jumelles.add(c);
      if (c === cle(accueil)) pageAccueil = page;
      return;
    }
    if (contenu === undefined) parDossier.set(rangement, ceQuElleDit);
    const noindex = cacheeAGoogle(page.entetes['x-robots-tag']);
    lues.set(c, { url: page.url, noindex });
    if (page.duree !== undefined) durees.push(page.duree);
    octets += page.texte.length;
    if (c === cle(accueil)) pageAccueil = page;
    if (!mentions) {
      const legale = lienMentions(page.texte, page.url);
      if (legale && hote(new URL(legale)) !== site) mentionsAilleurs = legale;
      else if (legale) {
        mentions = legale;
        if (!choisies || choisies.length) proposer(legale, 0);
      }
    }
    if (mentions && c === cle(mentions)) mentions = page.url;
    if (estPageDeMentions(decodeURI(new URL(page.url).pathname)) || (mentions && cle(mentions) === c) || /^\s*(?:mentions|informations) l[ée]gales/i.test(lirePage(page.texte).un('h1')?.text || '')) texteMentions += ` ${lirePage(page.texte).texteSuivi()}`;
    for (const lien of liensDe(page.texte, page.url)) {
      const connu = liens.get(lien.adresse);
      const citation = { page: page.url, ligne: lien.ligne, extrait: lien.extrait, texte: lien.texte };
      if (connu) {
        connu.fois++;
        if (connu.citations.length < 100 && connu.citations.at(-1).page !== page.url) connu.citations.push(citation); // une fois par page suffit
      } else liens.set(lien.adresse, { ...lien, fois: 1, citations: [citation] });
      // Conditions de vente et rétractation : ce que la loi impose à une boutique se lit là, avant les fiches des produits.
      if (lien.page && !choisies) proposer(lien.adresse, PAGE_DE_VENTE_UE.test(`${lien.adresse} ${lien.texte}`) ? 0 : SECONDAIRE.test(lien.adresse) ? 3 : lien.adresse.includes('?') ? 2 : 1);
    }
    await envoyer({ type: 'page', url: page.url, ...(avecHtml ? { html: page.texte } : {}), duree: page.duree, noindex, connues: connues.size - jumelles.size });
  };

  const hebergement$ = (async () => {
    // L'hébergement se juge sur l'accueil, même si l'adresse donnée est une autre page.
    try {
      const page = cle(accueil) === cle(premiere.url) ? premiere : await outils.telecharger(await outils.adresseSure(accueil), { signal });
      if (page !== premiere && permis(page.url)) await accueillir(page);
      return await outils.controlerHebergement(page, { signal });
    } catch {
      return { constats: [], vus: [] };
    }
  })();
  await accueillir(premiere);
  const plan = await plan$;
  if (choisies) for (const adresse of choisies) proposer(adresse, 1);
  else for (const { adresse } of plan?.adresses.slice(0, 500) || []) if (URL.canParse(adresse) && hote(new URL(adresse)) === site && !FICHIER.test(new URL(adresse).pathname)) proposer(adresse, SECONDAIRE.test(adresse) ? 3 : 2);

  let enCours = 0;
  const reveils = [];
  const reveiller = () => { while (reveils.length) reveils.shift()(); };
  await enParallele(4, async () => {
    if (signal.aborted || lues.size + enCours >= max.pages || octets > max.octets) {
      if (enCours === 0 || signal.aborted) { reveiller(); return false; }
      await new Promise((ok) => reveils.push(ok)); // une lecture en cours peut encore échouer et libérer une place
      return true;
    }
    const file = files.find((f) => f.length);
    if (!file) {
      if (enCours === 0) { reveiller(); return false; }
      await new Promise((ok) => reveils.push(ok));
      return true;
    }
    // Les pages principales d'abord : /tarifs avant /blog/2024/un-article.
    const profondeurs = file.map(profondeur);
    const [adresse] = file.splice(profondeurs.indexOf(Math.min(...profondeurs)), 1);
    enCours++;
    try {
      await accueillir(await outils.telecharger(await outils.adresseSure(adresse), { signal }));
    } catch (erreur) {
      if (disparue(erreur)) absentes.add(adresse);
      else if (!erreur.pasUnePage && !signal.aborted) illisibles.push({ adresse, code: erreur.code });
    } finally {
      enCours--;
      reveiller();
    }
    return true;
  });
  const pagesFinies = !signal.aborted && files.every((f) => !f.length);
  // Un robots.txt qui interdit tout : on le dit, sans insister.
  const bloque = lues.size <= 2 && refusees.size > 0 && !permis(accueil);

  // --- Les liens ---
  const aVerifier = [...liens.values()].filter((l) => (l.interne ? !dejaLue(l.adresse) && permis(l.adresse) : autresSites));
  const cites = new Set([...liens.keys()].map(cle));
  const duPlan = (plan?.adresses || []).filter((a) => URL.canParse(a.adresse) && hote(new URL(a.adresse)) === site && !dejaLue(a.adresse) && !cites.has(cle(a.adresse)) && permis(a.adresse)).slice(0, 40);
  const rang = (l) => (absentes.has(l.adresse) ? 0 : l.interne ? 1 : 2);
  // Un même site voisin n'est pas interrogé cent fois.
  const parSite = new Map();
  const raisonnable = (l) => {
    if (l.interne) return true;
    const nom = hote(new URL(l.adresse));
    parSite.set(nom, (parSite.get(nom) || 0) + 1);
    return parSite.get(nom) <= 12;
  };
  const dejaVus = [...liens.values()].filter((l) => l.interne && dejaLue(l.adresse)).length; // pages déjà lues : leurs liens marchent
  const file = [
    ...aVerifier.sort((a, b) => rang(a) - rang(b) || b.fois - a.fois).filter(raisonnable).slice(0, max.liens),
    ...duPlan.map((a) => ({ adresse: a.adresse, interne: true, regle: 'plan', fois: 1, citations: [{ page: a.plan || plan.adresse, ligne: a.ligne, extrait: a.adresse, texte: '' }] })),
  ].slice(0, Math.max(0, max.liens - dejaVus));
  const total = file.length + dejaVus;
  let verifies = total - file.length;
  let internesVus = lues.size;
  let externesVus = 0;
  await envoyer({ type: 'liens', verifies, total });

  const annoncer = (lien) => {
    const commun = { type: 'constat', extrait: lien.extrait, adresse: lien.adresse, code: lien.code, externe: !lien.interne, citations: lien.citations, fois: lien.fois };
    if (lien.regle === 'plan') return envoyer({ ...commun, regle: 'referencement/plan-page-introuvable', niveau: 'avertissement', message: `Le plan du site cite une page qui n’existe pas (erreur ${lien.code}).`, extrait: lien.adresse });
    if (!lien.code) return envoyer({ ...commun, regle: 'liens/externe-injoignable', niveau: 'avertissement', message: `Le site ${lien.nom} n’existe plus : son nom de domaine n’est plus enregistré ou plus relié à un site.` });
    if (!lien.interne) return envoyer({ ...commun, regle: 'liens/externe-introuvable', niveau: 'alerte', message: `${{ 'images/fichier-absent': 'Image prise sur un autre site, disparue', 'liens/fichier-introuvable': 'Fichier pris sur un autre site, disparu' }[lien.regle] || 'Lien vers un autre site, cassé : la page n’existe plus'} (erreur ${lien.code}).` });
    const [message, niveau] = MESSAGES[lien.regle];
    return envoyer({ ...commun, regle: lien.regle, niveau, message: `${message} (erreur ${lien.code}).` });
  };
  // Un site qui répond « 404 » à tout sauf à la première page se protège des robots : ses liens marchent sans doute.
  // Tant qu'aucune autre page du site n'a répondu, ses liens cassés attendent.
  let enAttente = [];
  const casse = async (lien) => {
    if (lien.interne) enAttente.push(lien); else return annoncer(lien);
    return liberer();
  };
  const liberer = async () => {
    if (internesVus <= 1) return;
    const prets = enAttente;
    enAttente = [];
    for (const l of prets) await annoncer(l);
  };

  let suivant = 0;
  await enParallele(parallele, async () => {
    if (suivant >= file.length || signal.aborted) return false;
    const lien = file[suivant++];
    const nom = hote(new URL(lien.adresse));
    const essai = (methode) => outils.interroger(lien.adresse, methode, signal, { ailleurs: !lien.interne });
    try {
      let r = await essai('HEAD');
      if (disparue(r)) r = await essai('GET'); // certains serveurs refusent HEAD : seul le deuxième « 404 » compte
      verifies++;
      if (!lien.interne) externesVus++;
      if (lien.interne && !disparue(r)) { internesVus++; await liberer(); }
      if (disparue(r)) await casse({ ...lien, code: r.code });
      else if (lien.regle === 'images/fichier-absent' && r.code === 200 && r.taille > POIDS_MAX) await envoyer({ type: 'constat', regle: 'images/poids', niveau: 'avertissement', message: `Image lourde : ${Math.round(r.taille / 1024)} ko (la page sera lente sur téléphone).`, extrait: lien.extrait, adresse: lien.adresse, externe: !lien.interne, citations: lien.citations, fois: lien.fois });
    } catch (erreur) {
      if (erreur.inconnu && !lien.interne) {
        const encore = await essai('HEAD').then(() => false, (e) => Boolean(e.inconnu));
        if (encore) { verifies++; externesVus++; await casse({ ...lien, code: 0, nom }); }
      }
      /* sinon : délai dépassé, connexion refusée. On ne conclut pas. */
    }
    if (verifies % 8 === 0) await envoyer({ type: 'liens', verifies, total });
    return true;
  });
  if (enAttente.length < 5) for (const l of enAttente) await annoncer(l);

  // --- L'hébergement et l'entreprise ---
  const { constats, vus } = await hebergement$;
  const rapide = vitesse(durees);
  constats.push(...rapide.constats);
  vus.push(...rapide.vus);
  if (pageAccueil && (cacheeAGoogle(pageAccueil.entetes['x-robots-tag']) || resumer(pageAccueil.texte).noindex)) constats.push({ regle: 'en-ligne/accueil-noindex', niveau: 'alerte', message: 'La page d’accueil demande à Google de ne pas l’afficher (« noindex »).' });
  if (!plan && lues.size > 1) constats.push({ regle: 'referencement/plan-absent', niveau: 'info', message: 'Pas de plan du site : ni dans robots.txt, ni à /sitemap.xml.' });
  else if (plan) vus.push(`Plan du site trouvé : ${plan.adresses.length} ${plan.adresses.length > 1 ? 'pages citées' : 'page citée'}`);
  const entreprises = await Promise.all(numerosDe(texteMentions).slice(0, 4).map((n) => outils.chercherEntreprise(n)));
  for (const e of entreprises) {
    if (!e) continue;
    const sorte = e.numero.length === 14 ? 'SIRET' : 'SIREN';
    const depuis = (d) => (typeof d === 'string' ? ` depuis le ${enToutesLettres(d, 'UTC')}` : '');
    if (!e.trouvee) constats.push({ regle: 'en-ligne/numero-introuvable', niveau: 'info', message: `Le ${sorte} est bien formé, mais l’annuaire public des entreprises ne le connaît pas.`, extrait: e.numero, mentions: true });
    else if (estHebergeur(e.nom)) { if (!e.active || e.etablissementFerme) constats.push({ regle: 'en-ligne/hebergeur-demenage', niveau: 'info', message: `Le ${sorte} donné pour l’hébergeur ${e.nom} n’est plus le bon : ${e.active ? 'il désigne un ancien local' : 'cette société est fermée'}. Son adresse a sans doute changé aussi.`, extrait: e.numero, mentions: true }); }
    else if (!e.active) constats.push({ regle: 'en-ligne/entreprise-fermee', niveau: 'avertissement', message: `${e.nom} est déclarée fermée${depuis(e.fermee)} dans l’annuaire public des entreprises.`, extrait: e.numero, mentions: true });
    else if (e.etablissementFerme) constats.push({ regle: 'en-ligne/entreprise-fermee', niveau: 'avertissement', message: `Ce SIRET est celui d’un ancien local de ${e.nom}, fermé${depuis(e.etablissementFerme)}. Le siège actuel porte le SIRET ${e.siege}.`, extrait: e.numero, mentions: true });
    else vus.push(`${sorte} de ${e.nom} : entreprise en activité`);
  }
  await envoyer({ type: 'serveur', constats, vus });

  await envoyer({
    type: 'fin', url: premiere.url, robots, mentions, ...(!mentions && mentionsAilleurs ? { mentionsAilleurs } : {}), bloque, pages: lues.size, connues: connues.size - jumelles.size, refusees: refusees.size, illisibles,
    liens: { trouves: liens.size, verifies: Math.min(verifies, total), externes: externesVus }, plan: plan ? plan.adresses.length : null,
    complet: pagesFinies, interrompu: signal.aborted, duree: Date.now() - debut,
  });
}

// Relit un site entier à partir d'une seule adresse : ses pages, tous ses liens (vers lui-même et vers les autres sites), son hébergement, son SIRET.
// Le serveur est le facteur : il va chercher les pages et les envoie une à une. Les règles s'appliquent chez celui qui demande.
// Un visiteur poli : il s'annonce, respecte robots.txt, lit quatre pages à la fois au plus, en nombre et en temps limités.
import { lirePage } from '../src/page.js';
import { estCache } from '../src/nom.js';
import { lirePlan } from '../src/regles/referencement.js';
import { POIDS_MAX } from '../src/regles/images.js';
import { enToutesLettres } from '../site/scripts/communs/dates.js';
import { estPageDeMentions, lienMentions } from '../site/scripts/communs/lien-mentions.js';
import { cacheeAGoogle, resumer } from '../site/scripts/communs/resumer.js';
import { PAGE_DE_VENTE_UE } from '../site/scripts/communs/retractation-ue.js';
import { chercherEntreprise, estHebergeur, numerosDe } from './annuaire.js';
import { controlerHebergement, vitesse } from './hebergement.js';
import { A_NE_PAS_OUVRIR, disparue, SORTES } from './liens.js';
import { adresseSure, echecHttps, enClair, hote, interroger, lireRobots, telecharger } from './reseau.js';
import { lireRegles } from './robots.js';

const LIMITES = { pages: 25, liens: 220, budget: 45_000, octets: 12_000_000 };
const FICHIER = /\.(?:pdf|jpe?g|png|gif|webp|avif|svg|ico|bmp|zip|rar|7z|docx?|xlsx?|pptx?|od[tsp]|mp[34]|m4[av]|mov|avi|webm|ogg|wav|css|m?js|json|xml|txt|csv|ics|vcf|apk|exe|dmg|woff2?|ttf|eot)$/i;
const SECONDAIRE = /\/(?:tag|etiquette|author|auteur|category|categorie|page|feed|comments|wp-json|cart|panier|checkout|commande|mon-compte|my-account)\b/i;
// Boutons de partage et de connexion : ils ouvrent une fenêtre, ils ne mènent pas à une page.
const PARTAGE = /\/(?:sharer|share|intent|pin\/create|login|signin|oauth)\b|shareArticle|^https?:\/\/(?:wa\.me|api\.whatsapp\.com|t\.me)\//i;
const SUIVI = /^(?:utm_\w+|fbclid|gclid|msclkid|mc_cid|mc_eid|_ga)$/i;
const PLANS = ['/sitemap.xml', '/sitemap_index.xml', '/wp-sitemap.xml'];

/** La même page, qu'elle soit écrite avec ou sans www, « / » final, ancre ou code de suivi. */
export function cle(adresse) {
  const url = new URL(adresse);
  const reste = [...url.searchParams].filter(([k]) => !SUIVI.test(k)).map(([k, v]) => `${k}=${v}`).join('&');
  return hote(url) + (url.pathname.replace(/\/+$/, '') || '/') + (reste ? `?${reste}` : '');
}

/** Toutes les adresses citées par une page : [{ adresse, interne, page, regle, ligne, extrait, texte }]. */
export function liensDe(html, base) {
  const page = lirePage(html);
  const depart = new URL(base);
  const ancrage = page.un('base[href]')?.getAttribute('href');
  const reference = ancrage && URL.canParse(ancrage, base) ? new URL(ancrage, base) : depart;
  const trouves = new Map();
  for (const [selecteur, attribut, { regle }] of SORTES) {
    for (const element of page.tous(selecteur)) {
      const extrait = (element.getAttribute(attribut) || '').trim();
      if (!extrait || /^(?:#|data:|javascript:|mailto:|tel:|sms:|blob:|about:)/i.test(extrait) || estCache(element)) continue;
      let url;
      try { url = new URL(extrait, reference); } catch { continue; }
      if (!/^https?:$/.test(url.protocol) || A_NE_PAS_OUVRIR.test(url.href)) continue;
      url.hash = '';
      const interne = hote(url) === hote(depart);
      if (!interne && PARTAGE.test(url.href)) continue;
      if (trouves.has(url.href)) continue;
      const lien = regle === 'liens/page-introuvable';
      trouves.set(url.href, { adresse: url.href, interne, regle, page: lien && interne && !FICHIER.test(url.pathname), ligne: page.ligne(element), extrait, texte: lien ? element.text.replace(/\s+/g, ' ').trim().slice(0, 80) : '' });
    }
  }
  return [...trouves.values()];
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

const profondeur = (adresse) => new URL(adresse).pathname.split('/').filter(Boolean).length;

async function enParallele(nombre, suivant) {
  await Promise.all(Array.from({ length: nombre }, async () => { while (await suivant()); }));
}

const MESSAGES = {
  'liens/page-introuvable': ['Lien cassé : la page ou le fichier n’existe pas', 'alerte'],
  'liens/fichier-introuvable': ['Fichier appelé par la page mais introuvable', 'alerte'],
  'images/fichier-absent': ['Le fichier de l’image est introuvable', 'alerte'],
};

const OUTILS = { adresseSure, telecharger, interroger, lireRobots, controlerHebergement, chercherEntreprise };

/**
 * demande : l'adresse donnée. envoyer(evenement) reçoit, dans l'ordre :
 *   { type: 'depart', url, limite }                          la première page a répondu
 *   { type: 'page', url, html, duree, noindex, connues }      une page lue
 *   { type: 'liens', verifies, total }                        avancement
 *   { type: 'constat', regle, niveau, message, extrait, adresse, code, externe, citations: [{ page, ligne, extrait, texte }], fois }
 *   { type: 'serveur', constats, vus }                        hébergement et entreprise
 *   { type: 'fin', … }                                        les totaux
 * signal : arrête tout. avecHtml : false pour ne recevoir que les liens.
 */
export async function relireSite(demande, envoyer, { outils = OUTILS, signal: arret, avecHtml = true, ...limites } = {}) {
  const max = { ...LIMITES, ...limites };
  const debut = Date.now();
  const minuterie = AbortSignal.timeout(max.budget);
  const signal = arret ? AbortSignal.any([arret, minuterie]) : minuterie;

  const premiere = await (async () => {
    try {
      const url = await outils.adresseSure(demande);
      try {
        return await outils.telecharger(url, { signal });
      } catch (erreur) {
        // « www.mon-site.fr » tapé sans http : un vieux site n'a peut-être pas de https. On le lit, et le rapport le dira.
        if (/^https:/i.test(demande) || !echecHttps(erreur)) throw erreur;
        return await outils.telecharger(await outils.adresseSure(url.href.replace(/^https:/, 'http:')), { signal });
      }
    } catch (erreur) {
      throw enClair(erreur);
    }
  })();
  const site = hote(new URL(premiere.url));
  const accueil = new URL('/', premiere.url).href;
  const demandee = hote(new URL(/^https?:/i.test(demande) ? demande : `https://${demande}`));
  await envoyer({ type: 'depart', url: premiere.url, limite: max.pages, ...(demandee === site ? {} : { renvoi: demandee }) });

  const robots = await outils.lireRobots(premiere.url, { signal });
  const { permis, plans } = lireRegles(robots);
  const plan$ = lirePlans(premiere.url, plans, outils, signal);

  // --- Les pages ---
  const files = [[], [], [], []]; // de la plus utile à la moins utile
  const connues = new Set([cle(premiere.url)]);
  const lues = new Map(); // clé → { url, noindex }
  const liens = new Map(); // adresse → { …, citations, fois }
  const absentes = new Set(); // pages dont la lecture a répondu 404 ou 410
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
    const noindex = cacheeAGoogle(page.entetes['x-robots-tag']);
    lues.set(c, { url: page.url, noindex });
    durees.push(page.duree);
    octets += page.texte.length;
    if (c === cle(accueil)) pageAccueil = page;
    if (!mentions) {
      const legale = lienMentions(page.texte, page.url);
      if (legale && hote(new URL(legale)) !== site) mentionsAilleurs = legale;
      else if (legale) {
        mentions = legale;
        proposer(legale, 0);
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
      if (lien.page) proposer(lien.adresse, PAGE_DE_VENTE_UE.test(`${lien.adresse} ${lien.texte}`) ? 0 : SECONDAIRE.test(lien.adresse) ? 3 : lien.adresse.includes('?') ? 2 : 1);
    }
    await envoyer({ type: 'page', url: page.url, ...(avecHtml ? { html: page.texte } : {}), duree: page.duree, noindex, connues: connues.size });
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
  for (const { adresse } of plan?.adresses.slice(0, 500) || []) if (URL.canParse(adresse) && hote(new URL(adresse)) === site && !FICHIER.test(new URL(adresse).pathname)) proposer(adresse, SECONDAIRE.test(adresse) ? 3 : 2);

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
  const aVerifier = [...liens.values()].filter((l) => !(l.interne && (lues.has(cle(l.adresse)) || !permis(l.adresse))));
  const cites = new Set([...liens.keys()].map(cle));
  const duPlan = (plan?.adresses || []).filter((a) => URL.canParse(a.adresse) && hote(new URL(a.adresse)) === site && !lues.has(cle(a.adresse)) && !cites.has(cle(a.adresse)) && permis(a.adresse)).slice(0, 40);
  const rang = (l) => (absentes.has(l.adresse) ? 0 : l.interne ? 1 : 2);
  // Un même site voisin n'est pas interrogé cent fois.
  const parSite = new Map();
  const raisonnable = (l) => {
    if (l.interne) return true;
    const nom = hote(new URL(l.adresse));
    parSite.set(nom, (parSite.get(nom) || 0) + 1);
    return parSite.get(nom) <= 12;
  };
  const dejaVus = [...liens.values()].filter((l) => l.interne && lues.has(cle(l.adresse))).length; // pages déjà lues : leurs liens marchent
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
  await enParallele(10, async () => {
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
    type: 'fin', url: premiere.url, robots, mentions, ...(!mentions && mentionsAilleurs ? { mentionsAilleurs } : {}), bloque, pages: lues.size, connues: connues.size, refusees: refusees.size,
    liens: { trouves: liens.size, verifies: Math.min(verifies, total), externes: externesVus }, plan: plan ? plan.adresses.length : null,
    complet: pagesFinies, interrompu: signal.aborted, duree: Date.now() - debut,
  });
}

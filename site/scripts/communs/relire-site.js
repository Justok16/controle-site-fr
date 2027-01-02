// Assemble les évènements de serveur/site.js en un seul rapport. Commun au navigateur et au serveur MCP.
import { selon } from './langue.js';

/** « https://www.mon-site.fr/tarifs » → « /tarifs » ; l'accueil s'appelle « Accueil ». */
export function nomDePage(adresse) {
  if (!/^https?:/i.test(adresse || '')) return adresse;
  const url = new URL(adresse);
  let chemin = url.pathname + url.search;
  try { chemin = decodeURI(chemin); } catch { /* adresse mal encodée : gardée telle quelle */ }
  return chemin === '/' ? selon('Accueil', 'Home page', 'Página de inicio', 'Startseite') : chemin;
}

const memePage = (a, b) => { const n = (x) => x.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/[#].*$/, '').replace(/\/+$/, ''); return n(a) === n(b); };

/** La même faute sur vingt pages (un menu, un pied de page) est une seule correction. Garde tous les endroits. */
export function fusionner(problemes) {
  const uniques = new Map();
  const ou = (e) => `${e.ligne} ${e.fichier}`;
  for (const p of problemes) {
    const cle = `${p.regle}\n${p.message}\n${p.extrait || ''}`;
    const endroits = p.endroits || [{ fichier: p.fichier, ligne: p.ligne }];
    const connu = uniques.get(cle);
    if (!connu) { uniques.set(cle, { faute: { ...p, endroits: [...endroits] }, vus: new Set(endroits.map(ou)) }); continue; }
    for (const e of endroits) if (!connu.vus.has(ou(e))) { connu.vus.add(ou(e)); connu.faute.endroits.push(e); }
  }
  return [...uniques.values()].map((u) => u.faute);
}

/**
 * moteur : { controlerTexte, controlerMentions, lienMentions, robotsBloqueTout, resumer, sansRetractation }
 * recevoir(evenement) range chaque évènement et rend la page relue, s'il s'agit d'une page.
 * rapport() rend { url, titre, pages, problemes, total, note, age, vus, sources, fin, nonRelues }. age : en secondes, si la lecture avait déjà été faite pour quelqu'un d'autre. nonRelues : les familles de règles qui n'ont pas pu être jugées.
 */
export function creerReleve(moteur) {
  const pages = [];
  const problemes = [];
  const sources = {};
  let depart = null;
  let serveur = { constats: [], vus: [] };
  let fin = null;

  const recevoir = (e) => {
    if (e.type === 'depart') depart = e;
    else if (e.type === 'serveur') serveur = e;
    else if (e.type === 'fin') fin = e;
    else if (e.type === 'constat') {
      for (const c of e.citations) problemes.push({ regle: e.regle, niveau: e.niveau, message: e.message, extrait: e.extrait, adresse: e.adresse, code: e.code, fichier: c.page, ligne: c.ligne });
    } else if (e.type === 'page') {
      const resume = moteur.resumer(e.html, e.url);
      const siens = moteur.controlerTexte(e.html, { fichier: e.url }).problemes.map((p) => ({ ...p, fichier: e.url }));
      for (const m of resume.mixtes) siens.push({ fichier: e.url, regle: 'en-ligne/contenu-mixte', niveau: 'avertissement', ligne: m.ligne, message: 'Fichier appelé en http dans une page en https : le navigateur peut le bloquer.', extrait: m.extrait });
      problemes.push(...siens);
      sources[e.url] = e.html;
      const page = { url: e.url, nom: nomDePage(e.url), ...resume, noindex: resume.noindex || e.noindex, problemes: siens };
      pages.push(page);
      return page;
    }
    return null;
  };

  const pageLegale = () => fin?.mentions && pages.find((p) => memePage(p.url, fin.mentions));
  const ajouterMentions = () => {
    const accueil = pages[0];
    if (!accueil) return;
    const legale = pageLegale();
    if (legale) problemes.push(...moteur.controlerMentions(sources[accueil.url], sources[legale.url]).map((p) => ({ ...p, fichier: legale.url })));
    else if (!fin?.mentions && !fin?.mentionsAilleurs && !fin?.bloque) problemes.push(...moteur.controlerMentions(sources[accueil.url], null).filter((p) => p.regle === 'legal/mentions-legales').map((p) => ({ ...p, fichier: accueil.url, message: pages.length > 1 ? `Aucun lien « Mentions légales » dans le code des ${pages.length} pages lues. Un menu ajouté par un script peut échapper à l’outil.` : 'Aucun lien « Mentions légales » dans le code de cette page. Un menu ajouté par un script peut échapper à l’outil.' })));
  };

  // Une page qui en désigne une autre comme originale (tri, filtre, impression) a le droit de lui ressembler.
  const enDouble = (champ, regle, niveau, mot) => {
    const par = new Map();
    for (const p of pages) {
      if (!p[champ] || p.noindex || (p.canonique && /^https?:/i.test(p.canonique) && !memePage(p.canonique, p.url))) continue;
      par.set(p[champ], [...(par.get(p[champ]) || []), p.url]);
    }
    for (const [texte, urls] of par) if (urls.length > 1) problemes.push({ regle, niveau, fichier: urls[0], ligne: 1, message: `${mot} sur ${urls.length} pages : chaque page doit avoir ${champ === 'titre' ? 'le sien' : 'la sienne'}.`, extrait: texte, endroits: urls.map((fichier) => ({ fichier, ligne: 1 })) });
  };

  const rapport = () => {
    ajouterMentions();
    enDouble('titre', 'page/titre-en-double', 'avertissement', 'Même titre');
    enDouble('description', 'en-ligne/description-en-double', 'info', 'Même description');
    const url = fin?.url || depart?.url || '';
    const ligne = fin?.robots ? moteur.robotsBloqueTout(fin.robots) : 0;
    if (ligne) {
      sources['robots.txt'] = fin.robots;
      problemes.push({ fichier: 'robots.txt', regle: 'referencement/robots-bloque-tout', niveau: 'alerte', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /' });
    }
    for (const c of serveur.constats) problemes.push({ ...c, fichier: c.mentions && fin?.mentions ? fin.mentions : url, ligne: null, site: !c.mentions });

    const vente = pages.length && !fin?.bloque && moteur.sansRetractation?.(pages.map((p) => ({ url: p.url, html: sources[p.url] })));
    if (vente) problemes.push({ regle: 'en-ligne/retractation-absente', niveau: 'avertissement', message: vente, fichier: url, ligne: null, site: true });

    const uniques = fusionner(problemes);
    const total = { alerte: 0, avertissement: 0, info: 0 };
    for (const p of uniques) total[p.niveau]++;
    return { url, titre: url.replace(/^https?:\/\//, '').replace(/\/$/, ''), pages, problemes: uniques, total, note: noteDe({ depart, fin, pages }), age: depart?.age || 0, vus: serveur.vus, sources, fin, nonRelues: !fin || ((fin.mentions || fin.mentionsAilleurs || fin.bloque) && !pageLegale()) ? ['legal'] : [] };
  };
  return { pages, recevoir, rapport };
}

const accord = (n, un, plusieurs) => `${n}\u00a0${n > 1 ? plusieurs : un}`;
/** Les pages qui ont répondu par une erreur, ou pas répondu : sans cette phrase, on les croirait relues. */
export function phraseIllisibles(illisibles = [], nommer = nomDePage) {
  if (!illisibles.length) return '';
  const noms = illisibles.slice(0, 3).map(({ adresse, code }) => `${nommer(adresse)} (${code ? `erreur ${code}` : 'pas de réponse'})`);
  const reste = illisibles.length - noms.length;
  return `${accord(illisibles.length, 'page n’a pas pu être lue', 'pages n’ont pas pu être lues')} : ${noms.join(', ')}${reste > 0 ? ` et ${reste} ${reste > 1 ? 'autres' : 'autre'}` : ''}.`;
}
/** Ce qui a été lu, et ce qui ne l'a pas été : le lecteur doit savoir où l'outil s'est arrêté. */
export function noteDe({ depart, fin, pages }) {
  const phrases = [];
  if (depart?.renvoi) phrases.push(`L’adresse demandée renvoie vers un autre site : ${new URL(depart.url).hostname}.`);
  if (!fin) return [...phrases, `Lecture arrêtée après ${accord(pages.length, 'page', 'pages')}.`].join(' ');
  const reste = fin.connues - pages.length;
  phrases.push(`${accord(pages.length, 'page relue', 'pages relues')}${!fin.complet && reste > 0 ? ` sur ${fin.connues} trouvées` : ''}, ${accord(fin.liens.verifies, 'lien vérifié', 'liens vérifiés')}, serveur contrôlé, en\u00a0${Math.max(1, Math.round(fin.duree / 1000))}\u00a0s.`);
  if (fin.illisibles?.length) phrases.push(phraseIllisibles(fin.illisibles));
  if (fin.mentionsAilleurs) phrases.push(`Les mentions légales sont sur un autre site, ${new URL(fin.mentionsAilleurs).hostname} : elles n’ont pas été relues.`);
  if (fin.bloque) phrases.push('Le fichier robots.txt interdit la lecture automatique : l’outil s’est arrêté à la première page.');
  else if (fin.interrompu) phrases.push('Le site répond lentement : la lecture s’est arrêtée avant la fin.');
  return phrases.join(' ');
}

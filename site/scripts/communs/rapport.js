// Le rapport : le verdict, une rangée de pages, chaque correction avec son passage recopié, puis le bilan point par point.
/* global ControleSiteFr */
import { remedes } from './remedes.js';
import { DEPOT, SITE } from '../../../src/adresse.js';
import { FAMILLES } from '../../familles.js';
import { copieCorrigee } from './copie.js';
import { enToutesLettres } from './dates.js';
import { accord, bouton, copier, el, prose, telecharger } from './dom.js';
import { insecables, passage, proposition, raccourcir } from './passage.js';
import { compteDe, planche } from './planche.js';
import { rapportEnTexte } from './rapport-texte.js';
import { regrouper, verdict as enPhrase } from './relire-adresse.js';
import { nomDePage } from './relire-site.js';
import { morceaux } from './texte.js';

const NOMS = { alerte: 'Alerte', avertissement: 'Attention', info: 'Conseil' };
const PLURIELS = { alerte: ['alerte', 'alertes'], avertissement: ['à vérifier', 'à vérifier'], info: ['conseil', 'conseils'] };
const OUVERTES = 3; // au-delà, on lit d'abord la liste
const NIVEAUX = ['alerte', 'avertissement', 'info'];
const typo = (t) => ControleSiteFr.corrigerTexte(t);
const endroitsDe = (p) => p.endroits || [{ fichier: p.fichier, ligne: p.ligne }];
const sansCode = (t) => morceaux(t).map((m) => m.texte).join('');
const pagesDe = (p) => [...new Set(endroitsDe(p).map((e) => e.fichier))];

/** Un morceau d'épreuve : la faute soulignée au crayon rouge, ou la correction, avec ses espaces insécables visibles. */
function epreuveDe({ avant, faute, apres }, sorte, nom) {
  const marque = el('mark', '', ...insecables(raccourcir(faute)).map((m) => (m.insecable ? el('span', 'insecable', m.texte) : m.texte)));
  return el('p', `epreuve-ligne ${sorte}`, nom && el('span', 'epreuve-nom', nom), el('code', '', avant, marque, apres));
}

/** Le nom d'une page, avec un lien si elle est en ligne. */
function lienDePage(fichier, nommer) {
  if (!/^https?:/i.test(fichier)) return fichier;
  const a = el('a', '', nommer(fichier));
  a.href = fichier;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

/** Où est la faute : « ligne 12 », « /tarifs, ligne 12 », ou « 24 pages » avec leur liste. geste(fichier) rend le lien pour modifier cette page, s'il existe. */
function ou(p, plusieurs, { geste, nommer }) {
  const pages = pagesDe(p);
  if (p.site) return el('div', 'ou', 'le serveur');
  if (pages.length > 1) {
    const liste = el('ul', 'ou-pages', ...pages.slice(0, 60).map((f) => el('li', '', lienDePage(f, nommer), geste(f))));
    return el('div', 'ou', el('details', '', el('summary', '', `${pages.length} pages`), liste));
  }
  // Un oubli (« pas de description ») n'a pas d'endroit : « ligne 1 » n'aiderait personne.
  const lignes = endroitsDe(p).map((e) => e.ligne);
  const oubli = !p.ligne || (!p.extrait && p.ligne === 1);
  const ligne = oubli ? (plusieurs ? '' : 'toute la page') : lignes.length > 1 ? `lignes ${lignes.slice(0, 4).join(', ')}${lignes.length > 4 ? '…' : ''}` : `ligne\u00a0${p.ligne}`;
  return el('div', 'ou', plusieurs && lienDePage(p.fichier, nommer), plusieurs && ligne && ', ', ligne, geste(p.fichier));
}

function occurrence(p, source, plusieurs, sansMessage, outils) {
  const quoi = el('div', 'quoi');
  if (!sansMessage) quoi.append(el('p', '', typo(p.message)));
  const vu = passage(source(p.fichier), p.ligne, p.extrait);
  const mieux = p.extrait && proposition(p.regle, vu ? vu.faute : p.extrait, ControleSiteFr.corrigerTexte);
  if (mieux) quoi.append(epreuveDe(mieux.ecrit, 'faute', 'Écrit'), epreuveDe(mieux.propose, 'mieux', 'À écrire'));
  else if (vu) quoi.append(epreuveDe(vu, 'faute'));
  else if (p.extrait) quoi.append(epreuveDe({ avant: '', faute: p.extrait, apres: '' }, 'faute'));
  return el('li', '', ou(p, plusieurs, outils), quoi);
}

/** Combien de fois : sur plusieurs pages, c'est leur nombre qui dit l'ampleur. */
function ampleur(liste, plusieurs) {
  const pages = plusieurs ? new Set(liste.flatMap(pagesDe)).size : 1;
  return pages > 1 ? `${pages} pages` : liste.length > 1 ? `${liste.length} fois` : '';
}

/** Une correction : une ligne à déplier. Les alertes sont déjà ouvertes, le reste attend qu'on le demande. */
function constat({ regle, niveau, liste }, source, plusieurs, ouvert, outils) {
  const fiche = ControleSiteFr.CATALOGUE[regle];
  const [pourquoi, corriger] = ControleSiteFr.EXPLICATIONS[regle] || [];
  const titre = prose('h3', '', (fiche?.fr || liste[0].message).replace(/ — avec --externe/, '').replace(/\.$/, ''), typo);
  const corps = el('div', 'constat-corps', pourquoi && prose('p', '', pourquoi, typo), corriger && prose('p', 'corriger', corriger, typo));
  // Le même message répété à chaque ligne n'apprend rien : on montre alors seulement l'endroit et le passage.
  // Une faute de typographie montre déjà sa correction : son message n'ajoute rien non plus.
  const classe = `occurrences${plusieurs ? ' fichiers' : ''}`;
  const repete = liste.every((p) => p.extrait && (p.message === liste[0].message || regle.startsWith('typo/'))) && !regle.startsWith('en-ligne/');
  corps.append(el('ul', classe, ...liste.slice(0, 3).map((p) => occurrence(p, source, plusieurs, repete, outils))));
  if (liste.length > 3) {
    const reste = el('details', 'suite', el('summary', '', liste.length === 4 ? 'Voir le dernier' : `Voir les ${liste.length - 3} autres`));
    // Les suivants ne sont fabriqués qu'à l'ouverture : un gros rapport s'affiche tout de suite.
    reste.addEventListener('toggle', () => {
      reste.append(el('ul', classe, ...liste.slice(3, 200).map((p) => occurrence(p, source, plusieurs, repete, outils))));
      if (liste.length > 200) reste.append(el('p', 'discret', `Seuls les 200 premiers sont affichés, sur ${liste.length}.`));
    }, { once: true });
    corps.append(reste);
  }
  const aides = remedes(regle).map(([page, nom]) => {
    const a = el('a', '', nom);
    a.href = outils.base + page.replace('.html', '');
    a.target = '_blank'; // le rapport reste ouvert
    a.rel = 'noopener';
    return a;
  });
  if (aides.length) corps.append(el('p', 'remedes', ...aides));
  const lien = el('a', '', 'La règle en détail');
  lien.href = `${outils.base}regles#${ControleSiteFr.ancre(regle)}`;
  lien.target = '_blank'; // le rapport reste ouvert
  lien.rel = 'noopener';
  corps.append(el('p', 'discret', lien, fiche?.ref && `. ${fiche.ref.replace(' — ', ', critère ').replace(' / GDPR', '')}${outils.critere(regle)}.`));
  const pli = el('details', 'pli', el('summary', '', el('span', 'niveau', NOMS[niveau]), titre, el('span', 'fois', ampleur(liste, plusieurs))), corps);
  pli.open = ouvert;
  const li = el('li', `constat ${niveau}`, pli);
  li.id = `constat-${ControleSiteFr.ancre(regle)}`;
  return li;
}

/** Une ligne par famille : ce qui ne va pas, et ce qui va. */
function bilan(problemes, vus, choisir, nonRelues) {
  const lignes = FAMILLES.filter((f) => f.id !== 'orthographe' && (f.id !== 'en-ligne' || vus)).map((f) => {
    const siens = problemes.filter((p) => p.regle.startsWith(`${f.id}/`));
    const n = compteDe(siens);
    const pire = NIVEAUX.find((x) => n[x]);
    const resultat = el('span', `etat ${pire || 'bon'}`, pire ? NIVEAUX.filter((x) => n[x]).slice(0, 2).map((x) => accord(n[x], ...PLURIELS[x])).join(', ') : nonRelues.includes(f.id) ? 'Non relues' : 'Rien à signaler');
    if (!pire && nonRelues.includes(f.id)) resultat.className = 'etat non-relu';
    if (!pire) return el('li', '', el('span', 'bilan-nom', f.nom), resultat);
    const b = bouton(f.nom, () => choisir(f), 'bilan-nom');
    return el('li', '', b, resultat);
  });
  return el('ul', 'bilan', ...lignes);
}

/**
 * zone : où l'afficher. problemes : déjà fusionnés. pages : [{ url, nom, blocs }] (la planche s'affiche à partir de deux).
 * vus : ce qui est en ordre côté serveur, ou rien si le serveur n'a pas été contrôlé.
 * local : les fichiers du dossier relu (voir vraie-page.js), pour montrer la page corrigée sans qu'elle soit en ligne.
 * geste(fichier) : ce qui s'ajoute à côté de chaque endroit, le lien « Modifier » dans WordPress. nommer(fichier) : le nom d'une page. base : l'adresse de notre site, quand le rapport s'affiche ailleurs. feuille, sesPolices : voir copie.js. nonRelues : les familles de règles que l'outil n'a pas pu juger.
 * recente : la ligne qui date une lecture déjà faite, voir lecture-recente.js.
 * Un rapport sur un seul sujet donne sa phrase (dire), son critère en plus (critere), et ce qu'il laisse à la personne (complement), à la place du bilan.
 */
export function fabriquerRapport({ total, problemes, pages = [], vus, note, titre, partage, source = () => '', enLigne = false, apres = [], recommencer, refaire = 'Relire un autre site', quoi = 'ce site', lien = `https://${titre}`, local, dire = enPhrase, critere = () => '', complement, geste = () => '', nommer = nomDePage, base = '', recente = '', feuille: ouvrirFeuille, nonRelues = [], sesPolices = false }) {
  const filtre = { page: null, famille: null, caches: new Set() };
  // Ce qui ne tient pas à une page (robots.txt, serveur, plan du site) a son propre feuillet : le compte de la planche est alors le vrai.
  const lues = new Set(pages.map((p) => p.url));
  const ailleurs = pages.length > 1 ? problemes.filter((p) => p.site || !pagesDe(p).some((f) => lues.has(f))) : [];
  const horsPages = { url: ':site', nom: 'Tout le site', blocs: [], ensemble: true };
  const concerne = (p, page) => (page === horsPages ? ailleurs.includes(p) : !ailleurs.includes(p) && pagesDe(p).includes(page.url));
  const plusieurs = pages.length > 1 || new Set(problemes.flatMap(pagesDe)).size > 1;
  const verdict = typo(dire(total, enLigne, quoi));
  const date = enToutesLettres(new Date());

  const mot = el('p', 'main', total.alerte > 4 ? 'À revoir' : total.alerte ? 'Presque prêt' : total.avertissement ? 'Bien, à soigner' : 'Très bien !');
  mot.setAttribute('aria-hidden', 'true');
  const h2 = el('h2', '', verdict);
  h2.id = 'verdict-du-rapport';
  h2.tabIndex = -1;
  const adresse = enLigne && titre ? el('a', '', titre) : titre;
  if (enLigne && titre) { adresse.href = lien; adresse.target = '_blank'; adresse.rel = 'noopener'; }
  // Une faute du menu ou du pied de page revient partout : la corriger une fois suffit, et cela change tout.
  const partout = pages.length > 4 ? problemes.filter((p) => p.niveau === 'alerte' && pagesDe(p).length >= pages.length * 0.8).length : 0;
  const conseil = partout > 0 && (partout === total.alerte
    ? `${partout > 1 ? 'Ces alertes reviennent' : 'Cette alerte revient'} sur presque toutes les pages, dans le menu ou le pied de page : une seule correction suffit.`
    : `${accord(partout, 'alerte revient', 'alertes reviennent')} sur presque toutes les pages, dans le menu ou le pied de page : ${partout > 1 ? 'corrigez-les' : 'corrigez-la'} une fois, tout le site en profite.`);
  // La première chose à faire, écrite sous le verdict : personne ne doit la chercher plus bas.
  const [premier] = regrouper(problemes);
  const nomDe = (regle) => (ControleSiteFr.CATALOGUE[regle]?.fr || '').replace(/ — avec --externe/, '').replace(/\.$/, '').replace(/ \([^)]*\)$/, ''); // le détail entre parenthèses est dans le constat
  const dabord = premier && premier.niveau !== 'info' && nomDe(premier.regle)
    ? el('p', 'dabord', el('span', 'main', premier.niveau === 'alerte' ? 'À corriger en premier' : 'À regarder en premier'), bouton(typo(sansCode(nomDe(premier.regle))), () => versLaCorrection(premier.regle), 'lien')) : null;
  const tete = el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', adresse, titre && ', ', `le ${date}. `, note && typo(note)), recente, dabord, conseil && el('p', 'conseil', typo(conseil))), mot);

  const texte = () => rapportEnTexte({ verdict, titre, groupes: regrouper(problemes), noms: NOMS, catalogue: ControleSiteFr.CATALOGUE, explications: ControleSiteFr.EXPLICATIONS, nommer });
  const liste = el('ul', 'constats');
  const plis = () => [...liste.querySelectorAll('.pli')];
  const toutOuvrir = bouton('Tout ouvrir', () => { const ouvrir = plis().some((d) => !d.open); for (const d of plis()) d.open = ouvrir; });
  const nommerLeBouton = () => { toutOuvrir.textContent = plis().some((d) => !d.open) ? 'Tout ouvrir' : 'Tout fermer'; };
  liste.addEventListener('toggle', nommerLeBouton, true); // « toggle » ne remonte pas : on l'écoute à la descente
  // Sur papier, rien ne se déplie : tout est ouvert pour l'impression, puis remis comme avant.
  let fermes = [];
  addEventListener('beforeprint', () => { fermes = plis().filter((d) => !d.open); for (const d of fermes) d.open = true; });
  addEventListener('afterprint', () => { for (const d of fermes) d.open = false; fermes = []; });
  const actions = el('div', 'actions',
    problemes.length > 0 && toutOuvrir,
    bouton('Copier', (b) => copier(b, texte())),
    bouton('Télécharger', () => telecharger('rapport-controle-site-fr.md', texte(), 'text/markdown;charset=utf-8')),
    bouton('Imprimer ou PDF', () => window.print()),
    partage && bouton('Copier le lien', (b) => copier(b, partage, 'Lien copié')),
    ...apres);

  const filtres = el('div', 'filtres');
  filtres.setAttribute('role', 'group');
  filtres.setAttribute('aria-label', 'Afficher ou masquer');
  const choix = el('p', 'choix-en-cours');
  choix.setAttribute('role', 'status');
  const boutonsDePage = new Map();

  const afficher = () => {
    const gardes = problemes.filter((p) => (!filtre.page || concerne(p, filtre.page)) && (!filtre.famille || p.regle.startsWith(`${filtre.famille.id}/`)));
    const n = compteDe(gardes);
    // Sur une seule page, l'endroit montré est celui de cette page.
    const vusIci = filtre.page && filtre.page !== horsPages ? gardes.map((p) => { const ici = endroitsDe(p).filter((e) => e.fichier === filtre.page.url); return { ...p, fichier: ici[0].fichier, ligne: ici[0].ligne, endroits: ici }; }) : gardes;
    const groupes = regrouper(vusIci.filter((p) => !filtre.caches.has(p.niveau)));
    // Peu de corrections, ou aucune alerte : autant tout montrer. Sinon, l'essentiel d'abord.
    const court = groupes.length <= 3;
    liste.replaceChildren(...groupes.map((g, i) => constat(g, source, plusieurs && (!filtre.page || filtre.page === horsPages), court || (i < OUVERTES && g.niveau === 'alerte'), { critere, geste, nommer, base })));
    nommerLeBouton();
    filtres.replaceChildren(...NIVEAUX.map((niveau) => {
      const b = bouton(accord(n[niveau], ...PLURIELS[niveau]), () => { if (!filtre.caches.delete(niveau)) filtre.caches.add(niveau); afficher(); filtres.children[NIVEAUX.indexOf(niveau)].focus(); }, `f-${niveau}`);
      b.disabled = !n[niveau];
      b.setAttribute('aria-pressed', String(Boolean(n[niveau]) && !filtre.caches.has(niveau)));
      return b;
    }));
    for (const [url, b] of boutonsDePage) b.setAttribute('aria-pressed', String(filtre.page?.url === url));
    const quoi = filtre.page ? (filtre.page === horsPages ? horsPages.nom : `Page ${filtre.page.nom}`) : filtre.famille?.nom;
    choix.hidden = !quoi;
    choix.replaceChildren(...(quoi ? [`${quoi} : ${accord(gardes.length, 'correction')}. `, bouton('Tout revoir', () => { filtre.page = null; filtre.famille = null; afficher(); h2.focus({ preventScroll: true }); }, 'lien')] : []));
  };
  const choisir = (quoi, valeur) => {
    const autre = quoi === 'page' ? 'famille' : 'page';
    filtre[autre] = null;
    filtre[quoi] = (filtre[quoi]?.url || filtre[quoi]?.id) === (valeur.url || valeur.id) ? null : valeur;
    afficher();
    if (!filtre[quoi]) return;
    if (quoi === 'page' && copie && valeur !== horsPages) { copie.montrer(valeur); copie.noeud.scrollIntoView({ block: 'start' }); } else outils.scrollIntoView({ block: 'start' });
  };
  /** Depuis la page corrigée : ouvre la correction de cette faute, dans la liste. */
  const versLaCorrection = (regle) => {
    const trouver = () => liste.querySelector(`#constat-${CSS.escape(ControleSiteFr.ancre(regle))}`);
    if (!trouver()) { filtre.caches.clear(); filtre.famille = null; filtre.page = null; afficher(); }
    const li = trouver();
    li.firstChild.open = true;
    li.scrollIntoView({ block: 'start' });
    li.querySelector('summary').focus({ preventScroll: true });
  };

  const outils = el('div', 'outils-rapport', filtres, actions);
  let table = null;
  const marquesDe = (url) => problemes.flatMap((p) => endroitsDe(p).filter((e) => e.fichier === url).map((e) => ({ ...p, ligne: e.ligne })));
  const problemesDe = (url) => (url === horsPages.url ? ailleurs : problemes.filter((p) => !ailleurs.includes(p)).flatMap((p) => endroitsDe(p).filter((e) => e.fichier === url).slice(0, 1).map((e) => ({ ...p, ligne: e.ligne }))));
  const poids = (page) => { const n = compteDe(problemesDe(page.url)); return n.alerte * 1e4 + n.avertissement * 100 + n.info; };
  // La vraie page, corrigée : l'accueil s'il a une faute à sa ligne, sinon les plus en faute. Aucune ? L'accueil, propre.
  const montrables = pages.filter((p) => source(p.url));
  const aMontrer = montrables.filter((p) => marquesDe(p.url).some((m) => m.ligne && m.extrait)).sort((a, b) => (b === pages[0]) - (a === pages[0]) || poids(b) - poids(a)).slice(0, 6);
  if (montrables.length && !aMontrer.includes(montrables[0])) aMontrer.push(montrables[0]);
  const copie = (enLigne || local) && aMontrer.length > 0 && copieCorrigee({ fautesDe: (p) => marquesDe(p.url).filter((m) => m.ligne), source, local, versLaCorrection, feuille: ouvrirFeuille, sesPolices });
  if (pages.length > 1) {
    // L'accueil, puis les pages les plus en faute : ce sont elles que l'on voit sans déplier.
    const rangees = [...pages.slice(0, 1), ...pages.slice(1).map((p) => [p, poids(p)]).sort((a, b) => b[1] - a[1]).map(([p]) => p)];
    if (ailleurs.length) rangees.splice(compteDe(ailleurs).alerte ? 0 : 1, 0, horsPages);
    const [feuillets, suite] = planche(rangees, problemesDe, (page) => choisir('page', page), marquesDe);
    rangees.forEach((p, i) => boutonsDePage.set(p.url, feuillets.children[i].firstChild));
    table = el('div', 'table', tete, feuillets, suite, el('p', 'legende', 'Choisissez une page pour ne voir que ses corrections.'), copie && copie.noeud);
  } else if (copie) table = el('div', 'table', tete, copie.noeud);
  if (copie) copie.montrer(aMontrer[0], aMontrer.slice(1));
  const feuille = el('div', 'feuille', !table && tete);
  if (problemes.length) feuille.append(outils, choix, liste);
  else feuille.append(el('div', 'outils-rapport', actions));
  if (complement) feuille.append(complement);
  else if (pages.length > 1 || vus) {
    const point = el('section', 'point', el('h3', '', 'Point par point'), bilan(problemes, vus, (f) => choisir('famille', f), nonRelues));
    if (vus?.length) point.append(el('div', 'en-ordre', el('h4', '', 'En ordre'), el('ul', '', ...vus.map((v) => el('li', '', typo(v))))));
    feuille.append(point);
  }
  const signaler = el('a', 'uni', 'Signalez-la sur GitHub');
  signaler.href = `${DEPOT}/issues`;
  // Dans WordPress (base), l'administration n'est pas un endroit où demander quelque chose.
  if (!base) {
    const etoile = el('a', '', 'une étoile sur GitHub');
    etoile.href = DEPOT;
    feuille.append(el('p', 'etoile', 'L’outil vous a servi ? Il est gratuit et libre : ', etoile, ' aide d’autres personnes à le trouver.'));
  }
  feuille.append(el('p', 'fin discret', 'Une erreur de l’outil ? ', signaler, complement ? '.' : '. Les règles légales sont une aide à la relecture, pas un avis juridique.'));
  if (recommencer) feuille.append(el('p', 'recommencer', bouton(refaire, recommencer, 'bouton plein')));
  feuille.append(el('p', 'a-imprimer', `Relu avec controle-site-fr, outil gratuit et libre : ${new URL(SITE).host}`));
  afficher();
  return { noeud: el('div', 'cadre', table, feuille), titre: h2 };
}

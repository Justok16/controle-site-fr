// Page d'accueil : lance le contrôle, montre la lecture en cours, affiche le rapport.
/* global ControleSiteFr */
import { SERVICE } from '../../src/adresse.js';
import { accord, bouton, confirmer, el, lireAuFilDeLEau } from './communs/dom.js';
import { EXEMPLE } from './communs/exemple.js';
import { plancheEnCours } from './communs/planche.js';
import { fabriquerRapport } from './communs/rapport.js';
import { relirePageEnLigne } from './communs/relire-adresse.js';
import { creerReleve, fusionner, nomDePage } from './communs/relire-site.js';

const IGNORES = /(^|\/)(node_modules|\.git|\.github|\.vscode)\//;
const UTILES = /\.(html?|xml|txt|json|png|jpe?g|gif|webp|svg|avif|ico|pdf|css|js)$/i;
const FEUILLETS_MAX = 60;
const $ = (id) => document.getElementById(id);
const zone = $('resultat');
const annonce = $('annonce');
// L'outil complet pèse 360 Ko : il n'est chargé qu'au premier geste, pour que la page s'affiche sans attendre.
const { moteur: ADRESSE_MOTEUR } = document.currentScript.dataset;
let moteur = null;
const chargerMoteur = () => (moteur ||= new Promise((pret, rate) => {
  const s = document.createElement('script');
  s.src = ADRESSE_MOTEUR;
  s.onload = pret;
  s.onerror = () => { moteur = null; s.remove(); rate(Object.assign(new Error('L’outil n’a pas pu se charger. Vérifiez votre connexion, puis recommencez.'), { clair: true })); };
  document.head.append(s);
}));
for (const geste of ['pointerdown', 'focusin', 'dragenter']) document.addEventListener(geste, () => chargerMoteur().catch(() => {}), { once: true, passive: true });
let lecture = null; // la lecture en cours, pour pouvoir l'arrêter

/** Un rapport occupe toute la page : l'accueil se replie, seule reste l'adresse à relire. Une erreur, elle, laisse l'accueil en place. */
function montrer(noeud, cible = zone, replier = true) {
  document.body.classList.toggle('en-rapport', replier);
  zone.replaceChildren(noeud);
  zone.hidden = false;
  zone.scrollIntoView({ block: 'start' });
  cible.focus({ preventScroll: true });
}

function erreur(message) {
  const p = el('p', 'erreur', message);
  p.setAttribute('role', 'alert');
  montrer(el('div', 'cadre', p), zone, false);
}

function afficher(donnees) {
  const problemes = donnees.fusionnes ? donnees.problemes : fusionner(donnees.problemes);
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  const { noeud, titre } = fabriquerRapport({ ...donnees, problemes, total, recommencer });
  montrer(noeud, titre);
  annonce.textContent = `Rapport prêt. ${titre.textContent}.`;
}

function recommencer() {
  $('url').value = '';
  scrollTo({ top: 0 });
  $('url').focus({ preventScroll: true });
}

// --- Un site en ligne : le serveur va lire les pages, le contrôle se fait ici ---
async function demander(service, adresse) {
  const reponse = await fetch(`${SERVICE}api/${service}?url=${encodeURIComponent(adresse)}`);
  const donnees = await reponse.json();
  if (!reponse.ok) throw Object.assign(new Error(donnees.erreur || 'Impossible de lire cette page.'), { clair: true });
  return donnees;
}

function occuper(texte) {
  const b = $('lancer');
  b.disabled = Boolean(texte);
  b.textContent = texte || 'Relire le site';
}

/** Ce que l'on voit pendant la lecture : les feuillets se posent un à un sur la table. */
function ecranDeLecture(adresse, arreter) {
  const planche = plancheEnCours();
  const titre = el('h2', '', 'Lecture en cours');
  titre.tabIndex = -1;
  const etape = el('p', 'etape', `Je cherche ${adresse}.`);
  const stop = bouton('Arrêter ici', arreter, 'bouton');
  montrer(el('div', 'cadre', el('div', 'table', el('div', 'lecture-tete', el('div', '', titre, etape), stop), planche.liste)), titre);
  return { planche, dire: (t) => { etape.textContent = t; } };
}

async function relireSite(adresse) {
  lecture?.abort();
  const arret = new AbortController();
  lecture = arret;
  let releve = null;
  let limite = 25;
  let dernier = 0;
  const ecran = ecranDeLecture(adresse, () => arret.abort());
  annonce.textContent = 'Lecture du site en cours.';
  occuper('Lecture…');
  try {
    await chargerMoteur();
    releve = creerReleve(ControleSiteFr);
    await lireAuFilDeLEau(`${SERVICE}api/site?url=${encodeURIComponent(adresse)}`, async (e) => {
      const page = releve.recevoir(e);
      if (e.type === 'depart') limite = e.limite;
      if (e.type === 'erreur') throw Object.assign(new Error(e.message), { clair: true });
      if (page) {
        ecran.planche.attendre(Math.min(limite, e.connues));
        ecran.planche.poser(page, page.problemes);
        ecran.dire(`Page ${releve.pages.length} : ${page.nom}`);
        // Laisse le navigateur dessiner entre deux pages.
        if (Date.now() - dernier > 30) { await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); dernier = Date.now(); }
      }
      if (e.type === 'liens') ecran.dire(`${accord(e.verifies, 'lien vérifié', 'liens vérifiés')} sur ${e.total}, vers ce site et vers les autres.`);
      if (e.type === 'constat' && e.code) ecran.dire(`Lien cassé : ${nomDePage(e.adresse)}`);
    }, arret.signal);
  } catch (e) {
    if (lecture !== arret) return; // une autre lecture a pris la place
    if (!releve?.pages.length || (e.name !== 'AbortError' && !e.clair && releve.pages.length < 2)) {
      erreur(e.name === 'AbortError' ? 'Lecture arrêtée avant la première page.' : e.clair ? e.message : 'Impossible de lire ce site pour le moment. Réessayez dans un instant.');
      return;
    }
    // Arrêt demandé ou coupure : on montre ce qui a été lu.
  } finally {
    if (lecture === arret) { lecture = null; occuper(''); }
  }
  const { sources, fin, ...rapport } = releve.rapport();
  const partage = adressePartagee(adresse);
  afficher({ ...rapport, fusionnes: true, vus: fin ? rapport.vus : null, enLigne: true, partage, source: (f) => sources[f] || '' });
}

async function relireUnePage(adresse) {
  occuper('Lecture…');
  try {
    await chargerMoteur();
    const { sources, ...rapport } = await relirePageEnLigne(adresse, (a) => demander('page', a), ControleSiteFr, (page) => demander('liens', page.url));
    afficher({ ...rapport, enLigne: true, partage: adressePartagee(adresse, true), source: (f) => sources[f] || '' });
  } catch (e) {
    erreur(e.clair ? e.message : 'Impossible de lire cette page pour le moment. Réessayez dans un instant.');
  } finally {
    occuper('');
  }
}

/** Le lien à partager refait le contrôle : rien n'est gardé de ce rapport. */
function adressePartagee(adresse, unePage) {
  const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}${unePage ? '&page=1' : ''}`;
  history.replaceState(null, '', partage);
  return partage;
}

function relireAdresse(adresse, unePage) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de votre site, par exemple www.mon-site.fr');
  return unePage ? relireUnePage(adresse) : relireSite(adresse);
}
$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); relireAdresse($('url').value.trim(), $('une-page').checked); });

// --- Un dossier du site, choisi ou glissé : rien ne quitte l'ordinateur ---
function sansRacine(fichiers) { // « mon-site/index.html » → « index.html »
  const premiers = new Set(fichiers.map((f) => f.chemin.split('/')[0]));
  if (premiers.size === 1 && fichiers.every((f) => f.chemin.includes('/'))) for (const f of fichiers) f.chemin = f.chemin.slice(f.chemin.indexOf('/') + 1);
  return fichiers;
}
/** Texte d'un fichier du dossier, décodé une seule fois, et seulement si le rapport le cite. */
function sourceDe(fichiers) {
  const octets = new Map(fichiers.map((f) => [f.chemin, f.octets]));
  const lus = new Map();
  return (nom) => {
    if (!lus.has(nom)) lus.set(nom, octets.has(nom) ? new TextDecoder().decode(octets.get(nom)) : '');
    return lus.get(nom);
  };
}
async function rapportDeDossier(fichiers, autres) {
  await chargerMoteur();
  const { problemes, pages } = ControleSiteFr.controlerFichiers(fichiers);
  const source = sourceDe(fichiers);
  // Les feuillets des pages les plus en faute d'abord, s'il y en a trop pour la table.
  const fautes = new Map();
  for (const p of problemes) fautes.set(p.fichier, (fautes.get(p.fichier) || 0) + (p.niveau === 'alerte' ? 100 : 1));
  const choisies = pages.length <= FEUILLETS_MAX ? pages : new Set([...pages].sort((a, b) => (fautes.get(b) || 0) - (fautes.get(a) || 0)).slice(0, FEUILLETS_MAX));
  const rang = (chemin) => chemin.split('/').length * 2 - (/(^|\/)index\.html?$/i.test(chemin) ? 1 : 0);
  const feuillets = [...choisies].sort((a, b) => rang(a) - rang(b) || a.localeCompare(b, 'fr')).map((chemin) => ({ url: chemin, nom: chemin, ...ControleSiteFr.resumer(source(chemin)) }));
  const note = `${accord(pages.length, 'page relue', 'pages relues')}${feuillets.length < pages.length ? `, dont les ${FEUILLETS_MAX} plus en faute sur la planche` : ''}.`;
  afficher({ problemes, pages: feuillets, note, source, ...autres });
}
async function relireDossier(entrees) {
  try {
    const gardes = entrees.filter((e) => !IGNORES.test(`/${e.chemin}`) && UTILES.test(e.chemin));
    if (!gardes.some((e) => /\.html?$/i.test(e.chemin))) return erreur('Aucune page HTML dans ce dossier. Choisissez le dossier qui contient index.html.');
    await rapportDeDossier(sansRacine(await Promise.all(gardes.map(async (e) => ({ chemin: e.chemin, octets: new Uint8Array(await e.fichier.arrayBuffer()) })))));
  } catch (e) {
    erreur(`Le contrôle a échoué : ${e.message}`);
  }
}
// Attribut absent de la norme HTML : posé ici, la page reste valide pour le validateur du W3C.
$('dossier').webkitdirectory = true;
$('choisir').addEventListener('click', () => $('dossier').click());
$('dossier').addEventListener('change', (ev) => {
  relireDossier([...ev.target.files].map((f) => ({ chemin: f.webkitRelativePath || f.name, fichier: f })));
  ev.target.value = '';
});
const depot = $('zone');
const lire = (entree, chemin, sortie) => new Promise((ok) => {
  if (entree.isFile) entree.file((f) => { sortie.push({ chemin: chemin + entree.name, fichier: f }); ok(); }, ok);
  else if (entree.isDirectory) {
    const lecteur = entree.createReader();
    const suite = () => lecteur.readEntries(async (lot) => {
      if (!lot.length) return ok();
      await Promise.all(lot.map((e) => lire(e, `${chemin}${entree.name}/`, sortie)));
      suite();
    }, ok);
    suite();
  } else ok();
});
for (const nom of ['dragenter', 'dragover']) depot.addEventListener(nom, (ev) => { ev.preventDefault(); depot.classList.add('depot'); });
for (const nom of ['dragleave', 'drop']) depot.addEventListener(nom, (ev) => { ev.preventDefault(); depot.classList.remove('depot'); });
depot.addEventListener('drop', async (ev) => {
  const entrees = [...ev.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  const sortie = [];
  await Promise.all(entrees.map((e) => lire(e, '', sortie)));
  if (sortie.length) relireDossier(sortie);
});

// --- Du code collé ---
$('montrer-code').addEventListener('click', () => {
  $('zone-code').hidden = false;
  $('zone-code').scrollIntoView({ block: 'center' });
  $('html').focus({ preventScroll: true });
});
$('coller').addEventListener('click', async () => {
  if (!$('html').value.trim()) return erreur('Collez d’abord le code HTML de la page.');
  const code = $('html').value;
  try { await chargerMoteur(); afficher({ problemes: ControleSiteFr.controlerTexte(code).problemes, note: 'Code collé.', source: () => code }); } catch (e) { erreur(`Le contrôle a échoué : ${e.message}`); }
});
$('corriger').addEventListener('click', async () => {
  const texte = $('html');
  if (!texte.value.trim()) return erreur('Collez d’abord le code HTML de la page.');
  try { await chargerMoteur(); } catch (e) { return erreur(e.message); }
  const { html, corrections } = ControleSiteFr.corrigerHtml(texte.value);
  texte.value = html;
  $('corrige').hidden = false;
  $('corrige').textContent = corrections ? `${accord(corrections, 'texte')} ${corrections > 1 ? 'corrigés' : 'corrigé'}. Le code corrigé a remplacé l’ancien : copiez-le dans votre fichier.` : 'Rien à corriger, ou la page n’est pas en français.';
  $('copier').hidden = !corrections;
});
$('copier').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('html').value); confirmer($('copier'), 'Copié'); } catch { $('html').select(); confirmer($('copier'), 'Sélectionné : faites Ctrl+C'); }
});

// --- L'exemple : le petit site de la Menuiserie Durand, relu pour de vrai ---
for (const b of [$('exemple'), ...document.querySelectorAll('[data-exemple]')]) b.addEventListener('click', () => {
  const encodeur = new TextEncoder();
  rapportDeDossier(Object.entries(EXEMPLE).map(([chemin, texte]) => ({ chemin, octets: encodeur.encode(texte) })), { titre: 'Exemple : le site de la Menuiserie Durand' }).catch((e) => erreur(e.message));
});

// --- Lien partagé : /?url=www.mon-site.fr, ou &page=1 pour une seule page ---
const parametres = new URLSearchParams(location.search);
if (parametres.get('url')) {
  $('url').value = parametres.get('url').slice(0, 2000);
  $('une-page').checked = parametres.get('page') === '1';
  relireAdresse($('url').value.trim(), $('une-page').checked);
}

// Le crayon attend que la feuille soit à l'écran : sur téléphone, elle est plus bas que le formulaire.
for (const scene of document.querySelectorAll('.epreuve, .etal')) {
  if (!('IntersectionObserver' in window)) { scene.classList.add('vue'); continue; }
  const guet = new IntersectionObserver((vus) => { if (vus.some((v) => v.isIntersecting)) { scene.classList.add('vue'); guet.disconnect(); } }, { threshold: 0.35 });
  guet.observe(scene);
}

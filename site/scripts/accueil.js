// Page d'accueil : lance le contrôle et affiche le rapport.
/* global ControleSiteFr */
import { rapportEnTexte } from './communs/rapport-texte.js';
import { passage, proposition, insecables, raccourcir } from './communs/passage.js';
import { relirePageEnLigne, regrouper, verdict as enPhrase } from './communs/relire-adresse.js';
import { morceaux } from './communs/texte.js';

const NOMS = { alerte: 'Alerte', avertissement: 'Attention', info: 'Conseil' };
const PLURIELS = { alerte: ['alerte', 'alertes'], avertissement: ['à vérifier', 'à vérifier'], info: ['conseil', 'conseils'] };
const IGNORES = /(^|\/)(node_modules|\.git|\.github|\.vscode)\//;
const UTILES = /\.(html?|xml|txt|json|png|jpe?g|gif|webp|svg|avif|ico|pdf|css|js)$/i;
const $ = (id) => document.getElementById(id);
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined && texte !== null) e.textContent = texte; return e; };
const accord = (n, [un, plusieurs]) => `${n} ${n > 1 ? plusieurs : un}`;
const pluriel = (n, mot) => accord(n, [mot, `${mot}s`]);
const typo = (t) => ControleSiteFr.corrigerTexte(t);
/** Élément rempli d'un texte des règles : la prose est bien ponctuée, le code reste tel quel. */
const prose = (nom, classe, texte) => { const e = el(nom, classe); e.append(...morceaux(texte).map((m) => (m.code ? el('code', '', m.texte) : typo(m.texte)))); return e; };
const zone = $('resultat');

function montrer(noeud) {
  zone.replaceChildren(noeud);
  zone.hidden = false;
  zone.scrollIntoView({ block: 'start' });
  zone.focus({ preventScroll: true });
}

function erreur(message) {
  const cadre = el('div', 'cadre');
  const p = el('p', 'erreur', message);
  p.setAttribute('role', 'alert');
  cadre.append(p);
  montrer(cadre);
}

/** Un morceau d'épreuve : la faute soulignée au crayon rouge, ou la correction, avec ses espaces insécables visibles. */
function epreuveDe({ avant, faute, apres }, sorte, nom) {
  const ligne = el('p', `epreuve-ligne ${sorte}`);
  if (nom) ligne.append(el('span', 'epreuve-nom', nom));
  const code = el('code');
  const marque = el('mark');
  marque.append(...insecables(raccourcir(faute)).map((m) => (m.insecable ? el('span', 'insecable', m.texte) : m.texte)));
  code.append(avant, marque, apres);
  ligne.append(code);
  return ligne;
}

function occurrence(p, source, plusieursFichiers, sansMessage) {
  const li = el('li');
  // Un oubli (« pas de description ») n'a pas d'endroit : « ligne 1 » n'aiderait personne.
  const oubli = !p.extrait && (p.ligne ?? 1) === 1;
  const ou = [plusieursFichiers ? p.fichier : '', oubli ? (plusieursFichiers ? '' : 'toute la page') : `ligne ${p.ligne}`].filter(Boolean).join(', ');
  const quoi = el('div');
  if (!sansMessage) quoi.append(el('p', '', typo(p.message)));
  const vu = passage(source(p.fichier), p.ligne, p.extrait);
  const mieux = p.extrait && proposition(p.regle, vu ? vu.faute : p.extrait, ControleSiteFr.corrigerTexte);
  if (mieux) quoi.append(epreuveDe(mieux.ecrit, 'faute', 'Écrit'), epreuveDe(mieux.propose, 'mieux', 'À écrire'));
  else if (vu) quoi.append(epreuveDe(vu, 'faute'));
  else if (p.extrait) quoi.append(epreuveDe({ avant: '', faute: p.extrait, apres: '' }, 'faute'));
  li.append(el('span', 'ou', ou), quoi);
  return li;
}

function constat({ regle, niveau, liste }, source, plusieursFichiers) {
  const fiche = ControleSiteFr.CATALOGUE[regle];
  const [pourquoi, corriger] = ControleSiteFr.EXPLICATIONS[regle] || [];
  const li = el('li', `constat ${niveau}`);
  li.dataset.niveau = niveau;
  li.append(el('span', 'niveau', NOMS[niveau]));
  const corps = el('div');
  const titre = prose('h3', '', (fiche?.fr || liste[0].message).replace(/\.$/, ''));
  if (liste.length > 1) titre.append(' ', el('span', 'fois', `${liste.length} fois`));
  corps.append(titre);
  if (pourquoi) corps.append(prose('p', '', pourquoi));
  if (corriger) corps.append(prose('p', 'corriger', corriger));
  // Le même message répété à chaque ligne n'apprend rien : on montre alors seulement l'endroit et le passage.
  // Une faute de typographie montre déjà sa correction : son message n'ajoute rien non plus.
  const classe = `occurrences${plusieursFichiers ? ' fichiers' : ''}`;
  const repete = liste.every((p) => p.extrait && (p.message === liste[0].message || regle.startsWith('typo/')));
  const ul = el('ul', classe);
  for (const p of liste.slice(0, 3)) ul.append(occurrence(p, source, plusieursFichiers, repete));
  corps.append(ul);
  if (liste.length > 3) {
    const reste = el('details');
    reste.append(el('summary', '', liste.length === 4 ? 'Voir le dernier' : `Voir les ${liste.length - 3} autres`));
    // Les suivants ne sont fabriqués qu'à l'ouverture : un gros rapport s'affiche tout de suite.
    reste.addEventListener('toggle', () => {
      const suite = el('ul', classe);
      for (const p of liste.slice(3, 200)) suite.append(occurrence(p, source, plusieursFichiers, repete));
      reste.append(suite);
      if (liste.length > 200) reste.append(el('p', 'discret', `Seuls les 200 premiers sont affichés, sur ${liste.length}.`));
    }, { once: true });
    corps.append(reste);
  }
  const lien = el('a', '', 'La règle en détail');
  lien.href = `regles.html#${ControleSiteFr.ancre(regle)}`;
  const p = el('p', 'discret');
  p.append(lien);
  if (fiche?.ref) p.append(`. ${fiche.ref.replace(' — ', ', critère ')}.`);
  corps.append(p);
  li.append(corps);
  return li;
}

function boutonAction(texte, action) {
  const b = el('button', '', texte);
  b.type = 'button';
  b.addEventListener('click', () => action(b));
  return b;
}
const confirmer = (b, texte) => { const avant = b.dataset.nom || b.textContent; b.dataset.nom = avant; b.textContent = texte; setTimeout(() => { b.textContent = avant; }, 1800); };

function afficher({ total, problemes, pages, note, titre, partage, source = () => '' }) {
  const cadre = el('div', 'cadre');
  const feuille = el('div', 'feuille');
  const tete = el('div', 'rapport-tete');
  const gauche = el('div');
  const verdict = enPhrase(total, Boolean(partage));
  gauche.append(el('h2', '', typo(verdict)), el('p', 'discret', `${titre || accord(pages.length, ['page relue', 'pages relues'])}. ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`));
  if (note) gauche.append(el('p', 'discret', note));
  const mot = el('p', 'main', total.alerte > 4 ? 'À revoir' : total.alerte ? 'Presque prêt' : total.avertissement ? 'Bien, à soigner' : 'Très bien !');
  mot.setAttribute('aria-hidden', 'true');
  tete.append(gauche, mot);
  feuille.append(tete);

  const groupes = regrouper(problemes);
  if (groupes.length) {
    const barre = el('div', 'outils-rapport');
    const filtres = el('div', 'filtres');
    filtres.setAttribute('role', 'group');
    filtres.setAttribute('aria-label', 'Afficher ou masquer');
    const liste = el('ul', 'constats');
    const plusieurs = new Set(problemes.map((p) => p.fichier)).size > 1;
    liste.append(...groupes.map((g) => constat(g, source, plusieurs)));
    for (const niveau of ['alerte', 'avertissement', 'info']) {
      const b = el('button', `f-${niveau}`, accord(total[niveau], PLURIELS[niveau]));
      b.type = 'button';
      b.disabled = !total[niveau];
      b.setAttribute('aria-pressed', String(Boolean(total[niveau])));
      b.addEventListener('click', () => {
        const actif = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(actif));
        for (const li of liste.children) if (li.dataset.niveau === niveau) li.hidden = !actif;
      });
      filtres.append(b);
    }
    const texte = () => rapportEnTexte({ verdict: typo(verdict), titre, groupes, noms: NOMS, catalogue: ControleSiteFr.CATALOGUE, explications: ControleSiteFr.EXPLICATIONS });
    const actions = el('div', 'actions');
    actions.append(
      boutonAction('Copier', async (b) => { try { await navigator.clipboard.writeText(texte()); confirmer(b, 'Copié'); } catch { confirmer(b, 'Copie impossible'); } }),
      boutonAction('Télécharger', () => {
        const a = el('a');
        a.href = URL.createObjectURL(new Blob([texte()], { type: 'text/markdown;charset=utf-8' }));
        a.download = 'rapport-controle-site-fr.md';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }),
      boutonAction('Imprimer', () => window.print()),
    );
    if (partage) actions.append(boutonAction('Copier le lien', async (b) => { try { await navigator.clipboard.writeText(partage); confirmer(b, 'Lien copié'); } catch { confirmer(b, 'Copie impossible'); } }));
    barre.append(filtres, actions);
    feuille.append(barre, liste);
  }
  const fin = el('p', 'fin discret', 'Une erreur de l’outil ? ');
  const signaler = el('a', '', 'Signalez-la sur GitHub');
  signaler.href = 'https://github.com/Justok16/controle-site-fr/issues';
  fin.append(signaler, '. Les règles légales sont une aide à la relecture, pas un avis juridique.');
  feuille.append(fin);
  cadre.append(feuille);
  montrer(cadre);
}

// --- Une page déjà en ligne : le serveur va la lire, le contrôle se fait ici ---
async function demander(service, adresse) {
  const reponse = await fetch(`/api/${service}?url=${encodeURIComponent(adresse)}`);
  const donnees = await reponse.json();
  if (!reponse.ok) throw Object.assign(new Error(donnees.erreur || 'Impossible de lire cette page.'), { clair: true });
  return donnees;
}

const lirePage = (adresse) => demander('page', adresse);
const verifierLiens = (page) => demander('liens', page.url);

async function relireAdresse(adresse) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de la page, par exemple www.mon-site.fr');
  const bouton = $('lancer');
  bouton.disabled = true;
  bouton.textContent = 'Lecture…';
  try {
    const { sources, url, ...rapport } = await relirePageEnLigne(adresse, lirePage, ControleSiteFr, verifierLiens);
    const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
    history.replaceState(null, '', partage);
    afficher({ ...rapport, pages: [url], partage, source: (f) => sources[f] || '' });
  } catch (e) {
    erreur(e.clair ? e.message : 'Impossible de lire cette page pour le moment. Réessayez dans un instant.');
  } finally {
    bouton.disabled = false;
    bouton.textContent = 'Relire la page';
  }
}
$('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); relireAdresse($('url').value.trim()); });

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
async function relireDossier(entrees) {
  try {
    const gardes = entrees.filter((e) => !IGNORES.test(`/${e.chemin}`) && UTILES.test(e.chemin));
    if (!gardes.some((e) => /\.html?$/i.test(e.chemin))) return erreur('Aucune page HTML dans ce dossier. Choisissez le dossier qui contient index.html.');
    const fichiers = sansRacine(await Promise.all(gardes.map(async (e) => ({ chemin: e.chemin, octets: new Uint8Array(await e.fichier.arrayBuffer()) }))));
    afficher({ ...ControleSiteFr.controlerFichiers(fichiers), source: sourceDe(fichiers) });
  } catch (e) {
    erreur(`Le contrôle a échoué : ${e.message}`);
  }
}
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
$('coller').addEventListener('click', () => {
  if (!$('html').value.trim()) return erreur('Collez d’abord le code HTML de la page.');
  const code = $('html').value;
  try { afficher({ ...ControleSiteFr.controlerTexte(code), source: () => code }); } catch (e) { erreur(`Le contrôle a échoué : ${e.message}`); }
});
$('corriger').addEventListener('click', () => {
  const texte = $('html');
  if (!texte.value.trim()) return erreur('Collez d’abord le code HTML de la page.');
  const { html, corrections } = ControleSiteFr.corrigerHtml(texte.value);
  texte.value = html;
  $('corrige').hidden = false;
  $('corrige').textContent = corrections ? `${pluriel(corrections, 'texte')} ${corrections > 1 ? 'corrigés' : 'corrigé'}. Le code corrigé a remplacé l’ancien : copiez-le dans votre fichier.` : 'Rien à corriger, ou la page n’est pas en français.';
  $('copier').hidden = !corrections;
});
$('copier').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('html').value); confirmer($('copier'), 'Copié'); } catch { $('html').select(); confirmer($('copier'), 'Sélectionné : faites Ctrl+C'); }
});

// --- L'exemple : la page dessinée à droite du titre, relue pour de vrai ---
const EXEMPLE = {
  'index.html': '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Menuiserie Durand, fenêtres et escaliers sur mesure</title>\n</head>\n<body>\n<h1>Fenêtres, portes et escaliers sur mesure</h1>\n<img src="escalier.jpg">\n<p>Devis gratuit!</p>\n<p>Tél. 05 45 00 00 00</p>\n<p>Lorem ipsum dolor sit amet</p>\n<a href="tarifs.html">Nos tarifs</a>\n<p>SIRET : 123 456 789 00011</p>\n<p>© Menuiserie Durand</p>\n</body>\n</html>\n',
  'robots.txt': 'User-agent: *\nDisallow: /\n',
};
$('exemple').addEventListener('click', () => {
  const encodeur = new TextEncoder();
  afficher({ ...ControleSiteFr.controlerFichiers(Object.entries(EXEMPLE).map(([chemin, texte]) => ({ chemin, octets: encodeur.encode(texte) }))), titre: 'Exemple : le site de la Menuiserie Durand', source: (f) => EXEMPLE[f] || '' });
});

// --- Lien partagé : /?url=www.mon-site.fr ---
const demande = new URLSearchParams(location.search).get('url');
if (demande) {
  $('url').value = demande.slice(0, 2000);
  relireAdresse($('url').value.trim());
}

// Le crayon attend que la feuille soit à l'écran : sur téléphone, elle est plus bas que le formulaire.
const epreuve = document.querySelector('.epreuve');
if ('IntersectionObserver' in window) {
  const guet = new IntersectionObserver((vus) => { if (vus.some((v) => v.isIntersecting)) { epreuve.classList.add('vue'); guet.disconnect(); } }, { threshold: 0.35 });
  guet.observe(epreuve);
} else epreuve.classList.add('vue');

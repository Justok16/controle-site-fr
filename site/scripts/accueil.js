// Page d'accueil : lance le contrôle et affiche le rapport.
/* global ControleSiteFr */
import { rapportEnTexte } from './communs/rapport-texte.js';
import { morceaux } from './communs/texte.js';

const NOMS = { alerte: 'Alerte', avertissement: 'Attention', info: 'Conseil' };
const PLURIELS = { alerte: ['alerte', 'alertes'], avertissement: ['point d’attention', 'points d’attention'], info: ['conseil', 'conseils'] };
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

/** Regroupe les problèmes par règle : les plus graves d'abord, puis les plus fréquents. */
function regrouper(problemes) {
  const groupes = new Map();
  for (const p of problemes) {
    if (!groupes.has(p.regle)) groupes.set(p.regle, { regle: p.regle, niveau: p.niveau, liste: [] });
    groupes.get(p.regle).liste.push(p);
  }
  const rang = { alerte: 0, avertissement: 1, info: 2 };
  return [...groupes.values()].sort((a, b) => rang[a.niveau] - rang[b.niveau] || b.liste.length - a.liste.length);
}

function occurrence(p, plusieursFichiers, sansMessage) {
  const li = el('li');
  const ou = [plusieursFichiers ? p.fichier : '', p.ligne ? `ligne ${p.ligne}` : ''].filter(Boolean).join(', ');
  const quoi = el('span', '', sansMessage ? '' : p.message);
  if (p.extrait) quoi.append(el('code', '', p.extrait));
  li.append(el('span', 'ou', ou || p.fichier), quoi);
  return li;
}

function constat({ regle, niveau, liste }, plusieursFichiers) {
  const fiche = ControleSiteFr.CATALOGUE[regle];
  const [pourquoi, corriger] = ControleSiteFr.EXPLICATIONS[regle] || [];
  const li = el('li', `constat ${niveau}`);
  li.dataset.niveau = niveau;
  li.append(el('span', 'niveau', NOMS[niveau]));
  const corps = el('div');
  corps.append(prose('h3', '', (fiche?.fr || liste[0].message).replace(/\.$/, '')));
  if (pourquoi) corps.append(prose('p', '', pourquoi));
  if (corriger) corps.append(prose('p', 'corriger', corriger));
  // Le même message répété à chaque ligne n'apprend rien : on montre alors seulement l'endroit et l'extrait.
  const repete = liste.every((p) => p.extrait && p.message === liste[0].message);
  const ul = el('ul', 'occurrences');
  for (const p of liste.slice(0, 3)) ul.append(occurrence(p, plusieursFichiers, repete));
  corps.append(ul);
  if (liste.length > 3) {
    const reste = el('details');
    reste.append(el('summary', '', `Voir les ${liste.length - 3} autres`));
    const suite = el('ul', 'occurrences');
    for (const p of liste.slice(3, 200)) suite.append(occurrence(p, plusieursFichiers, repete));
    reste.append(suite);
    if (liste.length > 200) reste.append(el('p', 'discret', `Seuls les 200 premiers sont affichés, sur ${liste.length}.`));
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

function afficher({ total, problemes, pages, note, titre, partage }) {
  const cadre = el('div', 'cadre');
  const feuille = el('div', 'feuille');
  const tete = el('div', 'rapport-tete');
  const gauche = el('div');
  const verdict = total.alerte ? `${accord(total.alerte, ['alerte à corriger', 'alertes à corriger'])} avant la mise en ligne` : total.avertissement ? `Aucune alerte, ${accord(total.avertissement, PLURIELS.avertissement)}` : 'Aucune alerte : le site peut être mis en ligne';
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
    liste.append(...groupes.map((g) => constat(g, plusieurs)));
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
async function lirePage(adresse) {
  const reponse = await fetch(`/api/page?url=${encodeURIComponent(adresse)}`);
  const donnees = await reponse.json();
  if (!reponse.ok) throw Object.assign(new Error(donnees.erreur || 'Impossible de lire cette page.'), { clair: true });
  return donnees;
}

async function relireAdresse(adresse) {
  if (!adresse) return erreur('Écrivez d’abord l’adresse de la page, par exemple www.mon-site.fr');
  const bouton = $('lancer');
  bouton.disabled = true;
  bouton.textContent = 'Lecture…';
  try {
    const donnees = await lirePage(adresse);
    const { problemes } = ControleSiteFr.controlerTexte(donnees.html, { fichier: donnees.url });
    for (const p of problemes) p.fichier = donnees.url;
    const ligne = donnees.robots ? ControleSiteFr.robotsBloqueTout(donnees.robots) : 0;
    if (ligne) problemes.push({ fichier: 'robots.txt', regle: 'referencement/robots-bloque-tout', niveau: 'alerte', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /' });

    let note = 'Les liens cassés et les fichiers d’images se vérifient avec le dossier complet du site.';
    const mentions = ControleSiteFr.lienMentions(donnees.html, donnees.url);
    const memePage = mentions && mentions.split('#')[0] === donnees.url.split('#')[0];
    if (!mentions) {
      problemes.push(...ControleSiteFr.controlerMentions(donnees.html, null).filter((p) => p.regle === 'legal/mentions-legales').map((p) => ({ ...p, fichier: donnees.url, message: 'Aucun lien « Mentions légales » dans le code de cette page. Un menu ajouté par un script peut échapper à l’outil.' })));
    } else if (memePage) {
      problemes.push(...ControleSiteFr.controlerMentions(donnees.html, donnees.html).map((p) => ({ ...p, fichier: donnees.url })));
    } else {
      try {
        const page = await lirePage(mentions);
        problemes.push(...ControleSiteFr.controlerMentions(donnees.html, page.html).map((p) => ({ ...p, fichier: page.url })));
        note = `La page de mentions légales a été relue aussi. ${note}`;
      } catch (e) {
        note = `La page de mentions légales n’a pas pu être lue (${e.message.replace(/\.$/, '').toLowerCase()}). ${note}`;
      }
    }
    const total = { alerte: 0, avertissement: 0, info: 0 };
    for (const p of problemes) total[p.niveau]++;
    const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
    history.replaceState(null, '', partage);
    afficher({ total, problemes, pages: [donnees.url], note, titre: donnees.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), partage });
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
async function relireDossier(entrees) {
  try {
    const gardes = entrees.filter((e) => !IGNORES.test(`/${e.chemin}`) && UTILES.test(e.chemin));
    if (!gardes.some((e) => /\.html?$/i.test(e.chemin))) return erreur('Aucune page HTML dans ce dossier. Choisissez le dossier qui contient index.html.');
    const fichiers = sansRacine(await Promise.all(gardes.map(async (e) => ({ chemin: e.chemin, octets: new Uint8Array(await e.fichier.arrayBuffer()) }))));
    afficher(ControleSiteFr.controlerFichiers(fichiers));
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
  try { afficher(ControleSiteFr.controlerTexte($('html').value)); } catch (e) { erreur(`Le contrôle a échoué : ${e.message}`); }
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
  afficher({ ...ControleSiteFr.controlerFichiers(Object.entries(EXEMPLE).map(([chemin, texte]) => ({ chemin, octets: encodeur.encode(texte) }))), titre: 'Exemple : le site de la Menuiserie Durand' });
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

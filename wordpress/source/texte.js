// Relit un texte pendant qu'il s'écrit dans l'éditeur de WordPress. Seulement ce qui dépend de lui : ni le thème, ni le menu, ni le reste du site.
// Sans navigateur ni WordPress : testé avec Node.
import { controlerHtml } from '../../src/index.js';
import { lirePage } from '../../src/page.js';
import { corrigerContenu, corrigerTitre } from './contenu.js';

/** Ce que l'on cherche dans un texte, et comment le corriger dans l'éditeur : là, personne n'écrit de balises. */
export const CONSIGNES = {
  'brouillon/texte-oublie': 'Un texte provisoire est resté. Écrivez le vrai, ou supprimez le bloc.',
  'brouillon/lien-exemple': 'Ce lien mène à une adresse d’exemple. Donnez-lui la vraie.',
  'liens/vide': 'Le visiteur clique et rien ne se passe. Donnez une vraie adresse à ce lien, ou retirez-le.',
  'liens/sans-nom': 'Ce lien n’a ni texte ni description : personne ne sait où il mène.',
  'liens/texte-vague': 'Dites où mène le lien : « Voir nos tarifs » plutôt que « cliquez ici ». Google et les lecteurs d’écran lisent ces mots-là.',
  'liens/http': 'L’adresse commence par http://. Essayez-la en https:// : presque tous les sites y répondent.',
  'liens/telephone': 'Le numéro du lien est mal écrit : l’appel ne partira pas. Forme attendue : tel:+33 suivi de neuf chiffres.',
  'liens/courriel': 'L’adresse de courriel du lien est mal écrite : le message ne partira pas.',
  'telephone/non-cliquable': 'Sur un téléphone, il faudrait recopier ce numéro. Sélectionnez-le, ajoutez un lien et écrivez tel: suivi du numéro.',
  'images/alt-absent': 'Dites en quelques mots ce que montre l’image, dans son « Texte alternatif ».',
  'images/alt-inutile': 'La description de l’image est un nom de fichier, ou un mot qui ne dit rien. Dites ce qu’elle montre.',
  'images/alt-vide-dans-lien': 'Cette image est un lien, et rien ne dit où il mène. Écrivez-le dans son « Texte alternatif ».',
  'images/src-vide': 'Ce bloc n’a plus d’image. Choisissez-en une, ou supprimez-le.',
  'images/sans-description': 'Aucune description : une personne aveugle ne saura pas que cette image existe. Si elle décore seulement la page, c’est très bien ainsi.',
  'accessibilite/titre-saute': 'Un niveau de titre est sauté. Après un titre H2, le suivant est un H2 ou un H3.',
  'accessibilite/bouton-sans-nom': 'Ce bouton n’a pas de texte : personne ne sait à quoi il sert.',
  'accessibilite/cadre-sans-titre': 'Ce contenu intégré n’a pas de titre : on ne sait pas ce qu’il contient.',
  'page/h1-multiple': 'Le titre de la page est déjà le grand titre (H1). Passez celui-ci en H2.',
  'legal/article-perime': 'Cet article de loi a été remplacé en 2024 : pour l’éditeur d’un site, c’est maintenant l’article 1-1.',
  'legal/numero-invalide': 'La clé de contrôle ne correspond pas : il y a sans doute une faute de frappe dans ce SIREN ou ce SIRET.',
  'typo/espace-avant-ponctuation': 'Une espace manque avant ce signe.',
  'typo/espace-apres-guillemet': 'Une espace manque après le guillemet.',
  'typo/espace-insecable': 'Avec une espace ordinaire, le signe peut se retrouver seul au début d’une ligne.',
  'typo/guillemets-droits': 'En français, les guillemets s’écrivent « ainsi ».',
  'typo/points-de-suspension': 'Le signe … remplace les trois points : ils ne seront jamais coupés en fin de ligne.',
};
const TETE = '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Texte</title></head><body><h1>';
const enTexte = (t) => t.replace(/<[^>]*>/g, '').replace(/&(?!#?\w+;)/g, '&amp;').replace(/</g, '&lt;').replace(/[ \t\r\n]+/g, ' ');
const ORDRE = { alerte: 0, avertissement: 1, info: 2 };

/**
 * titre : celui de la page, contenu : ses blocs, tels que WordPress les enregistre.
 * Rend { points: [{ regle, niveau, extrait, position }], passages } : passages dit ce que la correction de la typographie changerait ; ces fautes-là ne sont plus dans points.
 * position : où est la faute dans le contenu, -1 pour le titre.
 */
export function relireTexte({ titre, contenu }) {
  const debuts = [0];
  for (let i = contenu.indexOf('\n'); i >= 0; i = contenu.indexOf('\n', i + 1)) debuts.push(i + 1);
  const corrige = corrigerContenu(contenu);
  const titreCorrige = corrigerTitre(titre);
  // Ce que la correction ne saura pas faire reste à montrer : on relit donc le texte déjà corrigé. Il a les mêmes lignes.
  const points = [];
  for (const p of controlerHtml(`${TETE}${enTexte(titreCorrige)}</h1>\n${corrige.contenu}\n</body></html>`)) {
    if (!(p.regle in CONSIGNES)) continue;
    points.push({ regle: p.regle, niveau: p.niveau, extrait: p.extrait || '', position: p.ligne < 2 ? -1 : debuts[p.ligne - 2] ?? 0 });
  }
  const page = lirePage(contenu);
  for (const image of page.tous('img[alt=""]')) {
    if (image.closest('a') || image.getAttribute('role') || image.getAttribute('aria-hidden')) continue; // dans un lien : déjà dit
    points.push({ regle: 'images/sans-description', niveau: 'info', extrait: lisible((image.getAttribute('src') || '').split(/[?#]/)[0].split('/').at(-1)), position: image.range[0] });
  }
  points.sort((a, b) => ORDRE[a.niveau] - ORDRE[b.niveau] || a.position - b.position);
  const duTitre = titreCorrige === titre ? [] : [{ avant: titre, apres: titreCorrige }];
  return { points, passages: [...duTitre, ...corrige.passages], titre: titreCorrige, contenu: corrige.contenu };
}
function lisible(nom) { try { return decodeURIComponent(nom); } catch { return nom; } }

/** Les adresses citées par le texte, une seule fois chacune : [{ adresse, texte, position }]. base : l'adresse de la page. */
export function liensDuTexte(contenu, base) {
  const liens = new Map();
  for (const a of lirePage(contenu).tous('a[href]')) {
    const href = (a.getAttribute('href') || '').trim();
    if (!href || /^(?:#|\[|\{)/.test(href)) continue;
    let url;
    try { url = new URL(href, base); } catch { continue; }
    url.hash = '';
    if (!/^https?:$/.test(url.protocol) || liens.has(url.href)) continue;
    liens.set(url.href, { adresse: url.href, texte: a.text.replace(/\s+/g, ' ').trim(), position: a.range[0] });
  }
  return [...liens.values()];
}

/** Où commence et où finit chaque bloc dans le contenu : [{ chemin: [0, 2], debut, fin }], les plus profonds en dernier. */
export function situer(blocs, contenu, serialiser) {
  const places = [];
  const descendre = (liste, debut, fin, chemin) => {
    let ici = debut;
    liste.forEach((bloc, i) => {
      const texte = serialiser(bloc);
      const ou = texte ? contenu.indexOf(texte, ici) : -1;
      if (ou < 0 || ou + texte.length > fin) return;
      ici = ou + texte.length;
      places.push({ chemin: [...chemin, i], debut: ou, fin: ici });
      descendre(bloc.innerBlocks || [], ou, ici, [...chemin, i]);
    });
  };
  descendre(blocs, 0, contenu.length, []);
  return places;
}
/** Le chemin du plus petit bloc qui contient cette position, ou null. */
export const blocA = (places, position) => places.reduce((trouve, p) => (p.debut <= position && position < p.fin && (!trouve || p.chemin.length >= trouve.length) ? p.chemin : trouve), null);

/**
 * Les mêmes blocs, avec le texte corrigé. avant et apres : le contenu relu par WordPress, avant et après la correction.
 * Seuls les réglages qui ont changé sont remplacés : tout le reste du bloc est gardé tel quel. Rend null si les deux ne se correspondent pas.
 */
export function appliquer(blocs, avant, apres) {
  if (blocs.length !== avant.length || blocs.length !== apres.length) return null;
  const rendus = [];
  for (let i = 0; i < blocs.length; i++) {
    if (blocs[i].name !== avant[i].name || avant[i].name !== apres[i].name) return null;
    const dedans = appliquer(blocs[i].innerBlocks, avant[i].innerBlocks, apres[i].innerBlocks);
    if (!dedans) return null;
    const change = Object.entries(apres[i].attributes).filter(([nom, valeur]) => JSON.stringify(valeur) !== JSON.stringify(avant[i].attributes[nom]));
    const pareil = !change.length && dedans.every((b, j) => b === blocs[i].innerBlocks[j]);
    rendus.push(pareil ? blocs[i] : { ...blocs[i], attributes: { ...blocs[i].attributes, ...Object.fromEntries(change) }, innerBlocks: dedans });
  }
  return rendus;
}

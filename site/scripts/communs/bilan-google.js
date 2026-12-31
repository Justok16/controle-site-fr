// Ce qui empêche un site d'entrer dans Google, point par point. Fonction pure : la page mon-site-n-apparait-pas-sur-google.html l'affiche, les tests la vérifient.
// Sources, lues le 31 décembre 2026 : documentation de Google Search Central (robots.txt, noindex, adresse canonique, liens, JavaScript),
// et la liste des robots publiée par OpenAI, Anthropic et Perplexity.
import { lireRegles } from '../../../serveur/robots.js';
import { nomDePage } from './relire-site.js';

/** Le robot de recherche de chaque assistant : le bloquer, c'est ne plus être montré dans ses réponses. */
export const ASSISTANTS = [['OAI-SearchBot', 'ChatGPT'], ['Claude-SearchBot', 'Claude'], ['PerplexityBot', 'Perplexity']];
/** Un titre qui ne dit rien : celui que l'outil de création a mis tout seul. */
const VIDE = /^(?:accueil|home|homepage|home page|page d['’]accueil|bienvenue|index|mon site(?: web| internet)?|nouveau site|sans titre|untitled(?: document)?|document|site internet|welcome)$/i;
const TROP_COURT = 150;
const GRAVITE = ['alerte', 'avertissement', 'info', 'bon'];

const enumerer = (mots) => (mots.length > 1 ? `${mots.slice(0, -1).join(', ')} et ${mots.at(-1)}` : mots[0]);
const hote = (adresse) => new URL(adresse).hostname.replace(/^www\./, '');
const memeAdresse = (a, b) => { const n = (x) => x.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, ''); return n(a) === n(b); };
const complete = (p) => /^https?:\/\//i.test(p.canonique || '') && URL.canParse(p.canonique);
const citer = (pages) => `${enumerer(pages.slice(0, 4).map((p) => `«\u00a0${nomDePage(p.url)}\u00a0»`))}${pages.length > 4 ? ', entre autres' : ''}`;

/**
 * pages : celles de relire-site.js, la page demandée en premier. html, texte : ceux de cette page. fin : le dernier évènement de serveur/site.js.
 * fermee : le serveur a vu un « noindex » sur l'accueil, dans le code ou dans ses en-têtes.
 * Rend [{ etat: 'bon' | 'info' | 'avertissement' | 'alerte', nom, texte }].
 */
export function bilanGoogle({ pages, html, texte, fin, fermee = false }) {
  const points = [];
  const point = (etat, nom, dit) => points.push({ etat, nom, texte: dit });
  const [page, ...autres] = pages;
  const estAccueil = new URL(page.url).pathname === '/';
  const laPage = estAccueil ? 'La page d’accueil' : `La page «\u00a0${nomDePage(page.url)}\u00a0»`;

  // La porte : un mot de passe, ou une page écrite par un script.
  if (/<input\b[^>]*\btype\s*=\s*["']?password/i.test(html) && texte.length < 800) point('alerte', 'Ouverture du site', `${laPage} demande un mot de passe. Google s’arrête là\u00a0: il ne peut lire que ce qu’un visiteur voit sans se connecter.`);
  else if (texte.length < TROP_COURT) point('info', 'Ouverture du site', `${laPage} s’ouvre, mais son code ne contient presque pas de texte\u00a0: un script l’écrit ensuite. Google sait lire ces pages, mais tous les robots ne savent pas le faire.`);
  else point('bon', 'Ouverture du site', `${laPage} s’ouvre sans mot de passe, et son texte est lisible par un robot.`);

  const google = lireRegles(fin.robots, 'Googlebot');
  if (!google.permis(page.url)) point('alerte', 'Fichier robots.txt', `Il interdit ${laPage[0].toLowerCase()}${laPage.slice(1)} à Google. Retirez la ligne «\u00a0Disallow: /\u00a0» de ce fichier, ou décochez le réglage qui l’écrit, dans l’outil de votre site.`);
  else if (!fin.robots) point('bon', 'Fichier robots.txt', 'L’outil n’en a pas trouvé. Ce n’est pas un défaut\u00a0: sans ce fichier, Google a le droit de tout lire.');
  else point('bon', 'Fichier robots.txt', `Google a le droit de lire ${estAccueil ? 'la page d’accueil' : 'cette page'}.${fin.refusees > 1 ? ` ${fin.refusees}\u00a0autres adresses du site sont fermées aux robots. Vérifiez qu’aucune ne sert à vos clients.` : fin.refusees ? ' Une autre adresse du site est fermée aux robots. Vérifiez qu’elle ne sert pas à vos clients.' : ''}`);

  const cachees = autres.filter((p) => p.noindex);
  if (page.noindex || fermee) point('alerte', 'Consigne «\u00a0noindex\u00a0»', `${page.noindex ? laPage : 'La page d’accueil'} demande à Google de ne pas l’afficher. C’est souvent un réglage oublié après la construction du site\u00a0: décochez-le, il est décrit plus bas pour chaque outil.`);
  else if (cachees.length) point('info', 'Consigne «\u00a0noindex\u00a0»', `${laPage} peut être affichée. ${cachees.length > 1 ? `${cachees.length} autres pages demandent` : 'Une autre page demande'} à rester hors de Google\u00a0: ${citer(cachees)}. C’est normal pour un panier ou des mentions légales, pas pour un métier ou une réalisation.`);
  else point('bon', 'Consigne «\u00a0noindex\u00a0»', pages.length > 1 ? `Aucune des ${pages.length} pages lues ne demande à rester hors de Google.` : 'La page lue ne demande pas à rester hors de Google.');

  // Adresse canonique : une page peut en désigner une autre comme l'originale. Google suit le plus souvent ce conseil.
  const versAccueil = autres.filter((p) => complete(p) && !memeAdresse(p.canonique, p.url) && memeAdresse(p.canonique, new URL('/', page.url).href));
  if (complete(page) && hote(page.canonique) !== hote(page.url)) point('avertissement', 'Adresse d’origine', `${laPage} désigne un autre site comme l’original\u00a0: ${hote(page.canonique)}. Google risque d’afficher celui-là à la place du vôtre. Corrigez l’adresse canonique.`);
  else if (versAccueil.length > 1) point('avertissement', 'Adresse d’origine', `${versAccueil.length} pages désignent l’accueil comme leur original\u00a0: ${citer(versAccueil)}. Google risque de n’afficher que l’accueil. Chaque page doit donner sa propre adresse canonique.`);
  else if (complete(page) && !memeAdresse(page.canonique, page.url)) point('info', 'Adresse d’origine', `${laPage} désigne une autre page du site comme l’original\u00a0: «\u00a0${nomDePage(page.canonique)}\u00a0». C’est elle que Google montre le plus souvent. Vérifiez que c’est voulu.`);
  else if (complete(page)) point('bon', 'Adresse d’origine', `${laPage} se désigne elle-même comme l’original.`);

  if (!page.titre) point('avertissement', 'Titre de la page', `${laPage} n’a pas de titre. C’est la ligne bleue que Google affiche le plus souvent\u00a0: écrivez-y votre nom, votre métier et votre ville.`);
  else if (VIDE.test(page.titre)) point('avertissement', 'Titre de la page', `Le titre est «\u00a0${page.titre}\u00a0»\u00a0: il ne dit ni votre métier, ni votre ville. Écrivez-y votre nom, votre métier et votre commune.`);
  else point('bon', 'Titre de la page', `«\u00a0${page.titre}\u00a0». Vérifiez qu’il dit votre métier et votre ville\u00a0: ce sont les mots que vos clients tapent.`);

  if (fin.plan) point('bon', 'Plan du site', `Il cite ${fin.plan}\u00a0${fin.plan > 1 ? 'pages' : 'page'}. Envoyez-le à Google depuis la Search Console.`);
  else if (pages.length > 1) point('info', 'Plan du site', 'L’outil n’a pas trouvé de fichier sitemap.xml. Google peut s’en passer, mais il aide à découvrir un site neuf. La plupart des outils de création le fabriquent tout seuls.');
  if (pages.length === 1 && !fin.bloque) point('info', 'Pages reliées', 'L’outil n’a trouvé aucune autre page. Si votre site en a, aucun lien ordinaire n’y mène\u00a0: Google aura le même mal à les découvrir.');

  const bloques = ASSISTANTS.filter(([robot]) => !lireRegles(fin.robots, robot).permis(page.url)).map(([, nom]) => nom);
  if (bloques.length) point('info', 'Assistants IA', `Le fichier robots.txt ferme la porte au robot de recherche de ${enumerer(bloques)}. C’est votre droit, mais votre site ne sera pas montré dans ${bloques.length > 1 ? 'leurs' : 'ses'} réponses.`);
  else point('bon', 'Assistants IA', 'ChatGPT, Claude et Perplexity ont le droit de lire le site pour leurs recherches.');
  // Le plus grave en premier ; à gravité égale, l'ordre d'un robot : la porte, puis les pages.
  return points.sort((a, b) => GRAVITE.indexOf(a.etat) - GRAVITE.indexOf(b.etat));
}

/** Ce que l'on retient, en une ligne. */
export function verdictGoogle(points) {
  if (points.some((p) => p.etat === 'alerte')) return 'Votre site est fermé à Google';
  const n = points.filter((p) => p.etat === 'avertissement').length;
  if (n) return `Google peut lire votre site, ${n}\u00a0${n > 1 ? 'points' : 'point'} à corriger`;
  return 'Rien n’empêche Google de lire votre site';
}

/** Le site n'a pas pu être lu : [ce qui s'est passé, ce que cela veut dire pour Google]. message : celui de serveur/reseau.js. */
export function refusGoogle(message) {
  const code = /\(erreur (\d{3})\)/.exec(message)?.[1];
  if (code === '401') return ['Ce site demande un mot de passe (erreur 401).', 'Google s’arrête là aussi. Retirez cette protection quand le site est prêt.'];
  if (code === '503') return ['Ce site répond qu’il est indisponible (erreur 503).', 'Google reçoit peut-être la même réponse. Vérifiez qu’aucun mode «\u00a0maintenance\u00a0» n’est resté allumé.'];
  if (code === '403' || code === '429') return [`Ce site refuse les robots qu’il ne connaît pas (erreur ${code}).`, 'Notre outil n’entre pas, mais Google est peut-être admis. La Search Console vous le dira\u00a0: collez-y l’adresse de votre accueil, dans la barre du haut.'];
  return [message, 'Ouvrez votre site dans une fenêtre de navigation privée. S’il ne s’affiche pas, ou s’il demande un mot de passe, Google ne peut pas le lire non plus.'];
}

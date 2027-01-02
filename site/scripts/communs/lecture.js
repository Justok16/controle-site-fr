// Lit un site entier au fil de l'eau : l'écran d'attente, puis chaque page posée sur la planche dès qu'elle est lue.
import { accord, bouton, el } from './dom.js';
import { selon } from './langue.js';
import { lireLeSite } from './lecture-recente.js';
import { plancheEnCours } from './planche.js';
import { nomDePage } from './relire-site.js';

export const INJOIGNABLE = selon('Impossible de lire ce site pour le moment. Réessayez dans un instant.', 'This site cannot be read right now. Try again in a moment.', 'Esta web no se puede leer ahora mismo. Vuelva a intentarlo en un momento.', 'Diese Website lässt sich gerade nicht lesen. Versuchen Sie es gleich noch einmal.');

/** Ce que l'on voit pendant la lecture : les feuillets se posent un à un sur la table. */
export function ecranDeLecture(adresse, arreter) {
  const planche = plancheEnCours();
  const titre = el('h2', '', selon('Lecture en cours', 'Reading', 'Leyendo la tienda', 'Der Shop wird gelesen'));
  titre.tabIndex = -1;
  const etape = el('p', 'etape', selon(`Je cherche ${adresse}.`, `Looking for ${adresse}.`, `Buscando ${adresse}.`, `Suche nach ${adresse}.`));
  planche.attendre(6); // des feuilles blanches tout de suite : la place est prise, rien ne saute
  const noeud = el('div', 'cadre', el('div', 'table en-lecture', el('div', 'lecture-tete', el('div', '', titre, etape), bouton(selon('Arrêter ici', 'Stop here', 'Parar aquí', 'Hier anhalten'), arreter, 'bouton')), planche.liste));
  return { noeud, titre, planche, dire: (t) => { etape.textContent = t; } };
}

/**
 * releve : voir relire-site.js. garder : ce qui compte sur un feuillet (toutes les fautes, sinon).
 * mode : ce que le serveur lit, voir api/site.js. pagesSeules : s'arrête quand les pages sont lues, sans attendre la vérification des liens.
 */
export async function suivreSite(adresse, { releve, ecran, signal, garder = () => true, pagesSeules = false, mode = '' }) {
  let limite = 25;
  let dernier = 0;
  await lireLeSite(adresse, mode, async (e) => {
    if (pagesSeules && e.type === 'liens') return false;
    const page = releve.recevoir(e);
    if (e.type === 'depart') limite = e.limite;
    if (e.type === 'erreur') throw Object.assign(new Error(e.message), { clair: true });
    if (page) {
      ecran.planche.attendre(Math.min(limite, e.connues));
      ecran.planche.poser(page, page.problemes.filter(garder));
      ecran.dire(`${selon('Page', 'Page', 'Página', 'Seite')} ${releve.pages.length}${selon(' :', ':')} ${page.nom}`);
      // Laisse le navigateur dessiner entre deux pages.
      if (Date.now() - dernier > 30) { await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); dernier = Date.now(); }
    }
    if (e.type === 'liens' && e.total && !['google', 'vente'].includes(mode)) ecran.dire(`${accord(e.verifies, 'lien vérifié', 'liens vérifiés')} sur ${e.total}, vers ce site et vers les autres.`);
    if (e.type === 'constat' && e.code && !['google', 'vente'].includes(mode)) ecran.dire(`Lien cassé : ${nomDePage(e.adresse)}`);
    return true;
  }, signal);
}

/** Le serveur ne répond pas du tout : trop de monde, ou une panne. Le même contrôle se fait alors sans lui. */
export const SANS_SERVEUR = 'En attendant, choisissez le dossier du site ou collez le code d’une page : le contrôle se fait alors dans votre navigateur, sans notre serveur.';

/** Le serveur répond en français. Ailleurs, le même motif est dit dans la langue de la page : anglais, espagnol, allemand. Un motif inconnu devient INJOIGNABLE. */
const TRADUITS = [
  [/introuvable/, 'Website not found: check the address.', 'No se encuentra la web: compruebe la dirección.', 'Website nicht gefunden: Prüfen Sie die Adresse.'],
  [/trop de temps/, 'The site takes too long to answer.', 'La web tarda demasiado en responder.', 'Die Website braucht zu lange, um zu antworten.'],
  [/plusieurs fois/, 'This site has just been read several times. Wait a minute.', 'Esta web se acaba de leer varias veces. Espere un minuto.', 'Diese Website wurde gerade mehrmals gelesen. Warten Sie eine Minute.'],
  [/certificat/, 'The site’s security certificate is not valid: visitors see a warning instead of the site.', 'El certificado de seguridad de la web no es válido: los visitantes ven un aviso en lugar de la tienda.', 'Das Sicherheitszertifikat der Website ist ungültig: Besucher sehen eine Warnung statt des Shops.'],
  [/robots\.txt/, 'This site asks robots not to read it (robots.txt).', 'Esta web pide a los robots que no lo lean (robots.txt).', 'Diese Website bittet Bots, sie nicht zu lesen (robots.txt).'],
  [/refuse/, 'This site refuses automated reading.', 'Esta web rechaza la lectura automática.', 'Diese Website lässt sich nicht automatisch lesen.'],
  [/^Adresse|http et https|vérifiez l’adresse/, 'Check the address. Example: www.my-site.com', 'Compruebe la dirección. Ejemplo: www.mi-tienda.es', 'Prüfen Sie die Adresse. Beispiel: www.mein-shop.de'],
];
const traduire = (message) => selon(message, ...(TRADUITS.find(([motif]) => motif.test(message))?.slice(1) || [INJOIGNABLE, INJOIGNABLE, INJOIGNABLE]));

/** Pourquoi il n'y a rien à montrer, ou rien (null) si les pages déjà lues suffisent à un rapport. */
export function sansRapport(e, pages) {
  if (pages && (e.name === 'AbortError' || e.clair || pages > 1)) return null;
  if (e.name === 'AbortError') return selon('Lecture arrêtée avant la première page.', 'Stopped before the first page was read.', 'Lectura detenida antes de la primera página.', 'Vor der ersten Seite angehalten.');
  return e.clair ? traduire(e.message) : INJOIGNABLE;
}

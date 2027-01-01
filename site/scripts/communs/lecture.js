// Lit un site entier au fil de l'eau : l'écran d'attente, puis chaque page posée sur la planche dès qu'elle est lue.
import { SERVICE } from '../../../src/adresse.js';
import { accord, bouton, el, lireAuFilDeLEau } from './dom.js';
import { selon } from './langue.js';
import { plancheEnCours } from './planche.js';
import { nomDePage } from './relire-site.js';

export const INJOIGNABLE = selon('Impossible de lire ce site pour le moment. Réessayez dans un instant.', 'This site cannot be read right now. Try again in a moment.');

/** Ce que l'on voit pendant la lecture : les feuillets se posent un à un sur la table. */
export function ecranDeLecture(adresse, arreter) {
  const planche = plancheEnCours();
  const titre = el('h2', '', selon('Lecture en cours', 'Reading'));
  titre.tabIndex = -1;
  const etape = el('p', 'etape', selon(`Je cherche ${adresse}.`, `Looking for ${adresse}.`));
  planche.attendre(6); // des feuilles blanches tout de suite : la place est prise, rien ne saute
  const noeud = el('div', 'cadre', el('div', 'table en-lecture', el('div', 'lecture-tete', el('div', '', titre, etape), bouton(selon('Arrêter ici', 'Stop here'), arreter, 'bouton')), planche.liste));
  return { noeud, titre, planche, dire: (t) => { etape.textContent = t; } };
}

/**
 * releve : voir relire-site.js. garder : ce qui compte sur un feuillet (toutes les fautes, sinon).
 * mode : ce que le serveur lit, voir api/site.js. pagesSeules : s'arrête quand les pages sont lues, sans attendre la vérification des liens.
 */
export async function suivreSite(adresse, { releve, ecran, signal, garder = () => true, pagesSeules = false, mode = '' }) {
  let limite = 25;
  let dernier = 0;
  await lireAuFilDeLEau(`${SERVICE}api/site?url=${encodeURIComponent(adresse)}${mode && `&mode=${mode}`}`, async (e) => {
    if (pagesSeules && e.type === 'liens') return false;
    const page = releve.recevoir(e);
    if (e.type === 'depart') limite = e.limite;
    if (e.type === 'erreur') throw Object.assign(new Error(e.message), { clair: true });
    if (page) {
      ecran.planche.attendre(Math.min(limite, e.connues));
      ecran.planche.poser(page, page.problemes.filter(garder));
      ecran.dire(`Page ${releve.pages.length} : ${page.nom}`);
      // Laisse le navigateur dessiner entre deux pages.
      if (Date.now() - dernier > 30) { await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok))); dernier = Date.now(); }
    }
    if (e.type === 'liens' && e.total && !['google', 'vente'].includes(mode)) ecran.dire(`${accord(e.verifies, 'lien vérifié', 'liens vérifiés')} sur ${e.total}, vers ce site et vers les autres.`);
    if (e.type === 'constat' && e.code) ecran.dire(`Lien cassé : ${nomDePage(e.adresse)}`);
    return true;
  }, signal);
}

/** Le serveur répond en français. Sur une page en anglais, le même motif est dit en anglais ; un motif inconnu devient INJOIGNABLE. */
const EN_ANGLAIS = [
  [/introuvable/, 'Website not found: check the address.'],
  [/trop de temps/, 'The site takes too long to answer.'],
  [/plusieurs fois/, 'This site has just been read several times. Wait a minute.'],
  [/certificat/, 'The site’s security certificate is not valid: visitors see a warning instead of the site.'],
  [/robots\.txt/, 'This site asks robots not to read it (robots.txt).'],
  [/refuse/, 'This site refuses automated reading.'],
  [/^Adresse|http et https|vérifiez l’adresse/, 'Check the address. Example: www.my-site.com'],
];
const enAnglais = (message) => EN_ANGLAIS.find(([motif]) => motif.test(message))?.[1] || INJOIGNABLE;

/** Pourquoi il n'y a rien à montrer, ou rien (null) si les pages déjà lues suffisent à un rapport. */
export function sansRapport(e, pages) {
  if (pages && (e.name === 'AbortError' || e.clair || pages > 1)) return null;
  if (e.name === 'AbortError') return selon('Lecture arrêtée avant la première page.', 'Stopped before the first page was read.');
  return e.clair ? selon(e.message, enAnglais(e.message)) : INJOIGNABLE;
}

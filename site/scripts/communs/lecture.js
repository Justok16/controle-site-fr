// Lit un site entier au fil de l'eau : l'écran d'attente, puis chaque page posée sur la planche dès qu'elle est lue.
import { SERVICE } from '../../../src/adresse.js';
import { accord, bouton, el, lireAuFilDeLEau } from './dom.js';
import { plancheEnCours } from './planche.js';
import { nomDePage } from './relire-site.js';

export const INJOIGNABLE = 'Impossible de lire ce site pour le moment. Réessayez dans un instant.';

/** Ce que l'on voit pendant la lecture : les feuillets se posent un à un sur la table. */
export function ecranDeLecture(adresse, arreter) {
  const planche = plancheEnCours();
  const titre = el('h2', '', 'Lecture en cours');
  titre.tabIndex = -1;
  const etape = el('p', 'etape', `Je cherche ${adresse}.`);
  const noeud = el('div', 'cadre', el('div', 'table', el('div', 'lecture-tete', el('div', '', titre, etape), bouton('Arrêter ici', arreter, 'bouton')), planche.liste));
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

/** Pourquoi il n'y a rien à montrer, ou rien (null) si les pages déjà lues suffisent à un rapport. */
export function sansRapport(e, pages) {
  if (pages && (e.name === 'AbortError' || e.clair || pages > 1)) return null;
  if (e.name === 'AbortError') return 'Lecture arrêtée avant la première page.';
  return e.clair ? e.message : INJOIGNABLE;
}

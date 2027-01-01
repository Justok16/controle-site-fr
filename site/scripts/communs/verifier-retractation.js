// Le vérificateur des pages bouton-retractation-obligatoire.html et en/eu-withdrawal-button-checker.html : lit la boutique, puis dit ce qui va et ce qui manque.
/* global ControleSiteFr */
import { accord, bouton, copier, el } from './dom.js';
import { selon } from './langue.js';
import { INJOIGNABLE, ecranDeLecture, sansRapport, suivreSite } from './lecture.js';
import { chargerMoteur } from './moteur.js';
import { bilanEnTexte, listeDePoints } from './points.js';
import { creerReleve } from './relire-site.js';

const REFUS = /40[13]|429|refuse/;

const lienExterne = (adresse, texte) => { const a = el('a', '', texte); a.href = adresse; a.target = '_blank'; a.rel = 'noopener'; return a; };
/** Ce que la page dit déjà de l'outil reconnu (ligne data-outil de son tableau), remis dans le bilan : on ne fait pas chercher. */
const marcheASuivre = (outil) => {
  const ligne = [...document.querySelectorAll('tr[data-outil]')].find((tr) => tr.dataset.outil === outil);
  return ligne && { etat: 'info', nom: selon(`Comment faire avec ${outil}`, `What to do with ${outil}`), texte: ligne.querySelector('td').textContent.trim(), aide: ligne.querySelector('th a')?.href };
};

/**
 * bilan(pages) : la fonction du moteur, voir retractation.js. mots : { chercher, lecture, vide, nom, complet, textes }.
 * Attend dans la page : #formulaire, #url, #lancer, #resultat, #annonce.
 */
export function installerVerificateur({ bilan, mots }) {
  const $ = (id) => document.getElementById(id);
  const zone = $('resultat');
  const annonce = $('annonce');
  let lecture = null;

  const montrer = (noeud, cible) => {
    zone.replaceChildren(noeud);
    zone.hidden = false;
    zone.scrollIntoView({ block: 'start' });
    cible.focus({ preventScroll: true });
  };
  const feuille = (...contenu) => el('div', 'cadre', el('div', 'feuille rapport-liens', ...contenu));
  const erreur = (message, conseil) => {
    const p = el('p', 'erreur', message);
    p.setAttribute('role', 'alert');
    montrer(feuille(p, conseil && el('p', '', conseil)), zone);
  };
  const occuper = (oui) => {
    $('lancer').disabled = oui;
    $('lancer').textContent = oui ? mots.lecture : mots.chercher;
  };

  async function chercher(adresse) {
    if (!adresse) return erreur(mots.vide);
    lecture?.abort();
    const arret = new AbortController();
    lecture = arret;
    let releve = null;
    const ecran = ecranDeLecture(adresse, () => arret.abort());
    montrer(ecran.noeud, ecran.titre);
    annonce.textContent = selon('Lecture de la boutique en cours.', 'Reading the shop.');
    occuper(true);
    try {
      await chargerMoteur();
      releve = creerReleve(ControleSiteFr);
      await suivreSite(adresse, { releve, ecran, signal: arret.signal, garder: () => false, mode: 'vente' });
    } catch (e) {
      if (lecture !== arret) return undefined;
      const message = sansRapport(e, releve?.pages.length || 0);
      if (message) return erreur(message, e.clair && REFUS.test(e.message) ? selon('Beaucoup de boutiques refusent les robots qu’elles ne connaissent pas. Vérifiez alors vous-même les quatre étapes de la page.', 'Many shops turn away robots they do not know. Go through the steps on this page yourself.') : '');
    } finally {
      if (lecture === arret) { lecture = null; occuper(false); }
    }
    const { pages, sources, titre, fin } = releve.rapport();
    if (!pages.length) return erreur(INJOIGNABLE);
    const { verdict, points, trouve, vente } = bilan(pages.map((p) => ({ url: p.url, html: sources[p.url] || '' })));
    const fiche = vente?.outil && points.some((p) => p.etat === 'avertissement') && marcheASuivre(vente.outil);
    if (fiche) points.splice(points.findLastIndex((p) => p.etat === 'avertissement') + 1, 0, fiche);
    const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
    history.replaceState(null, '', partage);
    const h2 = el('h2', '', verdict);
    h2.tabIndex = -1;
    const site = lienExterne(pages[0].url, titre);
    const textes = el('a', 'bouton plein', mots.textes);
    textes.href = '#copier';
    montrer(feuille(
      el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', site, `, ${accord(pages.length, selon('page lue', 'page read'), selon('pages lues', 'pages read'))}${fin ? '' : selon(', lecture arrêtée avant la fin', ', stopped before the end')}.`))),
      listeDePoints(points, (p) => (p.aide ? [' ', lienExterne(p.aide, selon('Lire l’aide officielle', 'Read the official help')), '.'] : [])), trouve === false && el('p', 'boutons', textes),
      el('div', 'outils-rapport', el('div', 'actions',
        bouton(selon('Copier le bilan', 'Copy the result'), (b) => copier(b, bilanEnTexte(`${verdict}${selon(' :', ':')} ${titre}`, points))),
        bouton(selon('Imprimer ou PDF', 'Print or PDF'), () => window.print()),
        bouton(selon('Copier le lien', 'Copy the link'), (b) => copier(b, partage, selon('Lien copié', 'Link copied'))),
        mots.complet?.(adresse))),
    ), h2);
    annonce.textContent = `${selon('Terminé', 'Done')}. ${verdict}.`;
    return undefined;
  }

  $('formulaire').addEventListener('submit', (ev) => { ev.preventDefault(); chercher($('url').value.trim()); });
  const partagee = new URLSearchParams(location.search).get('url');
  if (partagee) { $('url').value = partagee.slice(0, 2000); chercher($('url').value.trim()); }
}

// Le vérificateur des pages sur le bouton de rétractation (français, anglais, espagnol, allemand) : lit la boutique, puis dit ce qui va et ce qui manque.
/* global ControleSiteFr */
import { brancherAdresse } from './champ-adresse.js';
import { accord, bouton, copier, el } from './dom.js';
import { selon } from './langue.js';
import { INJOIGNABLE, ecranDeLecture, sansRapport, suivreSite } from './lecture.js';
import { lectureRecente } from './lecture-recente.js';
import { chargerMoteur } from './moteur.js';
import { bilanEnTexte, listeDePoints } from './points.js';
import { creerReleve } from './relire-site.js';

const REFUS = /40[13]|429|refuse/;

const lienExterne = (adresse, texte) => { const a = el('a', '', texte); a.href = adresse; a.target = '_blank'; a.rel = 'noopener'; return a; };
/** Ce que la page dit déjà de l'outil reconnu (ligne data-outil de son tableau), remis dans le bilan : on ne fait pas chercher. */
const marcheASuivre = (outil) => {
  const ligne = [...document.querySelectorAll('tr[data-outil]')].find((tr) => tr.dataset.outil === outil);
  return ligne && { etat: 'info', nom: selon(`Comment faire avec ${outil}`, `What to do with ${outil}`, `Qué hacer con ${outil}`, `So geht es mit ${outil}`), texte: ligne.querySelector('td').textContent.trim(), aide: ligne.querySelector('th a')?.href };
};

/**
 * bilan(pages) : la fonction du moteur, voir retractation.js. mots : { chercher, lecture, complet, textes, cible }, cible étant l'ancre des textes à copier.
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
    zone.hidden = true;
    champ.signaler(message, conseil);
  };
  const occuper = (oui) => {
    $('lancer').disabled = oui;
    $('lancer').textContent = oui ? mots.lecture : mots.chercher;
  };

  async function chercher(adresse) {
    lecture?.abort();
    const arret = new AbortController();
    lecture = arret;
    let releve = null;
    const ecran = ecranDeLecture(adresse, () => arret.abort());
    montrer(ecran.noeud, ecran.titre);
    annonce.textContent = selon('Lecture de la boutique en cours.', 'Reading the shop.', 'Leyendo la tienda.', 'Der Shop wird gelesen.');
    occuper(true);
    try {
      await chargerMoteur();
      releve = creerReleve(ControleSiteFr);
      await suivreSite(adresse, { releve, ecran, signal: arret.signal, garder: () => false, mode: 'vente' });
    } catch (e) {
      if (lecture !== arret) return undefined;
      const message = sansRapport(e, releve?.pages.length || 0);
      if (message) return erreur(message, e.clair && REFUS.test(e.message) ? selon('Beaucoup de boutiques refusent les robots qu’elles ne connaissent pas. Vérifiez alors vous-même les quatre étapes de la page.', 'Many shops turn away robots they do not know. Go through the steps on this page yourself.', 'Muchas tiendas rechazan a los robots que no conocen. Repase usted mismo los pasos de esta página.', 'Viele Shops weisen unbekannte Bots ab. Gehen Sie die Schritte auf dieser Seite dann selbst durch.') : '');
    } finally {
      if (lecture === arret) { lecture = null; occuper(false); }
    }
    const { pages, sources, titre, fin, age } = releve.rapport();
    if (!pages.length) return erreur(INJOIGNABLE);
    const { verdict, points, trouve, vente } = bilan(pages.map((p) => ({ url: p.url, html: sources[p.url] || '' })));
    const fiche = trouve === false && vente?.outil && marcheASuivre(vente.outil);
    if (fiche) points.splice(points.findLastIndex((p) => p.etat === 'avertissement') + 1, 0, fiche);
    const partage = `${location.origin}${location.pathname}?url=${encodeURIComponent(adresse)}`;
    history.replaceState(null, '', partage);
    const h2 = el('h2', '', verdict);
    h2.tabIndex = -1;
    const site = lienExterne(pages[0].url, titre);
    const textes = el('a', 'bouton plein', mots.textes);
    textes.href = mots.cible || '#copier';
    montrer(feuille(
      el('div', 'rapport-tete', el('div', '', h2, el('p', 'discret', site, `, ${accord(pages.length, selon('page lue', 'page read', 'página leída', 'Seite gelesen'), selon('pages lues', 'pages read', 'páginas leídas', 'Seiten gelesen'))}${fin ? '' : selon(', lecture arrêtée avant la fin', ', stopped before the end', ', lectura detenida antes del final', ', vor dem Ende angehalten')}.`), lectureRecente(age, () => chercher(adresse)))),
      listeDePoints(points, (p) => (p.aide ? [' ', lienExterne(p.aide, selon('Lire l’aide officielle', 'Read the official help', 'Leer la ayuda oficial', 'Offizielle Hilfe lesen')), '.'] : [])), trouve === false && el('p', 'boutons', textes),
      el('div', 'outils-rapport', el('div', 'actions',
        bouton(selon('Copier le bilan', 'Copy the result', 'Copiar el resultado', 'Ergebnis kopieren'), (b) => copier(b, bilanEnTexte(`${verdict}${selon(' :', ':')} ${titre}`, points))),
        bouton(selon('Imprimer ou PDF', 'Print or PDF', 'Imprimir o guardar en PDF', 'Drucken oder PDF'), () => window.print()),
        bouton(selon('Copier le lien', 'Copy the link', 'Copiar el enlace', 'Link kopieren'), (b) => copier(b, partage, selon('Lien copié', 'Link copied', 'Enlace copiado', 'Link kopiert'))),
        mots.complet?.(adresse))),
    ), h2);
    annonce.textContent = `${selon('Terminé', 'Done', 'Terminado', 'Fertig')}. ${verdict}.`;
    return undefined;
  }

  const champ = brancherAdresse(chercher);
}

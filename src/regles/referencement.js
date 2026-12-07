// Référencement : un fichier robots.txt qui cache tout le site aux moteurs de recherche.
import fs from 'node:fs';
import path from 'node:path';

/** Renvoie le numéro de ligne d'un « Disallow: / » qui s'applique à tous les robots, ou 0. */
export function robotsBloqueTout(texte) {
  let pourTous = false;
  let dansGroupe = false; // vrai tant qu'on lit des lignes User-agent qui se suivent
  const lignes = texte.split(/\r?\n/);
  for (let i = 0; i < lignes.length; i++) {
    const ligne = lignes[i].replace(/#.*/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(ligne);
    if (!m) continue;
    const champ = m[1].toLowerCase();
    const valeur = m[2].trim();
    if (champ === 'user-agent') {
      if (!dansGroupe) pourTous = false;
      dansGroupe = true;
      if (valeur === '*') pourTous = true;
    } else {
      dansGroupe = false;
      if (champ === 'disallow' && pourTous && valeur === '/') return i + 1;
    }
  }
  return 0;
}

export default {
  nom: 'referencement',
  site(pages, signaler, contexte) {
    if (!contexte.racine) return;
    const chemin = path.join(contexte.racine, 'robots.txt');
    if (!fs.existsSync(chemin)) return;
    const ligne = robotsBloqueTout(fs.readFileSync(chemin, 'utf8'));
    if (ligne) {
      signaler({ regle: 'referencement/robots-bloque-tout', niveau: 'alerte', fichier: 'robots.txt', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /', aide: 'Utile pendant la construction, à retirer avant la mise en ligne : sinon Google n’affichera pas le site.' });
    }
  },
};

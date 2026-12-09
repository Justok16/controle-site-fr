// Images : texte alternatif, fichier présent, netteté, poids.
import fs from 'node:fs';
import { imageSize } from 'image-size';
import { cheminLocal } from '../chemins.js';

const POIDS_MAX = 500 * 1024;

export default {
  nom: 'images',
  page(page, signaler, contexte) {
    for (const img of page.tous('img')) {
      const ligne = page.ligne(img);
      const src = (img.getAttribute('src') || '').trim();
      const alt = img.getAttribute('alt');
      const decorative = img.getAttribute('role') === 'presentation' || img.getAttribute('aria-hidden') === 'true';

      if (alt === undefined || alt === null) {
        signaler({ regle: 'images/alt-absent', niveau: 'alerte', ligne, message: 'Image sans texte alternatif (attribut alt).', extrait: src, aide: 'Décrire l’image en quelques mots, ou alt="" si elle est purement décorative.' });
      } else if (!alt.trim() && !decorative && img.parentNode?.rawTagName?.toLowerCase() === 'a' && !img.parentNode.text.trim()) {
        signaler({ regle: 'images/alt-vide-dans-lien', niveau: 'alerte', ligne, message: 'Image seule dans un lien, avec un texte alternatif vide : le lien n’a pas de nom.', extrait: src });
      } else if (/\.(?:jpe?g|png|webp|gif|avif)$/i.test(alt.trim()) || /^(?:image|photo|img|picture)\s*\d*$/i.test(alt.trim())) {
        signaler({ regle: 'images/alt-inutile', niveau: 'avertissement', ligne, message: 'Le texte alternatif ne décrit pas l’image.', extrait: alt });
      }

      if (!src) {
        signaler({ regle: 'images/src-vide', niveau: 'alerte', ligne, message: 'Image sans adresse (attribut src vide).' });
        continue;
      }
      const style = img.getAttribute('style') || '';
      const dimensionne = (img.getAttribute('width') && img.getAttribute('height')) || /aspect-ratio/i.test(style) || (/(?:^|;)\s*width\s*:/i.test(style) && /(?:^|;)\s*height\s*:/i.test(style));
      if (!dimensionne) {
        signaler({ regle: 'images/dimensions-absentes', niveau: 'info', ligne, message: 'Image sans attributs width et height : la page saute pendant le chargement.', extrait: src, aide: 'Indiquer la largeur et la hauteur d’origine (width="800" height="600") : le navigateur réserve la place. Google le mesure (CLS, Core Web Vitals).' });
      }
      if (!contexte.racine) continue;
      const chemin = cheminLocal(src, page.fichier, contexte.racine);
      if (!chemin) continue; // image externe ou data:
      if (!fs.existsSync(chemin)) {
        signaler({ regle: 'images/fichier-absent', niveau: 'alerte', ligne, message: 'Le fichier de l’image est introuvable.', extrait: src });
        continue;
      }
      const poids = fs.statSync(chemin).size;
      if (poids > POIDS_MAX) {
        signaler({ regle: 'images/poids', niveau: 'avertissement', ligne, message: `Image lourde : ${Math.round(poids / 1024)} ko (la page sera lente sur téléphone).`, extrait: src, aide: 'Réduire ses dimensions ou la convertir en WebP ou AVIF.' });
      }
      if (/\.svg$/i.test(chemin)) continue;
      // Avec srcset ou <picture>, le navigateur choisit lui-même le bon fichier : src n'est qu'un secours.
      if (img.getAttribute('srcset') || img.parentNode?.rawTagName?.toLowerCase() === 'picture') continue;
      const largeurAffichee = Number.parseInt(img.getAttribute('width') || '', 10);
      if (!Number.isFinite(largeurAffichee) || largeurAffichee <= 0) continue;
      let reelle;
      try {
        reelle = imageSize(fs.readFileSync(chemin)).width;
      } catch {
        signaler({ regle: 'images/illisible', niveau: 'avertissement', ligne, message: 'Fichier image illisible ou abîmé.', extrait: src });
        continue;
      }
      if (reelle < largeurAffichee) {
        signaler({ regle: 'images/floue', niveau: 'avertissement', ligne, message: `Image trop petite : ${reelle} px de large, prévue pour ${largeurAffichee} px. Elle sera floue si elle s’affiche à cette taille.`, extrait: src });
      } else if (reelle < largeurAffichee * 2) {
        signaler({ regle: 'images/nettete-telephone', niveau: 'info', ligne, message: `Image juste : ${reelle} px pour ${largeurAffichee} px affichés. Sur un téléphone récent, il en faut le double pour rester nette.`, extrait: src });
      }
    }
  },
};

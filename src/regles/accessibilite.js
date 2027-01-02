// Accessibilité : contrôles complémentaires, rattachés aux critères WCAG 2.2 (et donc au RGAA).

import { estCache, nomAccessible } from '../nom.js';

const LANGUE_VALIDE = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;

export default {
  nom: 'accessibilite',
  page(page, signaler) {
    // Zoom bloqué (WCAG 1.4.4) : user-scalable=no ou maximum-scale trop bas.
    const viewport = page.un('meta[name="viewport" i]');
    if (viewport) {
      const contenu = (viewport.getAttribute('content') || '').toLowerCase().replace(/\s+/g, '');
      const max = /maximum-scale=([\d.]+)/.exec(contenu);
      if (/user-scalable=(?:no|0)(?:,|$)/.test(contenu) || (max && Number(max[1]) < 2)) {
        signaler({ regle: 'accessibilite/zoom-bloque', niveau: 'alerte', ligne: page.ligne(viewport), message: 'Le zoom est bloqué sur téléphone : les personnes qui voient mal ne peuvent pas agrandir.', extrait: viewport.getAttribute('content'), aide: 'Retirer user-scalable=no et maximum-scale (WCAG 1.4.4).' });
      }
    }

    // Code de langue invalide (WCAG 3.1.1, 3.1.2).
    for (const element of page.tous('[lang]')) {
      const valeur = (element.getAttribute('lang') || '').trim();
      if (valeur && !LANGUE_VALIDE.test(valeur)) {
        signaler({ regle: 'accessibilite/langue-invalide', niveau: 'avertissement', ligne: page.ligne(element), message: `Code de langue « ${valeur} » non reconnu.`, aide: 'Utiliser un code court : fr, en, de, fr-BE… (WCAG 3.1.1).' });
      }
    }

    // Boutons sans nom (WCAG 4.1.2).
    for (const bouton of page.tous('button, [role="button"]')) {
      if (estCache(bouton)) continue;
      if (!nomAccessible(bouton)) {
        signaler({ regle: 'accessibilite/bouton-sans-nom', niveau: 'alerte', ligne: page.ligne(bouton), message: 'Bouton sans texte : un lecteur d’écran annonce seulement « bouton ».', aide: 'Ajouter un texte visible ou aria-label="…" (WCAG 4.1.2).' });
      }
    }
    const typeDe = (champ) => (champ.getAttribute('type') || '').toLowerCase();
    for (const champ of page.tous('input').filter((c) => typeDe(c) === 'image')) {
      if (!(champ.getAttribute('alt') || '').trim()) {
        signaler({ regle: 'accessibilite/bouton-sans-nom', niveau: 'alerte', ligne: page.ligne(champ), message: 'Bouton image sans texte alternatif.', extrait: champ.getAttribute('src'), aide: 'Ajouter alt="Envoyer" (ou l’action du bouton) (WCAG 1.1.1).' });
      }
    }
    for (const champ of page.tous('input').filter((c) => ['submit', 'button', 'reset'].includes(typeDe(c)))) {
      if (champ.hasAttribute('value') && !(champ.getAttribute('value') || '').trim() && !champ.getAttribute('aria-label')) {
        signaler({ regle: 'accessibilite/bouton-sans-nom', niveau: 'alerte', ligne: page.ligne(champ), message: 'Bouton de formulaire avec un texte vide.', aide: 'Remplir value="…" (WCAG 4.1.2).' });
      }
    }

    // Cadres sans titre (WCAG 4.1.2) : cartes, vidéos intégrées…
    for (const cadre of page.tous('iframe')) {
      if (estCache(cadre)) continue;
      if (!(cadre.getAttribute('title') || cadre.getAttribute('aria-label') || '').trim()) {
        signaler({ regle: 'accessibilite/cadre-sans-titre', niveau: 'avertissement', ligne: page.ligne(cadre), message: 'Cadre intégré (<iframe>) sans titre : on ne sait pas ce qu’il contient.', extrait: cadre.getAttribute('src'), aide: 'Ajouter title="Plan d’accès" ou title="Vidéo de présentation" (WCAG 4.1.2).' });
      }
    }

    // Un son peut couvrir la voix du lecteur d’écran, même si le média est masqué.
    for (const media of page.tous('audio[autoplay], video[autoplay]')) {
      if (!media.hasAttribute('muted')) {
        signaler({ regle: 'accessibilite/son-automatique', niveau: 'avertissement', ligne: page.ligne(media), message: 'Le son peut démarrer tout seul et couvrir la voix du lecteur d’écran.', extrait: media.getAttribute('src'), aide: 'Ajouter muted ou remplacer autoplay par controls pour laisser la personne lancer la lecture (WCAG 1.4.2).' });
      }
    }

    // Identifiants en double : étiquettes et ancres pointent au mauvais endroit.
    const parId = new Map();
    for (const element of page.tous('[id]')) {
      const id = element.getAttribute('id');
      if (!id) continue;
      if (!parId.has(id)) parId.set(id, []);
      parId.get(id).push(element);
    }
    for (const [id, elements] of parId) {
      if (elements.length < 2) continue;
      signaler({ regle: 'accessibilite/id-en-double', niveau: 'avertissement', ligne: page.ligne(elements[1]), message: `L’identifiant « ${id} » est utilisé ${elements.length} fois (première fois ligne ${page.ligne(elements[0])}).`, aide: 'Chaque id doit être unique : sinon les <label for> et les ancres visent le premier seulement.' });
    }

    // Niveaux de titres sautés (WCAG 1.3.1) : h2 suivi directement d'un h4.
    let precedent = 0;
    for (const titre of page.tous('h1, h2, h3, h4, h5, h6')) {
      const niveau = Number(titre.rawTagName[1]);
      if (precedent && niveau > precedent + 1) {
        signaler({ regle: 'accessibilite/titre-saute', niveau: 'info', ligne: page.ligne(titre), message: `Titre de niveau ${niveau} juste après un titre de niveau ${precedent} : un niveau est sauté.`, extrait: (titre.text || '').replace(/\s+/g, ' ').trim(), aide: 'Les titres forment le plan de la page pour les lecteurs d’écran (WCAG 1.3.1).' });
      }
      precedent = niveau;
    }
  },
};

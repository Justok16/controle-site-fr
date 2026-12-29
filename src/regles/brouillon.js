// Textes de remplissage et restes de gabarit oubliés avant la mise en ligne.
import { aPourAncetre, extrait } from '../page.js';

const MOTIFS = [
  [/lorem ipsum(?: dolor sit amet)?|dolor sit amet/giu, 'Faux texte « lorem ipsum » oublié.'],
  [/(?<![\w-])(?:TODO|FIXME|XXX+)(?![\w-])/gu, 'Note de travail oubliée dans le texte.'],
  [/\b(?:votre (?:texte|titre|slogan|adresse|entreprise|nom) ici|texte à venir)\b/giu, 'Texte de gabarit non remplacé.'],
  // Expressions banales dans une phrase (« le devis porte le nom de l’entreprise ») : gabarit seulement si elles sont seules
  // dans le texte, ou entre crochets, chevrons ou parenthèses.
  // « Nom de l’entreprise » est aussi l’étiquette normale d’un champ de formulaire ou d’un tableau.
  [/(?:^|[[(<«]\s*)(?:nom de (?:l[’']entreprise|la société)|titre de la page|à compléter|texte à venir)\s*(?:[\])>»]|[.…:*]*\s*$)/giu, 'Texte de gabarit non remplacé.', /^(?:form|label|legend|th|dt|option|button)$/i],
  [/\b0[1-9](?:[ .]?(?:00|12|23)){1}[ .]?(?:34|45)[ .]?(?:56|67)[ .]?(?:78|89)\b/gu, 'Numéro de téléphone d’exemple.'],
  [/\b[\w.+-]+@(?:exemple|example|domaine|votredomaine|monsite)\.(?:fr|com|org)\b/giu, 'Adresse e-mail d’exemple.'],
  [/\{\{[^}]{1,60}\}\}|\[\[[^\]]{1,60}\]\]/gu, 'Variable de gabarit non remplacée.'],
];

export default {
  nom: 'brouillon',
  page(page, signaler) {
    for (const { texte, noeud } of page.textes) {
      for (const [motif, message, saufDans] of MOTIFS) {
        motif.lastIndex = 0;
        if (saufDans && motif.test(texte) && aPourAncetre(noeud.parentNode, (e) => saufDans.test(e.rawTagName || ''))) continue;
        motif.lastIndex = 0;
        let m;
        while ((m = motif.exec(texte))) {
          signaler({ regle: 'brouillon/texte-oublie', niveau: 'alerte', ...page.ou(noeud, texte, m.index), message, extrait: extrait(texte, m.index) });
        }
      }
    }
    for (const lien of page.tous('a[href]')) {
      const href = lien.getAttribute('href') || '';
      if (/^https?:\/\/(?:www\.)?(?:example|exemple)\.(?:com|org|fr)\b/i.test(href)) {
        signaler({ regle: 'brouillon/lien-exemple', niveau: 'alerte', ligne: page.ligne(lien), message: 'Lien vers une adresse d’exemple.', extrait: href });
      }
    }
  },
};

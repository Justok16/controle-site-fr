// Chercher un motif qu'un autre caractère ne doit pas précéder.
// La « recherche vers l'arrière » de JavaScript, (?<!…), ferait pareil. Mais un Safari d'avant la version 16.4 (mars 2023) refuse
// alors le fichier entier : l'outil en ligne se taisait sur ces téléphones. test/site.test.js vérifie qu'il n'en reste aucune.

/** Les passages de `texte` qui suivent `motif` (drapeau g), sauf ceux que `avant` reconnaît juste devant. `avant` finit par $ et lit deux caractères. */
export function* passages(motif, texte, avant) {
  motif.lastIndex = 0;
  let m;
  while ((m = motif.exec(texte))) {
    if (avant?.test(texte.slice(Math.max(0, m.index - 2), m.index))) motif.lastIndex = m.index + 1;
    else yield m;
  }
}

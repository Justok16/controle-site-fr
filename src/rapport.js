// Mise en forme du rapport pour le terminal.
const COULEURS = { alerte: '\x1b[31m', avertissement: '\x1b[33m', info: '\x1b[36m', gris: '\x1b[90m', gras: '\x1b[1m', fin: '\x1b[0m' };
const ETIQUETTES = { alerte: 'ALERTE', avertissement: 'ATTENTION', info: 'CONSEIL' };

export function rapportTexte(resultat, { couleur = false, niveauMin = 'info' } = {}) {
  const c = (nom, texte) => (couleur ? `${COULEURS[nom]}${texte}${COULEURS.fin}` : texte);
  const ordre = ['alerte', 'avertissement', 'info'];
  const visibles = resultat.problemes.filter((p) => ordre.indexOf(p.niveau) <= ordre.indexOf(niveauMin));
  const lignes = [];
  let fichierCourant = null;
  for (const p of visibles) {
    if (p.fichier !== fichierCourant) {
      fichierCourant = p.fichier;
      lignes.push('', c('gras', p.fichier));
    }
    lignes.push(`  ${c(p.niveau, ETIQUETTES[p.niveau].padEnd(9))} ligne ${String(p.ligne ?? 1).padEnd(4)} ${p.message}  ${c('gris', p.regle)}`);
    if (p.extrait) lignes.push(c('gris', `            → ${p.extrait}`));
    if (p.aide) lignes.push(c('gris', `            ✔ ${p.aide}`));
  }
  const { alerte, avertissement, info } = resultat.total;
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  lignes.push('', `${pluriel(resultat.pages.length, 'page')} contrôlée${resultat.pages.length > 1 ? 's' : ''} : ${c('alerte', pluriel(alerte, 'alerte'))}, ${c('avertissement', pluriel(avertissement, 'avertissement'))}, ${c('info', pluriel(info, 'conseil'))}.`);
  if (alerte === 0 && avertissement === 0) lignes.push('Rien de bloquant : le site peut être mis en ligne.');
  return lignes.join('\n').replace(/^\n/, '');
}

import { SITE } from '../../../src/adresse.js';

/** Le rapport en texte simple (Markdown), à copier dans un message ou un ticket. */
export function rapportEnTexte({ verdict, titre, groupes, noms, catalogue, explications, nommer = (f) => f }) {
  const lignes = [`# ${verdict}`, '', [titre, new Date().toLocaleDateString('fr-FR')].filter(Boolean).join(', '), ''];
  for (const { regle, niveau, liste } of groupes) {
    lignes.push(`## ${noms[niveau]} : ${(catalogue[regle]?.fr || regle).replace(/\.$/, '')} (${liste.length})`, '');
    if (explications[regle]) lignes.push(explications[regle][1], '');
    for (const p of liste.slice(0, 50)) {
      const pages = new Set((p.endroits || []).map((e) => e.fichier));
      const ou = p.site ? 'Serveur' : pages.size > 1 ? `${pages.size} pages, dont ${nommer(p.fichier)}` : [nommer(p.fichier), p.ligne && `ligne ${p.ligne}`].filter(Boolean).join(', ');
      lignes.push(`- ${ou} : ${p.message}${p.extrait ? ` « ${p.extrait} »` : ''}`);
    }
    if (liste.length > 50) lignes.push(`- … et ${liste.length - 50} autres`);
    lignes.push('');
  }
  lignes.push(`Rapport fait avec controle-site-fr, outil libre et gratuit : ${SITE}`);
  return lignes.join('\n');
}

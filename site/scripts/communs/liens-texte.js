// La liste des liens cassés, en tableau pour Excel ou en texte à coller dans un message. Sans accès à la page : testé avec Node.
export const erreurDe = (c) => (c.code ? `Erreur ${c.code}` : 'Site disparu');

// « =1+1 » dans une case s'exécuterait dans un tableur : le texte d'un site inconnu est neutralisé.
const cellule = (t) => `"${String(t ?? '').replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`;
const ENTETE = ['Lien cassé', 'Erreur', 'Page à corriger', 'Texte du lien', 'Ligne'];

export const enCsv = (casses) => `\ufeff${[ENTETE, ...casses.flatMap((c) => c.citations.map((x) => [c.adresse, erreurDe(c), x.page, x.texte, x.ligne]))].map((l) => l.map(cellule).join(';')).join('\r\n')}\r\n`;
export const enTexte = (casses) => casses.map((c) => `${erreurDe(c)} : ${c.adresse}\n${c.citations.map((x) => `  - ${x.page}${x.texte ? ` (« ${x.texte} »)` : ''}`).join('\n')}`).join('\n\n');

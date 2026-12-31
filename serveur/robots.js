// robots.txt, lu comme le demande la norme (RFC 9309) : le groupe de notre robot, sinon celui de tous ; la règle la plus longue gagne.
const NOTRE_NOM = 'controle-site-fr';

/** « /dossier/*.php$ » correspond-il à ce chemin ? Sans expression régulière : un motif piégé ne peut pas bloquer le serveur. */
function correspond(motif, chemin) {
  const fin = motif.endsWith('$');
  const morceaux = (fin ? motif.slice(0, -1) : motif).split('*');
  if (!chemin.startsWith(morceaux[0])) return false;
  let position = morceaux[0].length;
  for (let i = 1; i < morceaux.length; i++) {
    const dernier = fin && i === morceaux.length - 1;
    const trouve = dernier ? chemin.length - morceaux[i].length : chemin.indexOf(morceaux[i], position);
    if (trouve < position || !chemin.startsWith(morceaux[i], trouve)) return false;
    position = trouve + morceaux[i].length;
  }
  return !fin || position === chemin.length;
}

/** robot : à qui l'on pense, notre outil par défaut. Rend { permis: (url) => vrai ou faux, plans: [adresses de sitemap] }. */
export function lireRegles(texte, robot = NOTRE_NOM) {
  const groupes = [];
  const plans = [];
  let groupe = null;
  let attendNoms = false;
  for (const brute of (texte || '').split(/\r?\n/)) {
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(brute.replace(/#.*/, '').trim());
    if (!m) continue;
    const champ = m[1].toLowerCase();
    const valeur = m[2].trim();
    if (champ === 'sitemap') plans.push(valeur);
    else if (champ === 'user-agent') {
      if (!attendNoms) groupes.push(groupe = { noms: [], regles: [] });
      attendNoms = true;
      groupe.noms.push(valeur.toLowerCase());
    } else {
      attendNoms = false;
      if (groupe && (champ === 'allow' || champ === 'disallow') && valeur) groupe.regles.push({ permis: champ === 'allow', motif: valeur });
    }
  }
  const pour = (nom) => groupes.filter((g) => g.noms.includes(nom));
  const choisis = pour(robot.toLowerCase()).length ? pour(robot.toLowerCase()) : pour('*');
  const regles = choisis.flatMap((g) => g.regles);
  const permis = (adresse) => {
    const { pathname, search } = new URL(adresse);
    let gagnante = { permis: true, motif: '' };
    for (const r of regles) {
      if (!correspond(r.motif, pathname + search)) continue;
      if (r.motif.length > gagnante.motif.length || (r.motif.length === gagnante.motif.length && r.permis)) gagnante = r;
    }
    return gagnante.permis;
  };
  return { permis, plans };
}

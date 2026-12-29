// Remplace node:fs dans le navigateur : les fichiers du site sont gardés en mémoire.
// Rien n'est envoyé sur internet.
const fichiers = new Map(); // chemin absolu → Uint8Array
const dossiers = new Set(['/']);

const propre = (chemin) => {
  const morceaux = [];
  for (const m of String(chemin).split('/')) {
    if (!m || m === '.') continue;
    if (m === '..') morceaux.pop();
    else morceaux.push(m);
  }
  return `/${morceaux.join('/')}`;
};

export function vider() {
  fichiers.clear();
  dossiers.clear();
  dossiers.add('/');
}

export function deposer(chemin, octets) {
  const p = propre(chemin);
  fichiers.set(p, octets);
  let parent = p;
  while ((parent = parent.slice(0, parent.lastIndexOf('/')) || '/') !== '/') dossiers.add(parent);
}

const erreur = (chemin) => Object.assign(new Error(`ENOENT : ${chemin}`), { code: 'ENOENT' });

const fs = {
  existsSync: (chemin) => fichiers.has(propre(chemin)) || dossiers.has(propre(chemin)),
  statSync(chemin) {
    const p = propre(chemin);
    if (fichiers.has(p)) return { size: fichiers.get(p).length, isFile: () => true, isDirectory: () => false };
    if (dossiers.has(p)) return { size: 0, isFile: () => false, isDirectory: () => true };
    throw erreur(chemin);
  },
  readFileSync(chemin, encodage) {
    const octets = fichiers.get(propre(chemin));
    if (!octets) throw erreur(chemin);
    return encodage ? new TextDecoder('utf-8').decode(octets) : octets;
  },
  readdirSync(chemin) {
    const p = propre(chemin);
    if (!dossiers.has(p)) throw erreur(chemin);
    const prefixe = p === '/' ? '/' : `${p}/`;
    const noms = new Map(); // nom → estDossier
    for (const f of fichiers.keys()) if (f.startsWith(prefixe) && !f.slice(prefixe.length).includes('/')) noms.set(f.slice(prefixe.length), false);
    for (const d of dossiers) if (d !== '/' && d.startsWith(prefixe) && !d.slice(prefixe.length).includes('/')) noms.set(d.slice(prefixe.length), true);
    return [...noms].map(([name, estDossier]) => ({ name, isDirectory: () => estDossier, isFile: () => !estDossier }));
  },
};

export default fs;

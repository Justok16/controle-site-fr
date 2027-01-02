// Remet à jour ce qui découle du catalogue et des tests : docs/regles.md, et les nombres écrits dans les README.
// À lancer après une règle ou un test ajouté : npm run docs
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATALOGUE } from '../src/catalogue.js';
import { infosDuProjet } from '../site/construire.js';
import { FAMILLES } from '../site/familles.js';

const NIVEAUX = { alerte: 'alerte · *error*', avertissement: 'attention · *warning*', info: 'conseil · *note*' };
const NOMS = Object.fromEntries(FAMILLES.map((f) => [f.id, f.nom]));
const echapper = (t) => t.replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function documentRegles() {
  const lignes = [
    '# Règles · Rules',
    '',
    '<!-- Fichier généré par scripts/doc-regles.js : ne pas modifier à la main. -->',
    '',
    `${Object.keys(CATALOGUE).length} règles. Chacune peut être ignorée avec \`--ignorer <règle>\`, dans \`.controle-site-fr.json\` ou avec un commentaire \`<!-- controle-site-fr ignorer-ligne-suivante <règle> -->\`.`,
    '',
    `*${Object.keys(CATALOGUE).length} rules. Each can be disabled with \`--ignorer <rule>\`, in \`.controle-site-fr.json\`, or with an HTML comment \`<!-- controle-site-fr ignorer-ligne-suivante <rule> -->\`.*`,
  ];
  let famille = '';
  for (const [id, r] of Object.entries(CATALOGUE)) {
    const f = id.split('/')[0];
    if (f !== famille) {
      famille = f;
      lignes.push('', `## ${NOMS[f]} (\`${f}\`)`);
    }
    lignes.push('', `### ${id}`, '', `**Niveau · Level :** ${NIVEAUX[r.niveau]}${r.ref ? `  \n**Référence · Reference :** ${r.ref}` : ''}`, '', echapper(r.fr), '', `*${echapper(r.en)}*`);
  }
  return `${lignes.join('\n')}\n`;
}

/** Le nombre de règles et de tests annoncé dans un README, remis au vrai. */
export const nombresAJour = (texte, { nbRegles, nbTests }) =>
  texte.replace(/\b\d+ (règles|rules)\b/g, `${nbRegles} $1`).replace(/(Plus de|More than) \d+ ((?:automated )?tests)/g, `$1 ${nbTests} $2`);

// pathToFileURL : sous Windows, « C:\… » n'est pas une adresse, et la commande ne faisait rien.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const racine = new URL('../', import.meta.url);
  const infos = infosDuProjet();
  fs.mkdirSync(new URL('docs/', racine), { recursive: true });
  fs.writeFileSync(new URL('docs/regles.md', racine), documentRegles());
  for (const fichier of ['README.md', 'README.en.md']) fs.writeFileSync(new URL(fichier, racine), nombresAJour(fs.readFileSync(new URL(fichier, racine), 'utf8'), infos));
  console.log(`À jour : docs/regles.md et les README (${infos.nbRegles} règles, plus de ${infos.nbTests} tests).`);
}

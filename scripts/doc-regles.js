// Génère docs/regles.md à partir du catalogue : node scripts/doc-regles.js
import fs from 'node:fs';
import { CATALOGUE } from '../src/catalogue.js';

const NIVEAUX = { alerte: 'alerte · *error*', avertissement: 'attention · *warning*', info: 'conseil · *note*' };
const FAMILLES = {
  page: 'Page', typo: 'Typographie française', brouillon: 'Brouillon', images: 'Images', liens: 'Liens', telephone: 'Téléphone',
  formulaires: 'Formulaires', accessibilite: 'Accessibilité', referencement: 'Référencement', legal: 'Mentions légales',
};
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
      lignes.push('', `## ${FAMILLES[f] || f} (\`${f}\`)`);
    }
    lignes.push('', `### ${id}`, '', `**Niveau · Level :** ${NIVEAUX[r.niveau]}${r.ref ? `  \n**Référence · Reference :** ${r.ref}` : ''}`, '', echapper(r.fr), '', `*${echapper(r.en)}*`);
  }
  return `${lignes.join('\n')}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(new URL('../docs/', import.meta.url), { recursive: true });
  fs.writeFileSync(new URL('../docs/regles.md', import.meta.url), documentRegles());
  console.log('docs/regles.md écrit.');
}

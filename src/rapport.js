// Mise en forme du rapport pour le terminal.
import { CATALOGUE, URL_DOC, ancre } from './catalogue.js';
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

/** Retire les « / » de fin sans expression régulière (évite un ralentissement sur un chemin piégé). */
function sansBarresFinales(texte) {
  let fin = texte.length;
  while (fin > 0 && texte[fin - 1] === '/') fin--;
  return texte.slice(0, fin);
}

/** Annotations pour GitHub Actions : chaque problème s'affiche sur sa ligne, dans la demande de fusion. */
export function rapportGithub(resultat, { niveauMin = 'info', dossier = '' } = {}) {
  const ordre = ['alerte', 'avertissement', 'info'];
  const commandes = { alerte: 'error', avertissement: 'warning', info: 'notice' };
  const donnee = (texte) => String(texte).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  const propriete = (texte) => donnee(texte).replace(/:/g, '%3A').replace(/,/g, '%2C');
  const prefixe = dossier && dossier !== '.' ? `${sansBarresFinales(dossier.replace(/\\/g, '/'))}/` : '';
  return resultat.problemes
    .filter((p) => ordre.indexOf(p.niveau) <= ordre.indexOf(niveauMin))
    .map((p) => `::${commandes[p.niveau]} file=${propriete(prefixe + p.fichier)},line=${p.ligne ?? 1},title=${propriete(p.regle)}::${donnee(p.aide ? `${p.message} ${p.aide}` : p.message)}`)
    .join('\n');
}

/**
 * Rapport SARIF 2.1.0 : format standard lu par GitHub (onglet « Security and quality → Code scanning »),
 * GitLab, Azure DevOps et de nombreux éditeurs.
 */
export function rapportSarif(resultat, { dossier = '', version = '0.0.0' } = {}) {
  const niveaux = { alerte: 'error', avertissement: 'warning', info: 'note' };
  const prefixe = dossier && dossier !== '.' ? `${sansBarresFinales(dossier.replace(/\\/g, '/'))}/` : '';
  const regles = [...new Set(resultat.problemes.map((p) => p.regle))].sort();
  return {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'controle-site-fr',
            version,
            informationUri: 'https://github.com/Justok16/controle-site-fr',
            rules: regles.map((id) => ({
              id,
              name: id.replace(/[/-](\w)/g, (_, l) => l.toUpperCase()),
              ...(CATALOGUE[id] && {
                shortDescription: { text: CATALOGUE[id].en },
                fullDescription: { text: CATALOGUE[id].fr },
                defaultConfiguration: { level: niveaux[CATALOGUE[id].niveau] },
              }),
              helpUri: `${URL_DOC}#${ancre(id)}`,
              properties: { tags: [id.split('/')[0], ...(CATALOGUE[id]?.ref?.startsWith('WCAG') ? ['accessibility'] : [])] },
            })),
          },
        },
        results: resultat.problemes.map((p) => ({
          ruleId: p.regle,
          ruleIndex: regles.indexOf(p.regle),
          level: niveaux[p.niveau],
          message: { text: [p.message, p.extrait && `(${p.extrait})`, p.aide].filter(Boolean).join(' ') },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: encodeURI(prefixe + p.fichier) },
                region: { startLine: p.ligne ?? 1 },
              },
            },
          ],
        })),
      },
    ],
  };
}

/**
 * Rapport Markdown : résumé de tâche GitHub Actions ($GITHUB_STEP_SUMMARY),
 * commentaire de demande de fusion, ticket…
 */
export function rapportMarkdown(resultat, { niveauMin = 'info', max = 200 } = {}) {
  const ordre = ['alerte', 'avertissement', 'info'];
  const icones = { alerte: '🔴 Alerte', avertissement: '🟠 Attention', info: '🔵 Conseil' };
  const cellule = (texte) => String(texte ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\\/g, '&#92;').replace(/\|/g, '&#124;').replace(/\s+/g, ' ').trim();
  // Dans du code, GitHub ne lit que « \| ». Il faut un nombre impair de barres obliques, sinon la colonne est coupée.
  const barresDansCode = (texte) => texte.replace(/(\\*)\|/g, (_, obliques) => `${obliques}${obliques}\\|`);
  const { alerte, avertissement, info } = resultat.total;
  const n = resultat.pages.length;
  const lignes = [
    '## controle-site-fr',
    '',
    `${n} page${n > 1 ? 's' : ''} contrôlée${n > 1 ? 's' : ''} : **${alerte} alerte${alerte > 1 ? 's' : ''}**, ${avertissement} avertissement${avertissement > 1 ? 's' : ''}, ${info} conseil${info > 1 ? 's' : ''}.`,
    '',
  ];
  const visibles = resultat.problemes.filter((p) => ordre.indexOf(p.niveau) <= ordre.indexOf(niveauMin));
  if (visibles.length === 0) {
    lignes.push(alerte === 0 && avertissement === 0 ? '✅ Rien de bloquant : le site peut être mis en ligne.' : '✅ Rien à afficher à ce niveau.');
    return lignes.join('\n');
  }
  lignes.push('| Niveau | Fichier | Ligne | Problème | Règle |', '|---|---|---|---|---|');
  for (const p of visibles.slice(0, max)) {
    const code = p.extrait ? `\`${barresDansCode(String(p.extrait).replace(/`/g, "'")).replace(/\s+/g, ' ').trim()}\`` : '';
    const detail = [cellule(p.message), code, p.aide && cellule(p.aide)].filter(Boolean).join(' — ');
    lignes.push(`| ${icones[p.niveau]} | ${cellule(p.fichier)} | ${p.ligne ?? 1} | ${detail} | \`${p.regle}\` |`);
  }
  if (visibles.length > max) lignes.push('', `… et ${visibles.length - max} autres.`);
  return lignes.join('\n');
}

/** Empreinte hexadécimale de 128 bits (FNV-1a sur quatre graines), sans dépendance à Node : marche aussi dans le navigateur. */
function empreinte(texte) {
  return [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b]
    .map((graine) => {
      let h = graine >>> 0;
      for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 0x01000193) >>> 0;
      return h.toString(16).padStart(8, '0');
    })
    .join('');
}

const echapperXml = (texte) => String(texte).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
  // Caractères interdits en XML 1.0.
  // eslint-disable-next-line no-control-regex
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');

/**
 * Rapport JUnit XML : lu par Jenkins, GitLab (onglet « Tests »), Azure DevOps, CircleCI, Bitbucket…
 * Une suite par page, un cas en échec par problème, un cas réussi pour une page sans problème.
 */
export function rapportJunit(resultat, { niveauMin = 'info' } = {}) {
  const ordre = ['alerte', 'avertissement', 'info'];
  const visibles = resultat.problemes.filter((p) => ordre.indexOf(p.niveau) <= ordre.indexOf(niveauMin));
  const parFichier = new Map(resultat.pages.map((page) => [page, []]));
  for (const p of visibles) {
    if (!parFichier.has(p.fichier)) parFichier.set(p.fichier, []);
    parFichier.get(p.fichier).push(p);
  }
  const suites = [];
  let tests = 0;
  for (const [fichier, groupe] of parFichier) {
    const cas = groupe.length
      ? groupe.map((p) => {
          const detail = [p.message, p.aide, p.extrait && `Extrait : ${p.extrait}`, `${URL_DOC}#${ancre(p.regle)}`].filter(Boolean).join('\n');
          return `    <testcase name="${echapperXml(`${p.regle}${p.ligne ? ` (ligne ${p.ligne})` : ''}`)}" classname="${echapperXml(fichier)}" file="${echapperXml(fichier)}"${p.ligne ? ` line="${p.ligne}"` : ''}>\n      <failure message="${echapperXml(p.message)}" type="${p.niveau}">${echapperXml(detail)}</failure>\n    </testcase>`;
        })
      : [`    <testcase name="aucun problème" classname="${echapperXml(fichier)}" file="${echapperXml(fichier)}"/>`];
    const nombre = Math.max(groupe.length, 1);
    tests += nombre;
    suites.push(`  <testsuite name="${echapperXml(fichier)}" tests="${nombre}" failures="${groupe.length}" errors="0" skipped="0">\n${cas.join('\n')}\n  </testsuite>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<testsuites name="controle-site-fr" tests="${tests}" failures="${visibles.length}" errors="0">\n${suites.join('\n')}\n</testsuites>`;
}

/**
 * Rapport GitLab Code Quality (format Code Climate) : les problèmes apparaissent
 * directement dans les demandes de fusion GitLab.
 */
export function rapportGitlab(resultat, { niveauMin = 'info', dossier = '' } = {}) {
  const ordre = ['alerte', 'avertissement', 'info'];
  const gravites = { alerte: 'major', avertissement: 'minor', info: 'info' };
  const prefixe = dossier && dossier !== '.' ? `${sansBarresFinales(dossier.replace(/\\/g, '/'))}/` : '';
  const vus = new Map();
  return resultat.problemes
    .filter((p) => ordre.indexOf(p.niveau) <= ordre.indexOf(niveauMin))
    .map((p) => {
      // Empreinte stable sans le numéro de ligne : une ligne ajoutée plus haut ne fait pas un « nouveau » problème.
      const cle = [prefixe + p.fichier, p.regle, p.message, p.extrait || ''].join('\u0000');
      const rang = (vus.get(cle) || 0) + 1;
      vus.set(cle, rang);
      return {
        type: 'issue',
        check_name: p.regle,
        description: p.aide ? `${p.message} ${p.aide}` : p.message,
        categories: [p.regle.startsWith('typo') ? 'Style' : p.regle.startsWith('accessibilite') ? 'Compatibility' : 'Bug Risk'],
        severity: gravites[p.niveau],
        fingerprint: empreinte(`${cle}\u0000${rang}`),
        location: { path: prefixe + p.fichier, lines: { begin: p.ligne ?? 1 } },
      };
    });
}

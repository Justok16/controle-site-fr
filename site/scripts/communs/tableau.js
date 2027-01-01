// Un long tableau : un champ pour y trouver sa ligne et, sur téléphone, les premières lignes seulement tant que l'on ne demande pas la suite. Sans script, tout est affiché.
import { el } from './dom.js';

const PREMIERES = 6;
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** mots : { champ, exemple, tout(n), moins, compte(n, total), rien, nomSeul : ne chercher que dans la première colonne }. */
export function rendreCherchable(table, mots) {
  const lignes = [...table.tBodies[0].rows].map((tr) => ({ tr, texte: nu(mots.nomSeul ? tr.cells[0].textContent : tr.textContent) }));
  const total = lignes.length;
  const etroit = matchMedia('(max-width: 40rem)');
  const id = `${table.id}-filtre`;
  const champ = el('input');
  Object.assign(champ, { id, type: 'text', autocomplete: 'off', placeholder: mots.exemple });
  const etiquette = el('label', '', mots.champ);
  etiquette.htmlFor = id;
  const compte = el('p', 'discret');
  compte.setAttribute('role', 'status');
  const suite = el('button', 'lien');
  suite.type = 'button';
  suite.setAttribute('aria-controls', table.id);
  let deplie = false;

  const montrer = () => {
    const voulus = nu(champ.value).split(/\s+/).filter(Boolean);
    const trouvees = lignes.filter((l) => voulus.every((m) => l.texte.includes(m)));
    const replie = etroit.matches && !voulus.length && !deplie;
    for (const l of lignes) l.tr.hidden = !trouvees.includes(l) || (replie && trouvees.indexOf(l) >= PREMIERES);
    table.hidden = !trouvees.length;
    compte.textContent = voulus.length ? (trouvees.length ? mots.compte(trouvees.length, total) : mots.rien) : '';
    suite.hidden = !etroit.matches || voulus.length > 0;
    suite.textContent = replie ? mots.tout(total) : mots.moins;
    suite.setAttribute('aria-expanded', String(!replie));
  };
  champ.addEventListener('input', montrer);
  etroit.addEventListener('change', montrer);
  // Sur papier, tout le tableau.
  addEventListener('beforeprint', () => { for (const l of lignes) l.tr.hidden = false; });
  addEventListener('afterprint', montrer);
  suite.addEventListener('click', () => {
    deplie = !deplie;
    montrer();
    if (!deplie) champ.scrollIntoView({ block: 'center' }); // replié, le bouton remonte loin au-dessus : on y ramène le lecteur
  });
  table.before(el('div', 'champ chercher-ligne', etiquette, champ, compte));
  table.after(el('p', 'copies suite-tableau', suite));
  montrer();
}

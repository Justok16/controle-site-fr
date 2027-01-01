// Page en/eu-withdrawal-button-checker.html : cherche le bouton dans une boutique, et montre les mots officiels dans la langue choisie.
/* global ControleSiteFr */
import { el } from './communs/dom.js';
import { entourer as entourerLien } from './communs/exemple-retractation.js';
import { rendreCherchable } from './communs/tableau.js';
import { installerVerificateur } from './communs/verifier-retractation.js';

const $ = (id) => document.getElementById(id);

installerVerificateur({
  bilan: (pages) => ControleSiteFr.bilanUnion(pages),
  mots: { chercher: 'Find the button', lecture: 'Reading…', textes: 'Copy the missing texts' },
});

// --- L'exemple : la boutique parle la langue du client. Les mots viennent du tableau de la page, recopié du Journal officiel. ---
const choix = $('langue');
const mots = Object.fromEntries([...document.querySelectorAll('tr[data-langue]')].map((tr) => {
  const langue = tr.dataset.langue;
  const [lien, confirmer] = [...tr.querySelectorAll('td')].map((td) => td.textContent);
  return [langue, { lien, confirmer, phrase: document.querySelector(`dd[data-langue="${langue}"]`).textContent }];
}));
const aTrous = (texte) => texte.split(/(\[[^\]]+\])/).filter(Boolean).map((t) => (t[0] === '[' ? el('span', 'manque', t) : t));

const entourer = entourerLien($('d-lien'));

function parler(langue, doux) {
  const { lien, confirmer, phrase } = mots[langue];
  for (const [nom, contenu, texte] of [['lien', [lien], lien], ['confirmer', [confirmer], confirmer], ['phrase', aTrous(phrase), phrase]]) {
    const e = $(`d-${nom}`);
    e.replaceChildren(...contenu);
    e.lang = langue;
    $(`c-${nom}`).dataset.copier = texte;
    if (!doux) continue;
    e.classList.remove('change');
    void e.offsetWidth; // relance l'encre fraîche à chaque langue
    e.classList.add('change');
  }
  entourer();
}

// La langue du navigateur d'abord, si le client de l'exemple peut la parler.
const voulue = (navigator.languages || []).map((l) => (l === 'en-IE' ? l : l.slice(0, 2).toLowerCase())).find((l) => l !== 'en' && mots[l]);
if (voulue) choix.value = voulue;
parler(choix.value);
choix.addEventListener('change', () => parler(choix.value, true));
$('d-lien').addEventListener('click', (ev) => { ev.preventDefault(); $('d-nom').focus(); });
$('d-confirmer').addEventListener('click', () => {
  const maintenant = new Date();
  const quand = `${maintenant.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, ${String(maintenant.getHours()).padStart(2, '0')}:${String(maintenant.getMinutes()).padStart(2, '0')}`;
  $('d-recu').textContent = `Received on ${quand}. Nothing was sent: this is an example.`;
});

// --- Les deux longs tableaux : 24 langues, 24 pays. ---
const nombre = (un, plusieurs) => (n, total) => `${n} of ${total} ${n > 1 || total > 1 ? plusieurs : un}.`;
rendreCherchable($('table-words'), { champ: 'Find a language or a label', exemple: 'Polish', tout: (n) => `Show all ${n} rows`, moins: 'Show fewer rows', compte: nombre('row', 'rows'), rien: 'No row matches. Try the English name of the language.' });
rendreCherchable($('table-dates'), { champ: 'Find a country', nomSeul: true, exemple: 'Denmark', tout: (n) => `Show all ${n} countries`, moins: 'Show fewer countries', compte: nombre('country', 'countries'), rien: 'This country is not in the table. The note below says which laws are missing.' });

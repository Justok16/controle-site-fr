// Page en/eu-withdrawal-button-checker.html : cherche le bouton dans une boutique, et montre les mots officiels dans la langue choisie.
/* global ControleSiteFr */
import { el } from './communs/dom.js';
import { installerVerificateur } from './communs/verifier-retractation.js';

const $ = (id) => document.getElementById(id);

installerVerificateur({
  bilan: (pages) => ControleSiteFr.bilanUnion(pages),
  mots: { chercher: 'Find the button', lecture: 'Reading…', vide: 'Enter the address of your shop first, for example www.my-shop.com', textes: 'Copy the missing texts' },
});

// --- L'exemple : la boutique parle la langue du client. Les mots viennent du tableau de la page, recopié du Journal officiel. ---
const choix = $('langue');
const mots = Object.fromEntries([...document.querySelectorAll('tr[data-langue]')].map((tr) => {
  const langue = tr.dataset.langue;
  const [lien, confirmer] = [...tr.querySelectorAll('td')].map((td) => td.textContent);
  return [langue, { lien, confirmer, phrase: document.querySelector(`dd[data-langue="${langue}"]`).textContent }];
}));
const aTrous = (texte) => texte.split(/(\[[^\]]+\])/).filter(Boolean).map((t) => (t[0] === '[' ? el('span', 'manque', t) : t));

/** Un cercle ne peut pas entourer deux lignes sans barrer les mots : le crayon fait alors un trait dans la marge. */
const entourer = () => $('d-lien').parentElement.classList.toggle('deux-lignes', $('d-lien').getClientRects().length > 1);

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
addEventListener('resize', entourer);
document.fonts?.ready.then(entourer);
choix.addEventListener('change', () => parler(choix.value, true));
$('d-lien').addEventListener('click', (ev) => { ev.preventDefault(); $('d-nom').focus(); });
$('d-confirmer').addEventListener('click', () => {
  const maintenant = new Date();
  const quand = `${maintenant.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}, ${String(maintenant.getHours()).padStart(2, '0')}:${String(maintenant.getMinutes()).padStart(2, '0')}`;
  $('d-recu').textContent = `Received on ${quand}. Nothing was sent: this is an example.`;
});

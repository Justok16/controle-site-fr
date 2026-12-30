// Page regles.html : recherche et filtres. Sans script, toutes les règles sont affichées.
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const fiches = [...document.querySelectorAll('.regle')].map((noeud) => ({ noeud, texte: nu(noeud.textContent), niveau: noeud.dataset.niveau }));
const familles = [...document.querySelectorAll('.famille')];
const entrees = new Map([...document.querySelectorAll('[data-famille]')].map((li) => [li.dataset.famille, li]));
const champ = document.getElementById('filtre');
const boutons = [...document.querySelectorAll('[data-filtre]')];
const compte = document.getElementById('compte');
const depart = compte.textContent;
document.getElementById('recherche').hidden = false;

function filtrer() {
  const mots = nu(champ.value).split(/\s+/).filter(Boolean);
  const niveaux = new Set(boutons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.filtre));
  let n = 0;
  for (const f of fiches) {
    const visible = niveaux.has(f.niveau) && mots.every((m) => f.texte.includes(m));
    f.noeud.hidden = !visible;
    n += visible;
  }
  for (const f of familles) {
    const reste = f.querySelectorAll('.regle:not([hidden])').length;
    f.hidden = !reste;
    entrees.get(f.id).hidden = !reste;
    entrees.get(f.id).querySelector('span').textContent = reste;
  }
  compte.textContent = n === fiches.length ? depart : n ? `${n} règle${n > 1 ? 's' : ''} sur ${fiches.length}.` : 'Aucune règle ne correspond. Essayez un autre mot.';
}
champ.addEventListener('input', filtrer);
for (const b of boutons) b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); filtrer(); });

// Les 88 contrôles, une ligne chacun : recherche, filtres, et ouverture de la règle visée par un lien. Sans script, tout se déplie à la main.
const nu = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const anglais = document.documentElement.lang === 'en';
const fiches = [...document.querySelectorAll('.regle')].map((noeud) => ({ noeud, pli: noeud.querySelector('.pli'), texte: nu(noeud.textContent), niveau: noeud.dataset.niveau }));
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
  // Peu de réponses : elles s'ouvrent toutes seules. La recherche effacée, tout se referme.
  for (const f of fiches) f.pli.open = mots.length > 0 && n <= 3 && !f.noeud.hidden;
  for (const f of familles) {
    const reste = f.querySelectorAll('.regle:not([hidden])').length;
    f.hidden = !reste;
    entrees.get(f.id).hidden = !reste;
    entrees.get(f.id).querySelector('span').textContent = reste;
  }
  const reponse = anglais ? `${n} of ${fiches.length} checks.` : `${n} règle${n > 1 ? 's' : ''} sur ${fiches.length}.`;
  const rien = anglais ? 'No check matches. Try another word.' : 'Aucune règle ne correspond. Essayez un autre mot.';
  compte.textContent = n === fiches.length ? depart : n ? reponse : rien;
}
champ.addEventListener('input', filtrer);
for (const b of boutons) b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); filtrer(); });

// Un lien du rapport ou d'un moteur de recherche vise une règle : elle s'ouvre.
const ouvrirVisee = () => {
  const visee = location.hash.length > 1 && fiches.find((f) => f.noeud.id === decodeURIComponent(location.hash.slice(1)));
  if (!visee) return;
  visee.pli.open = true;
  visee.noeud.scrollIntoView({ block: 'start' });
};
addEventListener('hashchange', ouvrirVisee);
ouvrirVisee();

let fermees = [];
addEventListener('beforeprint', () => { fermees = fiches.filter((f) => !f.pli.open); for (const f of fermees) f.pli.open = true; });
addEventListener('afterprint', () => { for (const f of fermees) f.pli.open = false; });

// Commun à toutes les pages : menu sur téléphone, boutons « Copier ».
const menu = document.getElementById('menu');
const bouton = document.getElementById('bouton-menu');
if (menu && bouton) {
  const ouvrir = (oui) => { menu.classList.toggle('ouvert', oui); bouton.setAttribute('aria-expanded', String(oui)); };
  bouton.addEventListener('click', () => ouvrir(!menu.classList.contains('ouvert')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); bouton.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('.barre')) ouvrir(false); });
  // Le tiroir « Outils » se referme comme un menu : ailleurs, avec Échap, ou quand on le quitte au clavier.
  const tiroir = menu.querySelector('.tiroir details');
  if (tiroir) {
    document.addEventListener('click', (e) => { if (!tiroir.contains(e.target)) tiroir.open = false; });
    tiroir.addEventListener('focusout', (e) => { if (e.relatedTarget && !tiroir.contains(e.relatedTarget)) tiroir.open = false; });
    tiroir.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tiroir.open) { e.stopPropagation(); tiroir.open = false; tiroir.firstElementChild.focus(); } });
  }
}
// Sommaire : déplié quand il tient à côté du texte.
const large = matchMedia('(min-width: 62rem)');
const deplier = () => { for (const d of document.querySelectorAll('.sommaire details')) d.open = large.matches; };
deplier();
large.addEventListener('change', deplier);

const anglais = document.documentElement.lang === 'en';
for (const b of document.querySelectorAll('[data-copier], [data-car]')) {
  const etiquette = b.textContent;
  let retour;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copier ?? b.dataset.car);
      b.textContent = anglais ? 'Copied' : 'Copié';
    } catch {
      b.textContent = anglais ? 'Copy failed' : 'Copie impossible';
    }
    clearTimeout(retour);
    retour = setTimeout(() => { b.textContent = etiquette; }, 1600);
  });
}

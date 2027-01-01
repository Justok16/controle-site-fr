// Commun à toutes les pages : menu sur téléphone, boutons « Copier ».
import { selon } from './communs/langue.js';

const menu = document.getElementById('menu');
const bouton = document.getElementById('bouton-menu');
if (menu && bouton) {
  const ouvrir = (oui) => { menu.classList.toggle('ouvert', oui); bouton.setAttribute('aria-expanded', String(oui)); };
  bouton.addEventListener('click', () => ouvrir(!menu.classList.contains('ouvert')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) { ouvrir(false); bouton.focus(); } });
  document.addEventListener('click', (e) => { if (!e.target.closest('.barre') || e.target.closest('.menu a[href^="#"]')) ouvrir(false); });
  // Un tiroir (« Outils », les langues) se referme comme un menu : ailleurs, avec Échap, ou quand on le quitte au clavier.
  for (const tiroir of menu.querySelectorAll('.tiroir details')) {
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
// Le sommaire dit où l'on en est : la dernière partie commencée au-dessus du tiers haut de l'écran.
const liens = [...document.querySelectorAll('.sommaire a')];
if (liens.length > 1) {
  const parties = liens.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  let prevu = 0;
  const suivre = () => {
    prevu = 0;
    const i = parties.findLastIndex((h) => h && h.getBoundingClientRect().top < innerHeight / 3);
    liens.forEach((a, j) => { if (j === i) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  addEventListener('scroll', () => { prevu ||= requestAnimationFrame(suivre); }, { passive: true });
  suivre();
}
// Sur téléphone, l'exemple ouvert d'une liste de familles se replie : la liste tient alors sur un écran.
if (matchMedia('(max-width: 45.99rem)').matches) for (const d of document.querySelectorAll('details[name="familles"][open]')) d.open = false;

for (const b of document.querySelectorAll('[data-copier], [data-car]')) {
  const etiquette = b.textContent;
  let retour;
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copier ?? b.dataset.car);
      b.textContent = selon('Copié', 'Copied', 'Copiado', 'Kopiert');
    } catch {
      b.textContent = selon('Copie impossible', 'Copy failed', 'No se ha podido copiar', 'Kopieren nicht möglich');
    }
    clearTimeout(retour);
    retour = setTimeout(() => { b.textContent = etiquette; }, 1600);
  });
}

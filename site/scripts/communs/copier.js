/** Un bouton qui copie, puis le dit. fabrique : ce qu'il faut copier, lu au moment du clic. */
export function copierAvec(bouton, fabrique) {
  const nom = bouton.textContent;
  bouton.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(fabrique()); bouton.textContent = 'Copié'; } catch { bouton.textContent = 'Copie impossible'; }
    setTimeout(() => { bouton.textContent = nom; }, 1800);
  });
}

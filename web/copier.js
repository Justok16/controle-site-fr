// Boutons « copier un caractère » (fichier séparé : la politique de sécurité du site interdit les scripts dans le HTML).
(() => {
  for (const bouton of document.querySelectorAll('#caracteres button')) {
    const etiquette = bouton.textContent;
    bouton.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(bouton.dataset.car); bouton.textContent = 'Copié'; }
      catch { bouton.textContent = 'Copie impossible'; }
      setTimeout(() => { bouton.textContent = etiquette; }, 1500);
    });
  }
})();

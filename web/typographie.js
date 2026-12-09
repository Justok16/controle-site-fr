// Script de la page corriger-typographie.html (fichier séparé : la politique de sécurité du site interdit les scripts dans le HTML).
(() => {
  const $ = (id) => document.getElementById(id);
  const copier = async (texte, bouton, etiquette) => {
    try { await navigator.clipboard.writeText(texte); bouton.textContent = 'Copié'; }
    catch { bouton.textContent = 'Copie impossible'; }
    setTimeout(() => { bouton.textContent = etiquette; }, 1500);
  };
  $('corriger').addEventListener('click', () => {
    const zone = $('texte');
    const verdict = $('verdict');
    verdict.hidden = false;
    if (!zone.value.trim()) { verdict.className = 'verdict'; verdict.textContent = 'Collez d’abord votre texte.'; return; }
    const avant = zone.value;
    const apres = avant.split('\n').map((ligne) => ControleSiteFr.corrigerTexte(ligne)).join('\n');
    zone.value = apres;
    let changes = 0;
    const a = avant.split('\n'), b = apres.split('\n');
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) changes++;
    verdict.className = 'verdict' + (changes ? ' bon' : '');
    verdict.textContent = changes ? `Texte corrigé (${changes} ligne${changes > 1 ? 's modifiées' : ' modifiée'}). Copiez-le avec le bouton ci-dessus.` : 'Rien à corriger : la typographie est déjà bonne.';
    $('copier').hidden = !changes;
  });
  $('copier').addEventListener('click', (ev) => copier($('texte').value, ev.currentTarget, 'Copier le texte corrigé'));
  for (const bouton of document.querySelectorAll('#caracteres button')) {
    const etiquette = bouton.textContent;
    bouton.addEventListener('click', () => copier(bouton.dataset.car, bouton, etiquette));
  }
})();

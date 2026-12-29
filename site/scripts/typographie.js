// Page corriger-typographie.html.
/* global ControleSiteFr */
const $ = (id) => document.getElementById(id);
$('corriger').addEventListener('click', () => {
  const zone = $('texte');
  const verdict = $('verdict');
  verdict.hidden = false;
  if (!zone.value.trim()) { verdict.className = 'verdict'; verdict.textContent = 'Collez d’abord votre texte.'; return; }
  const avant = zone.value.split('\n');
  const apres = avant.map((ligne) => ControleSiteFr.corrigerTexte(ligne));
  zone.value = apres.join('\n');
  const changes = avant.filter((ligne, i) => ligne !== apres[i]).length;
  verdict.className = `verdict${changes ? ' bon' : ''}`;
  verdict.textContent = changes ? `Texte corrigé : ${changes} ligne${changes > 1 ? 's modifiées' : ' modifiée'}. Vous pouvez le copier.` : 'Rien à corriger : la typographie est déjà bonne.';
  $('copier').hidden = !changes;
});
let retour;
$('copier').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('texte').value); $('copier').textContent = 'Copié'; } catch { $('texte').select(); $('copier').textContent = 'Sélectionné : faites Ctrl+C'; }
  clearTimeout(retour);
  retour = setTimeout(() => { $('copier').textContent = 'Copier le texte corrigé'; }, 1800);
});

// Script de la page verifier-siret.html (fichier séparé : la politique de sécurité du site interdit les scripts dans le HTML).
(() => {
  const champ = document.getElementById('numero');
  const verdict = document.getElementById('verdict');
  const dire = (classe, texte, detail) => {
    verdict.className = 'verdict' + (classe ? ' ' + classe : '');
    verdict.textContent = texte;
    if (detail) { const s = document.createElement('small'); s.textContent = detail; verdict.append(s); }
  };
  const tva = (siren) => 'FR' + String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0') + siren;
  champ.addEventListener('input', () => {
    const brut = champ.value.trim();
    const chiffres = brut.replace(/[\s.\u00a0\u202f-]/g, '');
    if (!brut) return dire('', 'Le résultat s’affichera ici.');
    if (/\D/.test(chiffres)) return dire('faux', 'Un SIRET ne contient que des chiffres.');
    if (chiffres.length === 14) {
      return ControleSiteFr.siretValide(chiffres)
        ? dire('bon', 'SIRET bien formé : la clé de contrôle est juste.', 'SIREN de l’entreprise : ' + chiffres.slice(0, 9) + '. Numéro de TVA intracommunautaire calculé : ' + tva(chiffres.slice(0, 9)) + ' (si l’entreprise est assujettie à la TVA).')
        : dire('faux', 'SIRET mal formé : la clé de contrôle ne correspond pas.', 'Il y a sans doute une faute de frappe. Comparez chiffre par chiffre avec un document officiel.');
    }
    if (chiffres.length === 9) {
      return ControleSiteFr.sirenValide(chiffres)
        ? dire('bon', 'SIREN bien formé : la clé de contrôle est juste.', 'Numéro de TVA intracommunautaire calculé : ' + tva(chiffres) + ' (si l’entreprise est assujettie à la TVA).')
        : dire('faux', 'SIREN mal formé : la clé de contrôle ne correspond pas.', 'Il y a sans doute une faute de frappe.');
    }
    dire('', chiffres.length + ' chiffre' + (chiffres.length > 1 ? 's' : '') + ' saisi' + (chiffres.length > 1 ? 's' : '') + ' : il en faut 9 (SIREN) ou 14 (SIRET).');
  });
})();

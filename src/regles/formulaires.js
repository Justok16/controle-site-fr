// Formulaires : champs nommés, information sur les données personnelles.
export default {
  nom: 'formulaires',
  page(page, signaler) {
    const pourLabels = new Set(page.tous('label[for]').map((l) => l.getAttribute('for')));
    for (const champ of page.tous('input, select, textarea')) {
      const type = (champ.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue;
      // Champs cachés aux visiteurs (pièges à robots) : pas besoin d'étiquette.
      if (champ.hasAttribute('hidden') || champ.getAttribute('aria-hidden') === 'true' || champ.getAttribute('tabindex') === '-1' || /display\s*:\s*none/i.test(champ.getAttribute('style') || '')) continue;
      const id = champ.getAttribute('id');
      let dansLabel = false;
      for (let parent = champ.parentNode; parent; parent = parent.parentNode) {
        if (parent.rawTagName?.toLowerCase() === 'label') dansLabel = true;
      }
      const nomme = dansLabel || (id && pourLabels.has(id)) || champ.getAttribute('aria-label') || champ.getAttribute('aria-labelledby') || champ.getAttribute('title');
      if (!nomme) {
        signaler({ regle: 'formulaires/champ-sans-nom', niveau: 'avertissement', ligne: page.ligne(champ), message: 'Champ de formulaire sans étiquette (<label>) : un lecteur d’écran ne peut pas l’annoncer.', extrait: champ.getAttribute('name') || champ.getAttribute('placeholder') || type });
      }
    }

    for (const formulaire of page.tous('form')) {
      const collecte = formulaire.querySelectorAll('input, textarea').some((c) => {
        const type = (c.getAttribute('type') || 'text').toLowerCase();
        return ['email', 'tel', 'text'].includes(type) || c.rawTagName?.toLowerCase() === 'textarea';
      });
      if (!collecte) continue;
      const informe = page.tous('a[href]').some((a) => /confidentialit|donn[ée]es[- ]personnelles|rgpd|vie[- ]priv[ée]e|mentions[- ]l[ée]gales/i.test(`${a.getAttribute('href')} ${a.text}`));
      if (!informe) {
        signaler({ regle: 'formulaires/donnees-personnelles', niveau: 'avertissement', ligne: page.ligne(formulaire), message: 'Formulaire qui recueille des données personnelles, sans lien vers la politique de confidentialité.', aide: 'Le RGPD demande d’informer la personne au moment de la collecte (voir cnil.fr).' });
      }
    }
  },
};

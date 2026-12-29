// Formulaires : champs nommés, information sur les données personnelles.
import { estCache } from '../nom.js';

export default {
  nom: 'formulaires',
  page(page, signaler) {
    const pourLabels = new Set(page.tous('label[for]').map((l) => l.getAttribute('for')));
    for (const champ of page.tous('input, select, textarea')) {
      const type = (champ.getAttribute('type') || 'text').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].includes(type)) continue;
      // Champs cachés aux visiteurs (pièges à robots) : pas besoin d'étiquette.
      if (champ.getAttribute('tabindex') === '-1' || estCache(champ)) continue;
      const id = champ.getAttribute('id');
      let dansLabel = false;
      for (let parent = champ.parentNode; parent; parent = parent.parentNode) {
        if (parent.rawTagName?.toLowerCase() === 'label') dansLabel = true;
      }
      const nomme = dansLabel || (id && pourLabels.has(id)) || champ.getAttribute('aria-label') || champ.getAttribute('aria-labelledby') || champ.getAttribute('title');
      if (!nomme) {
        signaler({ regle: 'formulaires/champ-sans-nom', niveau: 'avertissement', ligne: page.ligne(champ), message: champ.getAttribute('placeholder')?.trim() ? 'Champ de formulaire sans étiquette (<label>) : le texte d’exemple (placeholder) disparaît dès qu’on écrit.' : 'Champ de formulaire sans étiquette (<label>) : un lecteur d’écran ne peut pas l’annoncer.', extrait: champ.getAttribute('name') || champ.getAttribute('placeholder') || type });
      }
    }

    for (const formulaire of page.tous('form')) {
      // Ne recueillent pas de données personnelles : la recherche dans le site et les calculs faits dans le navigateur
      // (champ texte à saisie numérique : nombre de dés, montant, âge…).
      const methode = (formulaire.getAttribute('method') || 'get').toLowerCase();
      const recherche =
        formulaire.getAttribute('role') === 'search' ||
        formulaire.querySelector('input[type="search"], input[name="s"], input[name="q"], input[name="search"], input[name="recherche"]') ||
        /SearchAction/.test(formulaire.getAttribute('itemtype') || '') ||
        /(?:^|\/)(?:search|recherche)(?:[/?.]|$)/i.test(formulaire.getAttribute('action') || '');
      const champs = formulaire.querySelectorAll('input, textarea');
      const contact = champs.some((c) => ['email', 'tel'].includes((c.getAttribute('type') || '').toLowerCase()) || c.rawTagName?.toLowerCase() === 'textarea');
      const texteLibre = champs.some((c) => (c.getAttribute('type') || 'text').toLowerCase() === 'text' && !/^(?:numeric|decimal)$/i.test(c.getAttribute('inputmode') || ''));
      if (!contact && (recherche || !texteLibre || (methode === 'get' && !formulaire.getAttribute('action')))) continue;
      const informe = page.tous('a[href]').some((a) => /confidentialit|donn[ée]es[-_ ]personnelles|protection[-_ ]des[-_ ]donn|rgpd|gdpr|privacy|vie[-_ ]priv[ée]e|mentions[-_ ]l[ée]gales/i.test(`${a.getAttribute('href')} ${a.text}`));
      if (!informe) {
        signaler({ regle: 'formulaires/donnees-personnelles', niveau: 'avertissement', ligne: page.ligne(formulaire), message: 'Formulaire qui recueille des données personnelles, sans lien vers la politique de confidentialité.', aide: 'Le RGPD demande d’informer la personne au moment de la collecte (voir cnil.fr).' });
      }
    }
  },
};

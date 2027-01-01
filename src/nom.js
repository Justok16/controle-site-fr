// Nom accessible et visibilité d'un élément, partagés par les règles liens, images, accessibilité et formulaires.
// Version simplifiée du calcul officiel : https://www.w3.org/TR/accname-1.2/

const propre = (texte) => (texte || '').replace(/\s+/g, ' ').trim();

/** Élément caché aux visiteurs et aux lecteurs d'écran (lui-même ou l'un de ses parents). */
export function estCache(element) {
  for (let e = element; e; e = e.parentNode) {
    if (e.nodeType !== 1 || !e.rawTagName) continue;
    if (e.rawTagName.toLowerCase() === 'template') return true; // modèle rempli plus tard par un script
    if (e.hasAttribute('hidden') || e.getAttribute('aria-hidden') === 'true' || /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(e.getAttribute('style') || '')) return true;
  }
  return false;
}

/** Le nom est posé par un script à l'ouverture de la page (WordPress, Alpine, Vue, Angular) : le code seul ne dit pas s'il manque. */
const NOM_PAR_SCRIPT = /^(?:(?:data-wp-bind--|x-bind:|v-bind:|:|ng-attr-|\[attr\.)(?:aria-label(?:ledby)?|title)\]?|data-wp-text|x-text|v-text|ng-bind)$/i;

/** Texte lu par un lecteur d'écran pour un lien ou un bouton ('' s'il n'y en a aucun). */
export function nomAccessible(element) {
  const direct = propre(element.text) || propre(element.getAttribute('aria-label')) || propre(element.getAttribute('aria-labelledby')) || propre(element.getAttribute('title'));
  if (direct) return direct;
  for (const enfant of element.querySelectorAll('[alt], [aria-label], [title]')) {
    const nom = propre(enfant.getAttribute('alt')) || propre(enfant.getAttribute('aria-label')) || propre(enfant.getAttribute('title'));
    if (nom) return nom;
  }
  const dessin = propre(element.querySelector('svg title')?.text);
  if (dessin) return dessin;
  return [element, ...element.querySelectorAll('*')].some((e) => Object.keys(e.attributes).some((a) => NOM_PAR_SCRIPT.test(a))) ? 'posé par un script' : '';
}

/** Décode %20, %C3%A9… sans jamais échouer sur une adresse mal écrite (« #100% »). */
export function decoder(texte) {
  try {
    return decodeURIComponent(texte);
  } catch {
    return texte;
  }
}

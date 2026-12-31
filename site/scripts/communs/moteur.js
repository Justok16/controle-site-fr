// L'outil complet pèse 360 Ko : il n'est chargé qu'au premier geste, pour que la page s'affiche sans attendre.
const { moteur: ADRESSE } = document.currentScript.dataset;
let moteur = null;
export const chargerMoteur = () => (moteur ||= new Promise((pret, rate) => {
  const s = document.createElement('script');
  s.src = ADRESSE;
  s.onload = pret;
  s.onerror = () => { moteur = null; s.remove(); rate(Object.assign(new Error('L’outil n’a pas pu se charger. Vérifiez votre connexion, puis recommencez.'), { clair: true })); };
  document.head.append(s);
}));
for (const geste of ['pointerdown', 'focusin', 'dragenter']) document.addEventListener(geste, () => chargerMoteur().catch(() => {}), { once: true, passive: true });

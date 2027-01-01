// Les vérificateurs existent en français et en anglais : les scripts communs suivent la langue de la page (<html lang="…">).
// Sur le serveur et dans les tests, il n'y a pas de page : c'est le français.
export const selon = (fr, en) => (globalThis.document?.documentElement.lang === 'en' ? en : fr);

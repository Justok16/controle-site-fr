// Les scripts communs servent des pages en quatre langues : chacun donne ses phrases dans cet ordre. Sans traduction, l'anglais.
const RANG = { fr: 0, en: 1, es: 2, de: 3 };
export const langue = () => { const l = globalThis.document?.documentElement.lang; return l in RANG ? l : 'fr'; };
export const selon = (...textes) => textes[RANG[langue()]] ?? textes[1] ?? textes[0];

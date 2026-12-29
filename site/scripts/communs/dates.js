/** « 29 décembre 2026 », « 1er juin 2024 ». fuseau : « UTC » pour une date sans heure, rien pour l'heure de la personne. */
export const enToutesLettres = (date, fuseau) => new Date(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: fuseau }).replace(/^1 /, '1er ');

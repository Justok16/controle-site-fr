// Les deux adresses de la version en ligne, écrites une seule fois. Le reste du projet les reprend ; un test vérifie les
// fichiers qui ne peuvent pas les importer (README, package.json, server.json, vercel.json).
/** Les pages : accueil, guides, règles. Servies par Cloudflare Pages, sans « .html » dans l'adresse. */
export const SITE = 'https://controle-site.dig16.fr/';
/** Le moteur : /api et /mcp. Servi par Vercel, qui renvoie ses anciennes pages vers SITE. */
export const SERVICE = 'https://controle-site-fr.vercel.app/';

/** Le code. */
export const DEPOT = 'https://github.com/Justok16/controle-site-fr';

/** L'adresse publique d'une page du dossier web/ : « en/index.html » devient « …/en/ », « guides.html » devient « …/guides ». */
export const adressePublique = (chemin) => SITE + chemin.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');

/** Preuve de propriété demandée par Google (Search Console) : même balise que sur dig16.fr, à garder sur l'accueil. Ce n'est pas un secret. */
export const PREUVE_GOOGLE = 'edqgJcbEigUg7RfXFAloX1oYoESSOVm4AU5oP8hzPsc';

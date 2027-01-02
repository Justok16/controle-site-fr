// Le facteur de l'extension : il va chercher les pages depuis le navigateur de la personne, sur son propre site.
// Il fait ici le travail de serveur/reseau.js. Rien ne passe par un autre serveur, sauf les liens vers d'autres sites, que WordPress interroge lui-même.
const DELAI = 30_000;

const limite = (signal, delai = DELAI) => {
  if (!signal) return AbortSignal.timeout(delai);
  return AbortSignal.any ? AbortSignal.any([signal, AbortSignal.timeout(delai)]) : signal; // Safari d'avant 2024
};

const ESSAIS = 3;
const TROP_VITE = [429, 503]; // « trop de demandes », « serveur débordé »
const sansWww = (nom) => nom.toLowerCase().replace(/^www\./, '');
const dormir = (ms, signal) => new Promise((ok, non) => {
  if (signal?.aborted) { non(signal.reason); return; }
  const fin = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => { clearTimeout(fin); non(signal.reason); }, { once: true });
});

/**
 * base : l'adresse du site.
 * avecConnexion(adresse) : vrai si la page ne se lit que connecté (un brouillon, un site en construction).
 * demanderA(adresse, signal) : interroge un autre site à travers WordPress. Rend { code, inconnu } ; code vaut 0 sans réponse.
 * attente : la première pause, en millisecondes, quand le serveur demande de ralentir.
 */
export function facteur({ base, avecConnexion, demanderA, aller = fetch, attente = 3000 }) {
  let ferme = false; // le site ne répond pas à un visiteur : il est lu avec la connexion de la personne
  let repos = Promise.resolve(); // le serveur a demandé de ralentir : toutes les demandes attendent
  const chezNous = new URL(base);

  /** « https://site.fr/x » depuis « https://www.site.fr » : la même page, mais le navigateur ne lit que l'adresse exacte du site. */
  const exacte = (adresse) => {
    const url = new URL(adresse);
    if (url.origin === chezNous.origin || sansWww(url.hostname) !== sansWww(chezNous.hostname)) return String(adresse);
    return new URL(url.pathname + url.search, chezNous).href;
  };
  async function appeler(demandee, method, signal, delai, patience = TROP_VITE) {
    const adresse = exacte(demandee);
    for (let essai = 1; ; essai++) {
      await repos;
      const reponse = await aller(adresse, {
        method,
        signal: limite(signal, delai),
        cache: 'no-store',
        credentials: ferme || avecConnexion(adresse) ? 'same-origin' : 'omit',
        headers: { 'X-Controle-Site-Fr': '1' }, // WordPress retire alors sa barre d'administration
      });
      if (!patience.includes(reponse.status) || essai === ESSAIS) return reponse;
      const voulue = Number(reponse.headers.get('retry-after')) * 1000;
      repos = dormir(Math.min(voulue || attente * essai, 30_000), signal);
      repos.catch(() => {}); // arrêt demandé : rendu par « await repos »
    }
  }

  const ailleursVus = new Map(); // adresse → sa réponse

  async function telecharger(adresse, { html = true, signal, patience } = {}) {
    const reponse = await appeler(adresse, 'GET', signal, DELAI, patience);
    if (!reponse.ok) throw Object.assign(new Error(`La page a répondu par une erreur (${reponse.status}).`), { code: reponse.status });
    if (html && !/html/i.test(reponse.headers.get('content-type') || '')) throw Object.assign(new Error('Cette adresse ne renvoie pas une page.'), { pasUnePage: true });
    return { url: reponse.redirected ? reponse.url : exacte(adresse), texte: await reponse.text(), entetes: Object.fromEntries(reponse.headers) };
  }

  return {
    chezNous, exacte,
    estFerme: () => ferme,
    async ouvrir(adresse, signal) {
      try { return await telecharger(adresse, { signal, patience: [429] }); } catch (erreur) {
        if (signal.aborted || erreur.code === 404) throw erreur;
        ferme = true; // un site en construction, protégé ou en maintenance
        return telecharger(adresse, { signal });
      }
    },
    adresseSure: async (adresse) => new URL(adresse),
    telecharger,
    async interroger(adresse, methode, signal, { ailleurs = false } = {}) {
      if (ailleurs) {
        // WordPress a déjà demandé deux fois avant de conclure : la deuxième question reçoit la même réponse.
        if (!ailleursVus.has(adresse)) ailleursVus.set(adresse, demanderA(adresse, signal));
        const { code, inconnu } = await ailleursVus.get(adresse);
        if (inconnu) throw Object.assign(new Error('Nom de domaine inconnu.'), { inconnu: true });
        if (!code) throw new Error('Pas de réponse : on ne conclut pas.');
        return { code, taille: 0 };
      }
      const r = await appeler(adresse, methode, signal, 15_000);
      if (methode === 'GET') r.body?.cancel().catch(() => {});
      return { code: r.status, taille: Number(r.headers.get('content-length')) || 0 };
    },
    async lireRobots(base, { signal } = {}) {
      try {
        const { texte } = await telecharger(new URL('/robots.txt', base).href, { html: false, signal });
        return /<html/i.test(texte) ? null : texte.slice(0, 100_000);
      } catch { return null; }
    },
    controlerHebergement: async () => ({ constats: [], vus: [] }),
    chercherEntreprise: async () => null,
  };
}

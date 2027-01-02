// Un lien répond-il encore ? Les mêmes questions que pendant la relecture de tout le site (serveur/parcours.js), pour une seule adresse.
/* global wp */
const disparue = (code) => code === 404 || code === 410;

/** Un autre site répond-il encore ? WordPress pose la question, le navigateur n'en a pas le droit. */
export async function demanderA(adresse, signal) {
  try {
    return await wp.apiFetch({ path: '/controle-site-fr/v1/lien', method: 'POST', data: { adresse }, signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    return { code: 0 }; // adresse refusée ou réponse perdue : on ne conclut pas
  }
}

/** Rend { casse: pourquoi } si la page n'existe plus, { muet: true } sans réponse, {} si tout va bien. outils : le facteur. */
export async function verifierLien(adresse, outils, signal) {
  const { origin } = outils.chezNous;
  const ailleurs = new URL(outils.exacte(adresse)).origin !== origin;
  try {
    let { code } = await outils.interroger(adresse, 'HEAD', signal, { ailleurs });
    if (disparue(code) && !ailleurs) ({ code } = await outils.interroger(adresse, 'GET', signal)); // certains serveurs refusent HEAD
    if (!disparue(code)) return {};
    return { casse: ailleurs ? `cette page n’existe plus (erreur ${code}).` : `un visiteur n’y trouve rien (erreur ${code}). La page a été supprimée, déplacée, ou n’est pas encore publiée.` };
  } catch (erreur) {
    return erreur.inconnu ? { casse: 'ce site n’existe plus, son nom de domaine est inconnu.' } : { muet: true };
  }
}

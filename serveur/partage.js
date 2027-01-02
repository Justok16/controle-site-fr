// Cent personnes demandent le même site au même moment (une vidéo, un article) : il n'est lu qu'une fois, et chacune reçoit toute la lecture.
// Une lecture finie reste quelques minutes dans la mémoire de la machine, jamais sur un disque. « frais » en demande une neuve.

/**
 * lancer(envoyer, signal) fait une vraie lecture ; il peut échouer avant le premier évènement.
 * Rend suivre(cle, lancer, ecrire, { signal, frais, permis }).
 *   ecrire(evenement, age) : age, en secondes, d'une lecture déjà finie ; 0 si elle est en cours.
 *   permis() : appelé avant une vraie lecture seulement ; il lève une erreur pour la refuser.
 */
export function creerPartage({ duree = 180_000, places = 40, poids = 60_000_000, maintenant = Date.now } = {}) {
  const lectures = new Map(); // clé → { evenements, octets, debut, fini, erreur, lecteurs, arret, reveils }

  const alleger = () => {
    for (const [cle, l] of lectures) if (l.fini && maintenant() - l.fini > duree) lectures.delete(cle);
    let total = [...lectures.values()].reduce((n, l) => n + l.octets, 0);
    for (const [cle, l] of lectures) { // de la plus ancienne à la plus récente
      if (lectures.size <= places && total <= poids) break;
      if (!l.fini) continue;
      lectures.delete(cle);
      total -= l.octets;
    }
  };

  function demarrer(cle, lancer) {
    const l = { evenements: [], octets: 0, fini: 0, erreur: null, lecteurs: 0, arret: new AbortController(), reveils: [] };
    const reveiller = () => { for (const r of l.reveils.splice(0)) r(); };
    const oublier = () => { if (lectures.get(cle) === l) lectures.delete(cle); };
    lectures.set(cle, l);
    const envoyer = async (e) => { l.evenements.push(e); l.octets += (e.html?.length || 0) + 300; reveiller(); };
    l.travail = (async () => {
      try {
        await lancer(envoyer, l.arret.signal);
        // Une lecture coupée en route (délai, panne) se montre, mais ne se garde pas : la prochaine fera peut-être mieux.
        if (l.evenements.at(-1)?.type !== 'fin' || l.evenements.at(-1).interrompu) oublier();
      } catch (erreur) {
        l.erreur = erreur;
        oublier();
      }
      l.fini = maintenant();
      reveiller();
      alleger();
    })();
    return l;
  }

  return async function suivre(cle, lancer, ecrire, { signal, frais = false, permis = () => {} } = {}) {
    alleger();
    let l = lectures.get(cle);
    // Une lecture en cours est fraîche : même « frais » la suit.
    if (!l || (frais && l.fini)) { permis(); l = demarrer(cle, lancer); }
    const age = l.fini ? Math.max(1, Math.round((maintenant() - l.fini) / 1000)) : 0;
    l.lecteurs++;
    let reveil = () => {};
    const partir = () => reveil();
    signal?.addEventListener('abort', partir, { once: true });
    try {
      for (let i = 0; ; i++) {
        while (i >= l.evenements.length && !l.fini && !signal?.aborted) await new Promise((ok) => { reveil = ok; l.reveils.push(ok); });
        if (signal?.aborted) return;
        if (i >= l.evenements.length) break;
        await ecrire(l.evenements[i], age);
      }
      if (l.erreur) throw l.erreur;
    } finally {
      signal?.removeEventListener('abort', partir);
      l.lecteurs--;
      // Plus personne n'attend : on arrête de lire ce site.
      if (!l.lecteurs && !l.fini) { l.arret.abort(); if (lectures.get(cle) === l) lectures.delete(cle); }
    }
  };
}

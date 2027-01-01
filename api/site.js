// Version en ligne : relit un site entier et raconte au fur et à mesure, une ligne JSON par évènement. Voir serveur/site.js
// ?url=… : l'adresse. ?mode=liens : plus de pages, sans leur code (page « liens cassés »). ?mode=google : les pages, sans ouvrir leurs liens.
// ?mode=vente : les conditions de vente et la rétractation d'abord, en dix pages.
import { relireSite } from '../serveur/site.js';
import { preparer, TROP_SOUVENT, tropSouvent } from '../serveur/service.js';

const MODES = { site: { pages: 25, liens: 220, budget: 45_000 }, liens: { pages: 60, liens: 500, budget: 100_000, avecHtml: false }, google: { pages: 25, liens: 0, budget: 45_000 }, vente: { pages: 10, liens: 0, budget: 30_000 } };

export default async function handler(req, res) {
  const { demande, parametres } = preparer(req, res, 'application/x-ndjson; charset=utf-8');
  if (!demande) return undefined;
  if (tropSouvent(demande)) {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.status(429).end(JSON.stringify({ erreur: TROP_SOUVENT }));
  }
  const arret = new AbortController();
  res.on('close', () => arret.abort()); // la personne est partie : on arrête de lire son site
  let commence = false;
  const envoyer = async (evenement) => {
    if (arret.signal.aborted) return;
    if (!commence) { commence = true; res.status(200); }
    if (!res.write(`${JSON.stringify(evenement)}\n`)) await new Promise((ok) => { res.once('drain', ok); res.once('close', ok); });
  };
  try {
    await relireSite(demande, envoyer, { signal: arret.signal, ...(Object.hasOwn(MODES, parametres.get('mode')) ? MODES[parametres.get('mode')] : MODES.site) });
  } catch (erreur) {
    if (!commence) {
      res.setHeader('content-type', 'application/json; charset=utf-8');
      return res.status(422).end(JSON.stringify({ erreur: erreur.message }));
    }
    await envoyer({ type: 'erreur', message: 'La lecture du site s’est arrêtée en route.' });
  }
  return res.end();
}

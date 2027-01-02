// Version en ligne : relit un site entier et raconte au fur et à mesure, une ligne JSON par évènement. Voir serveur/site.js
// ?url=… : l'adresse. ?mode=liens : plus de pages, sans leur code (page « liens cassés »). ?mode=google : les pages, sans ouvrir leurs liens.
// ?mode=vente : les conditions de vente et la rétractation d'abord, en dix pages.
// Une même adresse demandée par plusieurs personnes n'est lue qu'une fois : serveur/partage.js. ?frais=1 : relire pour de bon.
import { creerPartage } from '../serveur/partage.js';
import { relireSite } from '../serveur/site.js';
import { cleDAdresse, preparer, TROP_SOUVENT, tropSouvent } from '../serveur/service.js';

const MODES = { site: { pages: 25, liens: 220, budget: 45_000 }, liens: { pages: 60, liens: 500, budget: 100_000, avecHtml: false }, google: { pages: 25, liens: 0, budget: 45_000 }, vente: { pages: 10, liens: 0, budget: 30_000 } };

const suivre = creerPartage();

export default async function handler(req, res) {
  const { demande, parametres } = preparer(req, res, 'application/x-ndjson; charset=utf-8');
  if (!demande) return undefined;
  const mode = Object.hasOwn(MODES, parametres.get('mode')) ? parametres.get('mode') : 'site';
  const depart = new AbortController();
  res.on('close', () => depart.abort()); // la personne est partie
  let commence = false;
  const ecrire = async (evenement, age = 0) => {
    if (depart.signal.aborted) return;
    if (!commence) { commence = true; res.status(200); }
    const recit = age && evenement.type === 'depart' ? { ...evenement, age } : evenement;
    if (!res.write(`${JSON.stringify(recit)}\n`)) await new Promise((ok) => { res.once('drain', ok); res.once('close', ok); });
  };
  const refuser = (code, erreur) => {
    res.setHeader('content-type', 'application/json; charset=utf-8');
    return res.status(code).end(JSON.stringify({ erreur }));
  };
  const permis = () => { if (tropSouvent(demande)) throw Object.assign(new Error(TROP_SOUVENT), { trop: true }); };
  try {
    await suivre(`${mode} ${cleDAdresse(demande)}`, (envoyer, signal) => relireSite(demande, envoyer, { signal, ...MODES[mode] }), ecrire, { signal: depart.signal, frais: parametres.get('frais') === '1', permis });
  } catch (erreur) {
    if (!commence) return refuser(erreur.trop ? 429 : 422, erreur.message);
    await ecrire({ type: 'erreur', message: 'La lecture du site s’est arrêtée en route.' });
  }
  return res.end();
}

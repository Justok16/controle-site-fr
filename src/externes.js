// Option --externe : vérifie les liens vers d'autres sites (seule partie de l'outil qui se connecte à internet).
import fs from 'node:fs';
import path from 'node:path';
import { lirePage } from './page.js';

const NIVEAUX = ['alerte', 'avertissement', 'info'];
const compter = (problemes) => {
  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  return total;
};

const CODES_PROTEGES = new Set([401, 403, 405, 429, 999]); // le site existe mais refuse les robots : on ne conclut pas
const CODES_DISPARUS = new Set([404, 410]);
const SELECTEURS = [['a[href]', 'href'], ['img[src]', 'src'], ['link[rel~="stylesheet"]', 'href'], ['script[src]', 'src'], ['source[src]', 'src'], ['iframe[src]', 'src']];

/** Liste les adresses http(s) de chaque page, avec la ligne où elles apparaissent. */
export function listerLiensExternes(pages) {
  const parAdresse = new Map();
  for (const page of pages) {
    for (const [selecteur, attribut] of SELECTEURS) {
      for (const element of page.tous(selecteur)) {
        const brute = (element.getAttribute(attribut) || '').trim();
        const absolue = brute.startsWith('//') ? `https:${brute}` : brute;
        if (!/^https?:\/\/[^/\s]/i.test(absolue)) continue;
        let adresse;
        try {
          const url = new URL(absolue);
          url.hash = '';
          adresse = url.href;
        } catch {
          continue;
        }
        if (!parAdresse.has(adresse)) parAdresse.set(adresse, []);
        parAdresse.get(adresse).push({ fichier: page.fichier, ligne: page.ligne(element), brute });
      }
    }
  }
  return parAdresse;
}

const ERREURS = {
  ENOTFOUND: 'nom de domaine inconnu',
  EAI_AGAIN: 'nom de domaine introuvable pour le moment',
  ECONNREFUSED: 'connexion refusée',
  ECONNRESET: 'connexion coupée',
  ETIMEDOUT: 'délai dépassé',
  CERT_HAS_EXPIRED: 'certificat de sécurité expiré',
  ERR_TLS_CERT_ALTNAME_INVALID: 'certificat de sécurité qui ne correspond pas au site',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'certificat de sécurité non reconnu',
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: 'certificat de sécurité non reconnu',
};

async function interroger(adresse, { delai, agent, methode }) {
  const controleur = new AbortController();
  const minuterie = setTimeout(() => controleur.abort(), delai);
  try {
    const reponse = await fetch(adresse, {
      method: methode,
      redirect: 'follow',
      signal: controleur.signal,
      headers: { 'user-agent': agent, accept: 'text/html,application/xhtml+xml,*/*;q=0.8' },
    });
    await reponse.body?.cancel().catch(() => {});
    return { code: reponse.status };
  } catch (erreur) {
    return { erreur: controleur.signal.aborted ? `aucune réponse en ${Math.round(delai / 1000)} s` : (ERREURS[erreur.cause?.code] || erreur.cause?.code || erreur.message) };
  } finally {
    clearTimeout(minuterie);
  }
}

/** Interroge une adresse : HEAD d'abord, puis GET si le serveur refuse HEAD. */
export async function verifierAdresse(adresse, options = {}) {
  const reglages = { delai: options.delai ?? 10000, agent: options.agent ?? 'controle-site-fr (+https://github.com/Justok16/controle-site-fr)' };
  let resultat = await interroger(adresse, { ...reglages, methode: 'HEAD' });
  if (resultat.erreur || resultat.code >= 400) resultat = await interroger(adresse, { ...reglages, methode: 'GET' });
  return resultat;
}

async function enParallele(elements, limite, travail) {
  const resultats = new Array(elements.length);
  let suivant = 0;
  const ouvriers = Array.from({ length: Math.min(limite, elements.length) }, async () => {
    while (suivant < elements.length) {
      const i = suivant++;
      resultats[i] = await travail(elements[i]);
    }
  });
  await Promise.all(ouvriers);
  return resultats;
}

/**
 * Ajoute au résultat de controlerDossier (sans le modifier) les liens externes cassés.
 * Chaque adresse n'est testée qu'une fois, `parallele` requêtes à la fois au maximum.
 */
export async function controlerLiensExternes(resultat, options = {}) {
  const pages = resultat.pages.map((fichier) => lirePage(fs.readFileSync(path.join(resultat.dossier, fichier), 'utf8'), fichier));
  const ignorer = options.ignorer || [];
  const ignoree = (regle) => ignorer.some((motif) => regle === motif || regle.startsWith(`${motif}/`));
  const parAdresse = listerLiensExternes(pages);
  const domainesIgnores = (options.externesIgnores || []).map((d) => d.toLowerCase().replace(/^www\./, ''));
  const adresses = [...parAdresse.keys()].filter((adresse) => {
    const hote = new URL(adresse).hostname.toLowerCase().replace(/^www\./, '');
    return !domainesIgnores.some((d) => hote === d || hote.endsWith(`.${d}`));
  });
  const verifier = options.verifier || verifierAdresse;
  const reponses = await enParallele(adresses, options.parallele ?? 8, (adresse) => verifier(adresse, options));

  const nouveaux = [];
  adresses.forEach((adresse, i) => {
    const { code, erreur } = reponses[i];
    let probleme;
    if (erreur) {
      probleme = { regle: 'liens/externe-injoignable', niveau: 'avertissement', message: `Site qui ne répond pas (${erreur}).`, aide: 'Vérifier l’adresse : le site a peut-être fermé ou changé de nom.' };
    } else if (CODES_DISPARUS.has(code)) {
      probleme = { regle: 'liens/externe-introuvable', niveau: 'alerte', message: `Lien externe cassé : la page n’existe plus (erreur ${code}).` };
    } else if (code >= 500) {
      probleme = { regle: 'liens/externe-erreur', niveau: 'avertissement', message: `Le site visé est en panne (erreur ${code}).`, aide: 'Réessayer plus tard avant de corriger.' };
    } else if (code >= 400 && !CODES_PROTEGES.has(code)) {
      probleme = { regle: 'liens/externe-erreur', niveau: 'avertissement', message: `Le site visé répond par une erreur ${code}.` };
    }
    if (!probleme || ignoree(probleme.regle)) return;
    for (const { fichier, ligne, brute } of parAdresse.get(adresse)) nouveaux.push({ fichier, ligne, ...probleme, extrait: brute });
  });

  const problemes = [...resultat.problemes, ...nouveaux].sort(
    (a, b) => a.fichier.localeCompare(b.fichier) || (a.ligne || 0) - (b.ligne || 0) || NIVEAUX.indexOf(a.niveau) - NIVEAUX.indexOf(b.niveau),
  );
  return { ...resultat, problemes, total: compter(problemes), externes: { adresses: adresses.length, cassees: nouveaux.length } };
}

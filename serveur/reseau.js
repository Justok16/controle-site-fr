// Tout ce que l'outil en ligne lit sur internet passe par ici : adresse vérifiée, taille et durée limitées, redirections revérifiées une à une.
// Ce code n'enregistre rien (l'hébergeur garde une heure son journal technique). Seule la lecture d'un site entier reste trois minutes en mémoire : voir partage.js.
import dns from 'node:dns/promises';
import net from 'node:net';
import tls from 'node:tls';
import { SITE } from '../src/adresse.js';
import { hote } from './adresses.js';

const TAILLE_MAX = 2_000_000; // 2 Mo
const DELAI = 8000;
const DELAI_LIEN = 5000;
export const AGENT = `controle-site-fr (+${SITE})`;

function adressePrivee(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || a >= 224;
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith('::ffff:')) return adressePrivee(v6.slice(7));
  return v6 === '::' || v6 === '::1' || /^f[cd]/.test(v6) || /^fe[89ab]/.test(v6) || v6.startsWith('ff') || v6.startsWith('64:ff9b:') || v6.startsWith('2001:db8:');
}

/** Refuse tout ce qui n'est pas un site public (réseau interne, adresse IP, port inhabituel). */
export async function adresseSure(texte) {
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(texte) ? texte : `https://${texte}`);
  } catch {
    throw new Error('Adresse illisible. Exemple : https://www.mon-site.fr');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Seules les adresses http et https sont acceptées.');
  if (url.username || url.password) throw new Error('Adresse refusée.');
  if (url.port && !['80', '443'].includes(url.port)) throw new Error('Adresse refusée : port inhabituel.');
  const nom = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(nom) || !nom.includes('.') || /\.(local|localhost|internal|lan|home|test|invalid|example)$/i.test(nom)) throw new Error('Adresse refusée : il faut le nom d’un site public.');
  let adresses;
  try {
    adresses = await dns.lookup(nom, { all: true });
  } catch (erreur) {
    // ENOTFOUND : ce nom n'existe pas. Le reste (EAI_AGAIN…) est une panne passagère : on ne conclut pas.
    throw Object.assign(new Error('Site introuvable : vérifiez l’adresse.', { cause: erreur }), { inconnu: erreur.code === 'ENOTFOUND' });
  }
  if (!adresses.length || adresses.some((a) => adressePrivee(a.address))) throw new Error('Adresse refusée : il faut le nom d’un site public.');
  return url;
}

async function lire(reponse) {
  const lecteur = reponse.body?.getReader();
  if (!lecteur) return new Uint8Array();
  const morceaux = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    total += value.length;
    if (total > TAILLE_MAX) {
      await lecteur.cancel();
      throw new Error('Page trop lourde (plus de 2 Mo).');
    }
    morceaux.push(value);
  }
  const octets = new Uint8Array(total);
  let position = 0;
  for (const m of morceaux) {
    octets.set(m, position);
    position += m.length;
  }
  return octets;
}

/** Le texte d'une page, dans le codage qu'elle annonce : les vieux sites n'écrivent pas leurs accents en UTF-8. */
export function enTexte(octets, typeDeContenu) {
  let jeu = /charset=["']?([\w-]+)/i.exec(typeDeContenu || '')?.[1];
  if (!jeu) jeu = /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(octets.subarray(0, 2048)))?.[1];
  try {
    return new TextDecoder(jeu || 'utf-8').decode(octets);
  } catch {
    return new TextDecoder('utf-8').decode(octets);
  }
}

const signalDe = (signal, delai) => (signal ? AbortSignal.any([signal, AbortSignal.timeout(delai)]) : AbortSignal.timeout(delai));

/** Télécharge une adresse en revérifiant chaque redirection. Rend { url, texte, entetes, duree }. */
export async function telecharger(depart, { html = true, signal } = {}) {
  let url = depart;
  for (let saut = 0; saut < 6; saut++) {
    const debut = Date.now();
    const reponse = await fetch(url, { redirect: 'manual', signal: signalDe(signal, DELAI), headers: { 'user-agent': AGENT, accept: html ? 'text/html,application/xhtml+xml' : 'text/plain,*/*;q=0.5', 'accept-language': 'fr' } });
    const duree = Date.now() - debut;
    if (reponse.status >= 300 && reponse.status < 400 && reponse.headers.get('location')) {
      await reponse.body?.cancel().catch(() => {});
      url = await adresseSure(new URL(reponse.headers.get('location'), url).href);
      continue;
    }
    const type = reponse.headers.get('content-type') || '';
    if (!reponse.ok) {
      await reponse.body?.cancel().catch(() => {});
      throw Object.assign(new Error(`Le site a répondu par une erreur (${reponse.status}).`), { code: reponse.status, url: url.href });
    }
    if (html && !/html/i.test(type)) {
      await reponse.body?.cancel().catch(() => {});
      throw Object.assign(new Error('Cette adresse ne renvoie pas une page HTML.'), { pasUnePage: true });
    }
    return { url: url.href, texte: enTexte(await lire(reponse), type), entetes: Object.fromEntries(reponse.headers), duree };
  }
  throw new Error('Trop de redirections.');
}

/** Une seule demande, sans suivre la redirection. Rend { code, entetes, suite }. */
export async function demander(url, { methode = 'GET', signal, delai = DELAI } = {}) {
  const reponse = await fetch(url, { method: methode, redirect: 'manual', signal: signalDe(signal, delai), headers: { 'user-agent': AGENT, accept: '*/*', 'accept-language': 'fr' } });
  await reponse.body?.cancel().catch(() => {});
  const suite = reponse.status >= 300 && reponse.status < 400 ? reponse.headers.get('location') : null;
  return { code: reponse.status, entetes: Object.fromEntries(reponse.headers), suite: suite && new URL(suite, url).href };
}

/** Suit les redirections, en revérifiant chacune. Rend { code, taille, url }. Un lien interne qui mène à un autre site n'est pas cassé. */
export async function interroger(adresse, methode, signal, { ailleurs = false } = {}) {
  let url = await adresseSure(adresse);
  const depart = hote(url);
  for (let saut = 0; saut < 6; saut++) {
    const r = await demander(url, { methode, signal, delai: DELAI_LIEN });
    if (!r.suite) return { code: r.code, taille: Number(r.entetes['content-length']) || 0, url: url.href };
    url = await adresseSure(r.suite);
    if (!ailleurs && hote(url) !== depart) return { code: 200, taille: 0, url: url.href };
  }
  return { code: 0, taille: 0, url: url.href };
}

/** Le certificat présenté par un site : { debut, fin, emetteur }, ou null si la lecture échoue. */
export function certificat(nom, delai = 5000) {
  return new Promise((ok) => {
    let prise;
    const rendre = (valeur) => { prise?.destroy(); ok(valeur); };
    try {
      prise = tls.connect({ host: nom, port: 443, servername: nom, timeout: delai }, () => {
        const c = prise.getPeerCertificate();
        rendre(c?.valid_to ? { debut: new Date(c.valid_from).toISOString(), fin: new Date(c.valid_to).toISOString(), emetteur: String([c.issuer?.O].flat()[0] || '') } : null);
      });
      prise.on('error', () => rendre(null));
      prise.on('timeout', () => rendre(null));
    } catch {
      ok(null);
    }
  });
}

const CERTIFICATS = {
  CERT_HAS_EXPIRED: 'Le certificat de sécurité du site a expiré : les visiteurs voient un avertissement à la place du site.',
  ERR_TLS_CERT_ALTNAME_INVALID: 'Le certificat de sécurité du site est fait pour un autre nom : les visiteurs voient un avertissement à la place du site.',
  DEPTH_ZERO_SELF_SIGNED_CERT: 'Le certificat de sécurité du site n’est reconnu par aucun navigateur : les visiteurs voient un avertissement à la place du site.',
  SELF_SIGNED_CERT_IN_CHAIN: 'Le certificat de sécurité du site n’est reconnu par aucun navigateur : les visiteurs voient un avertissement à la place du site.',
};
/** Vrai si la demande a échoué à cause du certificat ou d'un refus de connexion en https. */
export const echecHttps = (erreur) => Boolean(CERTIFICATS[erreur.cause?.code]) || /^(?:ECONNREFUSED|EPROTO|UNABLE_TO_VERIFY_LEAF_SIGNATURE|ERR_SSL)/.test(erreur.cause?.code || '');

/** Toute erreur devient un message clair en français, prêt à afficher. */
export function enClair(erreur) {
  if (erreur.name === 'TimeoutError' || erreur.name === 'AbortError') return new Error('Le site met trop de temps à répondre.', { cause: erreur });
  if (CERTIFICATS[erreur.cause?.code]) return new Error(CERTIFICATS[erreur.cause.code], { cause: erreur });
  if ([401, 403, 429, 503].includes(erreur.code)) return new Error(`Ce site refuse la lecture automatique (erreur ${erreur.code}). Relisez plutôt son dossier, ou collez le code de la page.`, { cause: erreur });
  if (/^(?:ECONNRESET|ECONNREFUSED|UND_ERR_SOCKET)$/.test(erreur.cause?.code || '')) return new Error('Le site a coupé la connexion : il est en panne, ou il refuse la lecture automatique.', { cause: erreur });
  if (/^[A-ZÀ-Ý]/.test(erreur.message) && !/fetch failed/i.test(erreur.message)) return erreur;
  return new Error('Impossible de lire cette page : vérifiez l’adresse.', { cause: erreur });
}

/** Le robots.txt d'un site, ou null. */
export async function lireRobots(base, { signal } = {}) {
  try {
    const r = await telecharger(await adresseSure(new URL('/robots.txt', base).href), { html: false, signal });
    return /<html/i.test(r.texte) ? null : r.texte.slice(0, 100_000);
  } catch {
    return null; // pas de robots.txt : ce n'est pas une erreur
  }
}

/** La page et le robots.txt de son site. */
export async function lirePageEtRobots(demande) {
  try {
    const page = await telecharger(await adresseSure(demande));
    return { url: page.url, html: page.texte, robots: await lireRobots(page.url) };
  } catch (erreur) {
    throw enClair(erreur);
  }
}

// Version en ligne : va chercher UNE page publique (et le robots.txt du site) pour la contrôler.
// Le contrôle lui-même se fait dans le navigateur. Ce code n'enregistre rien (l'hébergeur garde une heure son journal technique).
import dns from 'node:dns/promises';
import net from 'node:net';

const TAILLE_MAX = 2_000_000; // 2 Mo
const DELAI = 8000;
export const AGENT = 'controle-site-fr (+https://controle-site-fr.vercel.app/)';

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
  const hote = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(hote) || !hote.includes('.') || /\.(local|localhost|internal|lan|home|test|invalid|example)$/i.test(hote)) throw new Error('Adresse refusée : il faut le nom d’un site public.');
  let adresses;
  try {
    adresses = await dns.lookup(hote, { all: true });
  } catch {
    throw new Error('Site introuvable : vérifiez l’adresse.');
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

function enTexte(octets, typeDeContenu) {
  let jeu = /charset=["']?([\w-]+)/i.exec(typeDeContenu || '')?.[1];
  if (!jeu) jeu = /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(octets.subarray(0, 2048)))?.[1];
  try {
    return new TextDecoder(jeu || 'utf-8').decode(octets);
  } catch {
    return new TextDecoder('utf-8').decode(octets);
  }
}

/** Télécharge une adresse en revérifiant chaque redirection. */
export async function telecharger(depart, { html = true } = {}) {
  let url = depart;
  for (let saut = 0; saut < 6; saut++) {
    const reponse = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(DELAI), headers: { 'user-agent': AGENT, accept: html ? 'text/html,application/xhtml+xml' : 'text/plain,*/*;q=0.5', 'accept-language': 'fr' } });
    if (reponse.status >= 300 && reponse.status < 400 && reponse.headers.get('location')) {
      url = await adresseSure(new URL(reponse.headers.get('location'), url).href);
      continue;
    }
    if (!reponse.ok) throw new Error(`Le site a répondu par une erreur (${reponse.status}).`);
    const type = reponse.headers.get('content-type') || '';
    if (html && !/html/i.test(type)) throw new Error('Cette adresse ne renvoie pas une page HTML.');
    return { url: url.href, texte: enTexte(await lire(reponse), type) };
  }
  throw new Error('Trop de redirections.');
}

/** La page et le robots.txt de son site. Toute erreur porte un message clair en français, prêt à afficher. */
export async function lirePageEtRobots(demande) {
  try {
    const page = await telecharger(await adresseSure(demande));
    let robots = null;
    try {
      const r = await telecharger(await adresseSure(new URL('/robots.txt', page.url).href), { html: false });
      if (!/<html/i.test(r.texte)) robots = r.texte.slice(0, 100_000);
    } catch {
      /* pas de robots.txt : ce n'est pas une erreur */
    }
    return { url: page.url, html: page.texte, robots };
  } catch (erreur) {
    if (erreur.name === 'TimeoutError') throw new Error('Le site met trop de temps à répondre.', { cause: erreur });
    if (/^[A-ZÀ-Ý]/.test(erreur.message) && !/fetch failed/i.test(erreur.message)) throw erreur;
    throw new Error('Impossible de lire cette page : vérifiez l’adresse.', { cause: erreur });
  }
}

export default async function handler(req, res) {
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.setHeader('x-robots-tag', 'noindex');
  if (req.method !== 'GET') return res.status(405).end(JSON.stringify({ erreur: 'Méthode refusée.' }));
  const demande = String(new URL(req.url, 'http://x').searchParams.get('url') || '').trim();
  if (!demande || demande.length > 2000) return res.status(400).end(JSON.stringify({ erreur: 'Indiquez l’adresse de la page à contrôler.' }));
  try {
    return res.status(200).end(JSON.stringify(await lirePageEtRobots(demande)));
  } catch (erreur) {
    return res.status(422).end(JSON.stringify({ erreur: erreur.message }));
  }
}

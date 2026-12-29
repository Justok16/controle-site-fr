// Page en ligne : les liens, les images et les fichiers du même site répondent-ils ?
// Seules les adresses écrites dans la page sont interrogées, sur le même site, en nombre et en temps limités.
import { lirePage } from '../src/page.js';
import { estCache } from '../src/nom.js';
import { POIDS_MAX } from '../src/regles/images.js';
import { adresseSure, AGENT } from '../api/page.js';

const MAX_LIENS = 30;
const MAX = 50;
const BUDGET = 6000; // au-delà, le rapport part avec ce qui a été vérifié
const PARALLELE = 8;
const SORTES = [
  ['a[href]', 'href', { regle: 'liens/page-introuvable', message: 'Lien cassé : la page ou le fichier n’existe pas' }],
  ['img[src]', 'src', { regle: 'images/fichier-absent', message: 'Le fichier de l’image est introuvable' }],
  ['link[rel~="stylesheet"], link[rel~="icon"]', 'href', { regle: 'liens/fichier-introuvable', message: 'Fichier appelé par la page mais introuvable' }],
  ['script[src]', 'src', { regle: 'liens/fichier-introuvable', message: 'Fichier appelé par la page mais introuvable' }],
];
// Ouvrir ces adresses ferait quelque chose (vider un panier, fermer une session). « /cdn-cgi/ » : adresses e-mail cachées par Cloudflare, jamais ouvertes telles quelles.
const A_NE_PAS_OUVRIR = /\/cdn-cgi\/|\/(?:logout|deconnexion|wp-login|wp-admin)\b|[?&](?:add-to-cart|remove_item|action|logout|delete)=/i;
const hote = (url) => url.hostname.toLowerCase().replace(/^www\./, '');

/** Les adresses du site citées par la page : Map adresse → { sorte, ligne, extrait, fois }. Les liens d'abord. */
export function adressesDuSite(html, base) {
  const page = lirePage(html);
  const depart = new URL(base);
  const trouvees = new Map();
  for (const [selecteur, attribut, sorte] of SORTES) {
    for (const element of page.tous(selecteur)) {
      const extrait = (element.getAttribute(attribut) || '').trim();
      if (!extrait || /^(?:#|data:|javascript:|mailto:|tel:|blob:)/i.test(extrait) || estCache(element)) continue;
      let url;
      try { url = new URL(extrait, depart); } catch { continue; }
      if (!/^https?:$/.test(url.protocol) || hote(url) !== hote(depart) || A_NE_PAS_OUVRIR.test(url.href)) continue;
      url.hash = '';
      if (url.href === depart.href || trouvees.has(url.href)) continue;
      trouvees.set(url.href, { ...sorte, ligne: page.ligne(element), extrait });
    }
  }
  return trouvees;
}

/** Suit les redirections du même site, en revérifiant chacune. Rend { code, taille }. */
async function interroger(adresse, methode, signal) {
  let url = await adresseSure(adresse);
  const depart = hote(url);
  for (let saut = 0; saut < 5; saut++) {
    const reponse = await fetch(url, { method: methode, redirect: 'manual', signal, headers: { 'user-agent': AGENT, accept: '*/*', 'accept-language': 'fr' } });
    await reponse.body?.cancel().catch(() => {});
    const suite = reponse.headers.get('location');
    if (reponse.status < 300 || reponse.status >= 400 || !suite) return { code: reponse.status, taille: Number(reponse.headers.get('content-length')) || 0 };
    url = await adresseSure(new URL(suite, url).href);
    if (hote(url) !== depart) return { code: 200, taille: 0 }; // le lien mène ailleurs : il n'est pas cassé
  }
  return { code: 0, taille: 0 };
}

const disparue = (r) => r?.code === 404 || r?.code === 410;

/**
 * Rend { problemes, verifiees, trouvees }. Un lien n'est dit cassé que si le site répond deux fois « 404 » ou « 410 » :
 * un refus (403, 429), une panne ou un délai dépassé ne prouvent rien.
 */
export async function verifierLiens(html, base, { appeler = interroger, budget = BUDGET } = {}) {
  const adresses = adressesDuSite(html, base);
  const toutes = [...adresses.entries()];
  const estLien = ([, a]) => a.regle === 'liens/page-introuvable';
  const file = [...toutes.filter(estLien).slice(0, MAX_LIENS), ...toutes.filter((x) => !estLien(x))].slice(0, MAX);
  const signal = AbortSignal.timeout(budget);
  const reponses = new Map();
  let suivant = 0;
  await Promise.all(Array.from({ length: Math.min(PARALLELE, file.length) }, async () => {
    while (suivant < file.length && !signal.aborted) {
      const [adresse] = file[suivant++];
      try {
        const reponse = await appeler(adresse, 'HEAD', signal);
        reponses.set(adresse, disparue(reponse) ? await appeler(adresse, 'GET', signal) : reponse);
      } catch { /* délai dépassé, connexion refusée : on ne conclut pas */ }
    }
  }));
  const problemes = [];
  // Un site qui répond « 404 » à tout se protège des robots : ses liens marchent sans doute.
  const toutRefuse = reponses.size >= 5 && [...reponses.values()].every(disparue);
  if (!toutRefuse) {
    for (const [adresse, { regle, message, ligne, extrait }] of file) {
      const r = reponses.get(adresse);
      if (disparue(r)) problemes.push({ regle, niveau: 'alerte', ligne, message: `${message} (erreur ${r.code}).`, extrait });
      else if (regle === 'images/fichier-absent' && r?.code === 200 && r.taille > POIDS_MAX) problemes.push({ regle: 'images/poids', niveau: 'avertissement', ligne, message: `Image lourde : ${Math.round(r.taille / 1024)} ko (la page sera lente sur téléphone).`, extrait });
    }
  }
  return { problemes, verifiees: toutRefuse ? 0 : reponses.size, trouvees: adresses.size };
}

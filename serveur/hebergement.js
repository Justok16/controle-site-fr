// Ce que seul le site en ligne peut dire : https, certificat, redirections, page 404, en-têtes, version de PHP.
// Chaque contrôle échoue en silence : une panne passagère ne doit jamais devenir une fausse alerte.
import { enToutesLettres } from '../site/scripts/communs/dates.js';
import { adresseSure, certificat as lireCertificat, demander, hote } from './reseau.js';

// Fin des corrections de sécurité de chaque version : https://www.php.net/supported-versions.php et https://www.php.net/eol.php (lues le 29/12/2026).
const PHP_FIN = { '5.6': '2018-12-31', '7.0': '2019-01-10', '7.1': '2019-12-01', '7.2': '2020-11-30', '7.3': '2021-12-06', '7.4': '2022-11-28', '8.0': '2023-11-26', '8.1': '2025-12-31', '8.2': '2026-12-31', '8.3': '2027-12-31', '8.4': '2028-12-31', '8.5': '2029-12-31', '8.6': '2030-12-31' };
const JOUR = 86_400_000;
const LENT = 1500;
const jourEnClair = (date) => enToutesLettres(date, 'UTC');
const secondes = (ms) => `${(ms / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} s`;

/** « www.mon-site.fr » pour « mon-site.fr », et l'inverse. Rien pour un sous-domaine (boutique.mon-site.fr, mon-site.wixsite.com). */
export function autreNom(nom) {
  const nu = nom.replace(/^www\./, '');
  const doubles = /\.(?:asso|com|co|org|net|gouv|nom|tm|presse)\.[a-z]{2}$/.test(nu); // mon-asso.asso.fr
  if (nu.split('.').length !== (doubles ? 3 : 2)) return null;
  return nom.startsWith('www.') ? nu : `www.${nu}`;
}

/** Suit les redirections une à une. Rend { url, code }. */
async function arrivee(depart, outils, signal) {
  let url = await outils.adresseSure(depart);
  for (let saut = 0; saut < 6; saut++) {
    const r = await outils.demander(url, { signal });
    if (!r.suite) return { url, code: r.code };
    url = await outils.adresseSure(r.suite);
  }
  return { url, code: 0 };
}
const deuxFois = async (essai) => { try { return await essai(); } catch { return essai(); } };

async function versHttps(nom, outils, signal) {
  const r = await arrivee(`http://${nom}/`, outils, signal).catch(() => null);
  if (!r) return null;
  if (r.url.protocol === 'https:') return { bon: 'L’adresse en http mène bien à la version sécurisée' };
  return r.code >= 200 && r.code < 300 ? { regle: 'en-ligne/http-sans-redirection', niveau: 'avertissement', message: `http://${nom}/ s’ouvre sans passer à https : ces visiteurs restent sur une connexion non protégée.` } : null;
}

async function avecOuSansWww(nom, page, outils, signal) {
  const autre = autreNom(nom);
  if (!autre) return null;
  let r;
  try {
    r = await deuxFois(() => arrivee(`https://${autre}/`, outils, signal));
  } catch (erreur) {
    const raison = erreur.inconnu ? 'ce nom n’est relié à aucun site' : /ALTNAME|SELF_SIGNED|EXPIRED|VERIFY/.test(erreur.cause?.code || '') ? 'son certificat de sécurité ne couvre pas ce nom' : null;
    return raison && { regle: 'en-ligne/www-sans-reponse', niveau: 'avertissement', message: `${autre} ne mène pas au site : ${raison}.`, extrait: `https://${autre}/` };
  }
  if (r.url.hostname === nom) return { bon: `${autre} mène bien à ${nom}` };
  if (r.code === 404 || r.code === 410) return { regle: 'en-ligne/www-sans-reponse', niveau: 'avertissement', message: `${autre} ne mène pas au site : il répond par une erreur ${r.code}.`, extrait: `https://${autre}/` };
  // Une adresse canonique dit déjà à Google laquelle garder.
  if (r.url.hostname === autre && r.code >= 200 && r.code < 300 && !/<link[^>]+rel=["']?canonical/i.test(page.texte)) return { regle: 'en-ligne/www-en-double', niveau: 'info', message: `Le site s’ouvre à deux adresses, ${nom} et ${autre}, sans que l’une renvoie à l’autre.`, extrait: `https://${autre}/` };
  return null;
}

async function pageAbsente(base, outils, signal) {
  const adresse = new URL(`/page-inexistante-${Math.random().toString(36).slice(2, 10)}`, base).href;
  const r = await deuxFois(() => arrivee(adresse, outils, signal)).catch(() => null);
  if (!r) return null;
  if (r.code === 404 || r.code === 410) return { bon: 'Une page inexistante répond bien par une erreur 404' };
  if (r.code < 200 || r.code >= 300 || hote(r.url) !== hote(new URL(base))) return null;
  return { regle: 'en-ligne/fausse-404', niveau: 'avertissement', message: r.url.pathname === '/' ? 'Une page qui n’existe pas renvoie vers l’accueil au lieu de répondre « 404 ».' : 'Une page qui n’existe pas répond « tout va bien » (code 200) au lieu de « 404 ».', extrait: adresse };
}

async function certificatDuSite(nom, outils, maintenant) {
  const c = await outils.certificat(nom);
  if (!c) return null;
  const reste = (Date.parse(c.fin) - maintenant) / JOUR;
  const duree = (Date.parse(c.fin) - Date.parse(c.debut)) / JOUR;
  // Un renouvellement automatique passe bien avant : à une semaine de la fin, il est sans doute en panne. Les certificats de six jours sont normaux.
  if (reste < 7 && duree > 20) return { regle: 'en-ligne/certificat-bientot-expire', niveau: 'avertissement', message: `Le certificat de sécurité expire le ${jourEnClair(c.fin)} : le site deviendra inaccessible ce jour-là s’il n’est pas renouvelé.` };
  return { bon: `Certificat de sécurité valable jusqu’au ${jourEnClair(c.fin)}` };
}

function entetes(page, maintenant) {
  const e = page.entetes;
  const rendus = [];
  if (new URL(page.url).protocol === 'https:') {
    const csp = e['content-security-policy'] || '';
    const manque = [
      !e['strict-transport-security'] && 'Strict-Transport-Security',
      !/nosniff/i.test(e['x-content-type-options'] || '') && 'X-Content-Type-Options',
      !e['x-frame-options'] && !/frame-ancestors/i.test(csp) && 'X-Frame-Options',
    ].filter(Boolean);
    if (manque.length) rendus.push({ regle: 'en-ligne/entetes-securite', niveau: 'info', message: `Il manque ${manque.length > 1 ? `${manque.length} consignes` : 'une consigne'} de sécurité dans la réponse du serveur.`, extrait: manque.join(', ') });
    else rendus.push({ bon: 'Consignes de sécurité du serveur en place' });
  }
  if (page.texte.length > 20_000) {
    if (e['content-encoding']) rendus.push({ bon: 'Pages compressées pour aller plus vite' });
    else rendus.push({ regle: 'en-ligne/compression', niveau: 'info', message: `La page pèse ${Math.round(page.texte.length / 1024)} ko et voyage sans compression.` });
  }
  const php = /PHP\/(\d+\.\d+)/i.exec(e['x-powered-by'] || '')?.[1];
  const fin = php && (PHP_FIN[php] || (Number(php) < 5.6 ? '2016-01-01' : null));
  if (fin && Date.parse(fin) < maintenant) rendus.push({ regle: 'en-ligne/php-perime', niveau: 'avertissement', message: PHP_FIN[php] ? `Le site tourne avec PHP ${php}, qui ne reçoit plus de corrections de sécurité depuis le ${jourEnClair(fin)}.` : `Le site tourne avec PHP ${php}, qui ne reçoit plus de corrections de sécurité depuis des années.`, extrait: `X-Powered-By: ${e['x-powered-by']}` });
  return rendus;
}

const OUTILS = { adresseSure, demander, certificat: lireCertificat };

/** page : { url, texte, entetes } de l'accueil. Rend { constats: [problèmes], vus: [ce qui est en ordre] }. */
export async function controlerHebergement(page, { outils = OUTILS, signal, maintenant = Date.now() } = {}) {
  const { protocol, hostname } = new URL(page.url);
  const https = protocol === 'https:';
  const rendus = await Promise.all([
    https ? versHttps(hostname, outils, signal) : { regle: 'en-ligne/https-absent', niveau: 'alerte', message: 'Le site s’ouvre en http : les navigateurs affichent « Non sécurisé » à côté de son adresse.', extrait: page.url },
    https && certificatDuSite(hostname, outils, maintenant).catch(() => null),
    https && avecOuSansWww(hostname, page, outils, signal).catch(() => null),
    pageAbsente(page.url, outils, signal),
  ]);
  const tous = [...rendus, ...entetes(page, maintenant)].filter(Boolean);
  return { constats: tous.filter((r) => r.regle), vus: tous.filter((r) => r.bon).map((r) => r.bon) };
}

/** Temps de réponse : la durée du milieu, sur toutes les pages lues. */
export function vitesse(durees) {
  if (durees.length < 3) return { constats: [], vus: [] };
  const milieu = [...durees].sort((a, b) => a - b)[Math.floor(durees.length / 2)];
  if (milieu > LENT) return { constats: [{ regle: 'en-ligne/serveur-lent', niveau: 'info', message: `Le serveur met ${secondes(milieu)} à répondre, mesuré sur ${durees.length} pages depuis Paris.` }], vus: [] };
  return { constats: [], vus: [`Réponse du serveur en ${secondes(Math.max(milieu, 50))}, mesurée sur ${durees.length} pages`] };
}

// Liens d'une page en ligne : quelles adresses sont interrogées, et quand un lien est dit cassé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adressesDuSite, verifierLiens } from '../serveur/liens.js';

const BASE = 'https://www.menuiserie-durand.fr/';
const html = `<a href="/tarifs">Tarifs</a>
<a href="https://menuiserie-durand.fr/contact#plan">Contact</a> <a href="/contact">Contact</a>
<a href="https://www.autre-site.fr/">Ailleurs</a> <a href="#haut">Haut</a> <a href="/">Accueil</a>
<a href="/?add-to-cart=12">Panier</a> <a href="/cdn-cgi/l/email-protection#ab">E-mail</a> <a href="/wp-login.php">Connexion</a>
<img src="/photo.jpg" alt="Escalier"><img src="data:image/gif;base64,R0" alt=""><link rel="stylesheet" href="/style.css?a=1&amp;b=2">`;

test('liens en ligne : seulement ceux du site, sans ceux qui agissent', () => {
  assert.deepEqual([...adressesDuSite(html, BASE).keys()], ['https://www.menuiserie-durand.fr/tarifs', 'https://menuiserie-durand.fr/contact', 'https://www.menuiserie-durand.fr/contact', 'https://www.menuiserie-durand.fr/photo.jpg', 'https://www.menuiserie-durand.fr/style.css?a=1&b=2']);
});

test('liens en ligne : cassé seulement après deux réponses 404, image lourde signalée', async () => {
  const appels = [];
  const appeler = async (adresse, methode) => {
    appels.push(`${methode} ${new URL(adresse).pathname}`);
    if (adresse.endsWith('/tarifs')) return { code: 404, taille: 0 };
    if (adresse.endsWith('www.menuiserie-durand.fr/contact')) return { code: methode === 'HEAD' ? 404 : 200, taille: 0 }; // refuse HEAD
    if (adresse.endsWith('.jpg')) return { code: 200, taille: 3_000_000 };
    if (adresse.includes('style.css')) throw new Error('délai');
    return { code: 403, taille: 0 };
  };
  const r = await verifierLiens(html, BASE, { appeler });
  assert.deepEqual(r.problemes.map((p) => [p.regle, p.niveau, p.ligne, p.extrait]), [['liens/page-introuvable', 'alerte', 1, '/tarifs'], ['images/poids', 'avertissement', 5, '/photo.jpg']]);
  assert.deepEqual([r.verifiees, r.trouvees], [4, 5]);
  assert.ok(appels.includes('GET /tarifs') && !appels.includes('GET /photo.jpg'));
});

test('liens en ligne : un site qui refuse tout, une page énorme, un site lent', async () => {
  const beaucoup = Array.from({ length: 200 }, (_, i) => `<a href="/p${i}">p</a>`).join('');
  assert.deepEqual(await verifierLiens(beaucoup, BASE, { appeler: async () => ({ code: 404 }) }), { problemes: [], verifiees: 0, trouvees: 200 });
  let appels = 0;
  const r = await verifierLiens(beaucoup, BASE, { appeler: async () => { appels++; return { code: 200 }; } });
  assert.deepEqual([appels, r.verifiees], [30, 30]);
  const reveil = setTimeout(() => {}, 5000); // la minuterie du signal ne retient pas Node à elle seule
  const lent = await verifierLiens(beaucoup, BASE, { budget: 80, appeler: (_, __, signal) => new Promise((ok, non) => signal.addEventListener('abort', () => non(signal.reason))) });
  clearTimeout(reveil);
  assert.equal(lent.verifiees, 0);
  assert.deepEqual(await verifierLiens('<p>Rien</p>', BASE), { problemes: [], verifiees: 0, trouvees: 0 });
});

// Le bouton de rétractation d'une boutique en ligne : ce que l'outil reconnaît, ce qu'il tait. Boutiques inventées, aucun réseau.
import assert from 'node:assert/strict';
import test from 'node:test';
import { accuse } from '../site/scripts/communs/accuse.js';
import { PAGE_DE_VENTE, bilanRetractation, boutique, formulaireRetractation, liensRetractation, sansRetractation } from '../site/scripts/communs/retractation.js';

const BASE = 'https://www.boutique.test';
const PANIER = '<a href="/panier">Panier (0)</a>';
const ACHAT = '<h1>Bols en grès</h1><button>Ajouter au panier</button>';
const LIEN = '<a href="/retractation">Renoncer au contrat ici</a>';
const FORMULAIRE = '<h1>Renoncer au contrat</h1><form><label>Nom et prénom <input name="nom"></label><label>Numéro de commande <input name="commande"></label><label>E-mail <input type="email" name="courriel"></label><button>Confirmer la rétractation</button></form>';
const page = (chemin, corps, pied = '') => ({ url: BASE + chemin, html: `<!doctype html><html lang="fr"><body><header>${PANIER}</header>${corps}<footer><a href="/cgv">CGV</a>${pied}</footer></body></html>` });
const etat = (bilan, nom) => bilan.points.find((p) => p.nom === nom)?.etat;
const lien = (texte, adresse = '/x') => liensRetractation(`<a href="${adresse}">${texte}</a>`, BASE)[0];

test('rétractation : une boutique se reconnaît à son panier, pas à un logiciel installé', () => {
  assert.deepEqual(boutique(`${PANIER}<button>Ajouter au panier</button>`), { outil: '', pros: false });
  assert.equal(boutique(`<script src="https://cdn.shopify.com/a.js"></script><a href="/cart">Panier</a>`).outil, 'Shopify');
  assert.equal(boutique('<link href="/wp-content/plugins/woocommerce/a.css"><p>Menuiserie</p>'), null, 'le logiciel seul ne suffit pas');
  assert.equal(boutique('<h1>Menuiserie Durand</h1><a href="/devis">Demander un devis</a>'), null);
  assert.equal(boutique(`${PANIER}${ACHAT}<p>Vente réservée aux professionnels.</p>`).pros, true);
});

test('rétractation : les mots clairs, les mots vagues, et ce qui n’a rien à voir', () => {
  for (const texte of ['Renoncer au contrat ici', 'Se rétracter', 'Rétracter', 'Rétractez-vous ici', 'Pour rétracter ma commande', 'Exercer mon droit de rétractation', 'Exercer son droit à la rétraction', 'Formulaire de rétractation', 'Rétractation en ligne', 'Déclarer une rétractation', 'Withdraw from contract', 'Annuler mon achat']) assert.equal(lien(texte)?.clair, true, texte);
  for (const texte of ['Droit de rétractation', 'Annuler la commande']) assert.equal(lien(texte)?.clair, false, texte);
  for (const texte of ['Machines à rétracter', 'Contact', 'Retours et échanges']) assert.equal(lien(texte), undefined, texte);
  assert.equal(lien('Formulaire de rétractation', '/f.pdf').papier, true, 'un fichier à imprimer ne remplace pas la rétractation en ligne');
  assert.equal(liensRetractation('<div style="display:none"><button>Se rétracter</button></div>', BASE)[0].cache, true);
  assert.deepEqual(liensRetractation(`<a href="/f.pdf">Formulaire de rétractation</a><a href="/a">Droit de rétractation</a>${LIEN}`, BASE).map((l) => l.texte), ['Renoncer au contrat ici', 'Droit de rétractation', 'Formulaire de rétractation'], 'le plus utile en premier');
});

test('rétractation : le formulaire, ses trois lignes et son bouton', () => {
  assert.deepEqual(formulaireRetractation(FORMULAIRE), { nom: true, commande: true, courriel: true, bouton: 'Confirmer la rétractation', confirme: true });
  assert.equal(formulaireRetractation('<form><input name="email"><input name="message"><button>Envoyer</button></form>'), null, 'un formulaire de contact n’en est pas un');
  const long = formulaireRetractation(FORMULAIRE.replace('Confirmer la rétractation', 'Envoyer <span>Votre demande est en cours d’envoi, merci de patienter quelques instants</span>'));
  assert.ok(long.bouton.length < 50 && long.bouton.endsWith('…') && !long.confirme, long.bouton);
});

test('rétractation : bilan d’une boutique en règle, puis de celles à qui il manque quelque chose', () => {
  const bon = bilanRetractation([page('/', ACHAT, LIEN), page('/retractation', FORMULAIRE, LIEN), page('/cgv', '<h1>Conditions générales de vente</h1><p>Vous pouvez exercer votre droit de rétractation en ligne sur la page Renoncer au contrat.</p>', LIEN)]);
  assert.equal(bon.verdict, 'Le bouton de rétractation est en place');
  assert.ok(bon.trouve && bon.points.every((p) => p.etat === 'bon'), JSON.stringify(bon.points));

  const rien = bilanRetractation([page('/', ACHAT), page('/cgv', '<h1>CGV</h1><p>Vous avez 14 jours.</p>')]);
  assert.equal(rien.verdict, 'Pas de bouton de rétractation trouvé');
  assert.equal(rien.trouve, false);
  assert.equal(rien.points[0].etat, 'avertissement', 'le plus grave d’abord');
  assert.match(rien.points[0].texte, /les 2 pages lues/);
  assert.match(bilanRetractation([page('/', ACHAT)]).points.find((p) => p.nom === 'Le lien').texte, /la page lue\./);

  assert.equal(bilanRetractation([page('/', ACHAT, '<a href="/a">Droit de rétractation</a>')]).verdict, 'Un lien à rendre plus clair');
  const cgv = bilanRetractation([page('/', ACHAT), page('/cgv', `<h1>CGV</h1>${LIEN}`)]);
  assert.equal(etat(cgv, 'Le lien'), 'avertissement', 'un lien perdu dans les conditions de vente n’est pas direct');
  assert.equal(cgv.verdict, 'Un lien existe, mais il est difficile à trouver');
  const sansAdresse = bilanRetractation([page('/', ACHAT, LIEN), page('/retractation', FORMULAIRE.replace(/<label>E-mail.*?<\/label>/, ''), LIEN)]);
  assert.match(sansAdresse.verdict, /^Le bouton est là, 1\u00a0point à corriger$/, 'le formulaire ne demande pas où répondre');
  assert.equal(bilanRetractation([page('/', ACHAT, '<div hidden><button>Se rétracter</button></div>')]).verdict, 'Un bouton caché, à vérifier');
});

test('rétractation : des cas vus sur de vraies boutiques', () => {
  // Le sommaire des conditions de vente nomme un paragraphe : ce n'est pas un moyen de se rétracter.
  const sommaire = page('/cgv', '<h1>CGV</h1><a href="#art7">7. Droit de rétractation et formulaire de rétractation</a>');
  assert.equal(bilanRetractation([page('/', ACHAT), sommaire]).verdict, 'Pas de bouton de rétractation trouvé');
  assert.ok(sansRetractation([page('/', ACHAT), sommaire]));
  // Une question d'aide ou le titre d'un article non plus, et un site vitrine qui en parle n'est pas une boutique.
  const faq = '<details><summary>Peut-on se rétracter après avoir signé ?</summary></details><a href="/guide">Un artisan peut-il se rétracter ?</a><a href="/blog">Exercer son droit de rétractation après un achat en ligne : le guide complet</a>';
  assert.deepEqual(liensRetractation(faq, `${BASE}/`), []);
  const guide = [{ url: `${BASE}/`, html: '<h1>Création de sites</h1>' }, { url: `${BASE}/contrat`, html: '<h1>Le contrat</h1><a href="/x">Se rétracter</a>' }];
  assert.equal(bilanRetractation(guide).verdict, 'Pas de boutique trouvée sur ce site');
  // Ailleurs, une ancre peut ouvrir une fenêtre : on la garde.
  assert.equal(liensRetractation('<a href="#retractation">Se rétracter</a>', `${BASE}/`).length, 1);
  // Un formulaire en plusieurs étapes ne demande pas tout d'un coup.
  const etapes = bilanRetractation([page('/', ACHAT, LIEN), page('/retractation', '<form><input name="commande"><input name="email"><button>Trouver la commande</button></form>', LIEN)]);
  assert.equal(etat(etapes, 'Le formulaire'), 'info');
  assert.equal(etat(etapes, 'Le bouton d’envoi'), 'info');
  // Une boutique pour professionnels n'est pas en faute.
  assert.equal(etat(bilanRetractation([page('/', ACHAT, '<p>Vente réservée aux professionnels.</p>')]), 'Le lien'), 'info');
});

test('rétractation : un site vitrine n’a rien à ajouter', () => {
  const vitrine = [{ url: `${BASE}/`, html: '<html lang="fr"><body><h1>Menuiserie Durand</h1><form><input name="nom"><input name="email"><button>Demander un devis</button></form></body></html>' }];
  const { verdict, trouve, points } = bilanRetractation(vitrine);
  assert.equal(verdict, 'Pas de boutique trouvée sur ce site');
  assert.equal(trouve, null);
  assert.ok(points.every((p) => p.etat === 'info'));
  assert.equal(sansRetractation(vitrine), null);
});

test('rétractation : le rapport d’un site entier se tait au moindre doute', () => {
  assert.match(sansRetractation([page('/', ACHAT), page('/cgv', '<h1>CGV</h1>')]), /^Boutique en ligne sans moyen de se rétracter en ligne, d’après les 2 pages lues\./);
  assert.ok(sansRetractation([page('/', ACHAT, '<a href="/f.pdf">Formulaire de rétractation</a>')]), 'un fichier à imprimer ne suffit pas');
  for (const [pourquoi, pied] of [['un lien, même vague', '<a href="/a">Droit de rétractation</a>'], ['un module', '<div class="withdrawal-modal"></div>'], ['des professionnels', '<p>Vente réservée aux professionnels.</p>']]) assert.equal(sansRetractation([page('/', ACHAT, pied)]), null, pourquoi);
});

test('rétractation : les pages à lire avant les autres, et l’accusé de réception', () => {
  for (const a of ['/retractation', '/formulaire-de-r%C3%A9tractation', '/cgv', '/conditions-generales-de-vente', '/pages/withdrawal', '/policies/refund-policy', '/policies/terms-of-service', 'Conditions générales', 'Politique de remboursement']) assert.ok(PAGE_DE_VENTE.test(a), a);
  for (const a of ['/blog', '/conditions-de-travail', '/contact', '/conditions-generales-d-utilisation']) assert.ok(!PAGE_DE_VENTE.test(a), a);
  const texte = accuse({ nom: 'Alix Martin', commande: '7', courriel: 'a@exemple.fr', jour: '2 janvier 2027', heure: '9 h 05', retour: 'notre atelier', boutique: 'Durand' });
  for (const mot of ['Alix Martin', '7', 'a@exemple.fr', '2 janvier 2027', '9 h 05', 'je renonce au contrat', 'notre atelier', 'Si votre achat ouvre ce droit']) assert.ok(texte.includes(mot), mot);
});

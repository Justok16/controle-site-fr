// Le bouton de rétractation dans les langues de l'Union : mots officiels reconnus, textes sur les cookies ignorés. Boutiques inventées, aucun réseau.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { LIBELLES, NATIONAUX } from '../site/scripts/communs/retractation-libelles.js';
import { DIRE } from '../site/scripts/communs/retractation-dire.js';
import { PAGE_DE_VENTE_UE, UNION, bilanUnion } from '../site/scripts/communs/retractation-ue.js';
import { FRANCAIS, boutique, formulaireRetractation, liensRetractation, simple } from '../site/scripts/communs/retractation.js';

const BASE = 'https://www.boutique.test';
const PHRASES = JSON.parse(fs.readFileSync(new URL('../site/retractation-phrases.json', import.meta.url), 'utf8'));
const lien = (texte, adresse = '/x') => liensRetractation(`<a href="${adresse}">${texte}</a>`, BASE, UNION)[0];
const formulaire = (bouton) => `<h1>Withdrawal</h1><form><label>Name <input name="name"></label><label>Order number <input name="order"></label><label>E-mail <input type="email" name="email"></label><button>${bouton}</button></form>`;
const etat = (bilan, nom) => bilan.points.find((p) => p.nom === nom)?.etat;

test('rétractation dans l’Union : les mots officiels des 24 langues sont clairs, leur bouton confirme', () => {
  assert.equal(LIBELLES.length, 24);
  for (const [code, nom, , texte, confirmer] of LIBELLES) {
    for (const t of [texte, texte.toUpperCase()]) assert.equal(lien(t)?.clair, true, `${code} (${nom}) : ${t}`);
    assert.equal(formulaireRetractation(`${formulaire(confirmer)}<p>${texte}</p>`, UNION)?.confirme, true, `${code} (${nom}) : ${confirmer}`);
    assert.match(PHRASES[code] || '', /\[[^\]]+\]/, `${code} : la phrase des conditions de vente`);
  }
  assert.deepEqual(Object.keys(PHRASES).sort(), [...LIBELLES.map((l) => l[0]), 'en-IE'].sort(), 'les 24 langues, et l’Irlande dont la loi donne aussi la phrase');
  for (const [code, , , texte, confirmer] of NATIONAUX) {
    assert.equal(lien(texte)?.clair, true, `${code} : ${texte}`);
    assert.equal(formulaireRetractation(`${formulaire(confirmer)}<p>${texte}</p>`, UNION)?.confirme, true, `${code} : ${confirmer}`);
  }
});

test('rétractation dans l’Union : tournures courantes, mots vagues, et ce qui n’a rien à voir', () => {
  for (const t of ['Vertrag hier widerrufen', 'Widerrufsbutton', 'Online-Widerruf', 'Recedi dal contratto', 'Modulo di recesso', 'Richiesta di recesso', 'Desistir del contrato', 'Desista del contrato aquí', 'Formulario de desistimiento', 'Obrazac za jednostrani raskid ugovora', 'Overeenkomst ontbinden', 'Bestelling herroepen', 'Herroepingsformulier', 'Cancel contract here', 'Withdraw from purchase', 'Odstąpienie od umowy – formularz odstąpienia', 'Ångra köp', 'Renoncer au contrat ici']) assert.equal(lien(t)?.clair, true, t);
  for (const t of ['Odustajem od ugovora', 'Online elállás', 'Retrage-te din contract aici', 'Formulář pro odstoupení od smlouvy', 'Peruutustoiminto', 'Gumb za odstop', 'Odstopite od pogodbe tukaj', 'Φόρμα υπαναχώρησης', 'Откажете се от договора', 'Atsisakyti sutarties', 'Atteikuma veidlapa', 'Lepingust taganemine siin']) assert.equal(lien(t)?.clair, true, t);
  for (const t of ['Atteikuma tiesības', 'Отказ от договора', 'Odstop od pogodbe', 'Elállási jog', 'Odstoupení od smlouvy']) assert.equal(lien(t)?.clair, false, t);
  for (const t of ['Basketbalové boty', 'Отказвам всички бисквитки', 'Košarka', 'Koszykówka', 'Ostuabi', 'Отказ на бисквитки']) assert.equal(lien(t), undefined, t);
  for (const t of ['Widerrufsrecht', 'Widerrufsbelehrung', 'Muster-Widerrufsformular', 'Diritto di recesso', 'Derecho de desistimiento', 'Modelo de formulario de desistimiento', 'Herroepingsrecht', 'Modelformulier voor herroeping', 'Cancel my order', 'Bestelling annuleren', 'Ångerrätt', 'Jednostrani raskid ugovora']) assert.equal(lien(t)?.clair, false, t);
  for (const t of ['Einwilligung widerrufen', 'Cookie-Zustimmung widerrufen', 'Withdraw consent', 'Toestemming intrekken', 'Kontakt', 'Versand und Zahlung', 'Contatti', 'Envíos']) assert.equal(lien(t), undefined, t);
});

test('rétractation dans l’Union : une boutique se reconnaît dans sa langue', () => {
  for (const [panier, acheter] of [['/warenkorb', 'In den Warenkorb'], ['/carrello', 'Aggiungi al carrello'], ['/carrito', 'Añadir al carrito'], ['/winkelwagen', 'In winkelwagen'], ['/koszyk', 'Dodaj do koszyka'], ['/cart', 'Add to cart'],
    ['/kosarica', 'Dodaj u košaricu'], ['/kosarica', 'Dodaj v košarico'], ['/cos', 'Adaugă în coș'], ['/cosul-meu', 'Adaugă în coş'], ['/krepselis', 'Į krepšelį'], ['/grozs', 'Ielikt grozā'], ['/grozs', 'Pievienot grozam'], ['/ostukorv', 'Lisa korvi'], ['/kosik', 'Do košíku'], ['/kosik', 'Pridať do košíka'], ['/kosar', 'Kosárba'], ['/ostoskori', 'Lisää ostoskoriin'], ['/kurv', 'Læg i kurv'], ['/cart', 'Добави в количката'], ['/cart', 'Προσθήκη στο καλάθι']]) {
    assert.ok(boutique(`<a href="${panier}">0</a><button>${acheter}</button>`, UNION), acheter);
  }
  assert.equal(boutique('<h1>Tischlerei Muster</h1><a href="/kontakt">Angebot anfordern</a>', UNION), null);
  for (const a of ['/widerruf', '/agb', '/condizioni-di-vendita', '/recesso', '/condiciones-de-venta', '/algemene-voorwaarden', '/terms', '/retractation', '/cgv']) assert.ok(PAGE_DE_VENTE_UE.test(BASE + a), a);
});

test('rétractation dans l’Union : bilan en anglais, boutique en règle puis boutique à corriger', () => {
  const page = (chemin, corps, pied = '') => ({ url: BASE + chemin, html: `<!doctype html><html lang="de"><body><a href="/warenkorb">Warenkorb</a><button>In den Warenkorb</button>${corps}<footer><a href="/agb">AGB</a>${pied}</footer></body></html>` });
  const pied = '<a href="/widerruf">Vertrag widerrufen</a>';
  const agb = page('/agb', '<h1>AGB</h1><p>Widerrufsrecht: Sie können Ihr Widerrufsrecht auch online ausüben, über „Vertrag widerrufen“.</p>', pied);
  const bon = bilanUnion([page('/', '<h1>Schalen</h1>', pied), page('/widerruf', formulaire('Widerruf bestätigen'), pied), agb]);
  assert.equal(bon.verdict, 'The withdrawal button is in place');
  assert.deepEqual(['The link', 'The form', 'The confirmation button', 'The terms of sale'].map((n) => etat(bon, n)), ['bon', 'bon', 'bon', 'bon'], JSON.stringify(bon.points));
  const vague = bilanUnion([page('/', '<h1>Schalen</h1>', '<a href="/widerrufsrecht">Widerrufsrecht</a>')]);
  assert.equal(vague.verdict, 'There is a link, but it is not clear enough');
  const absent = bilanUnion([page('/', '<h1>Schalen</h1>')]);
  assert.equal(absent.verdict, 'No withdrawal button found');
  assert.equal(absent.trouve, false);
  assert.equal(bilanUnion([{ url: `${BASE}/`, html: '<h1>Tischlerei Muster</h1>' }]).verdict, 'No online shop found on this site');
  for (const b of [bon, vague, absent]) assert.doesNotMatch(JSON.stringify([b.verdict, b.points]), /\b(?:rétractation|boutique n|aucun|pages? lues?)\b/i, 'aucune phrase française');
  const irlande = formulaireRetractation(`${formulaire('Confirm cancellation')}<p>Cancel contract here</p>`, UNION);
  assert.equal(irlande?.confirme, true, 'l’Irlande a choisi ses propres mots');
});

test('rétractation : le bilan se lit en espagnol et en allemand, avec les mêmes clés qu’en français', () => {
  for (const [langue, dire] of Object.entries(DIRE)) {
    assert.deepEqual(Object.keys(dire).sort(), Object.keys(FRANCAIS.dire).sort(), langue);
    assert.deepEqual(Object.keys(dire.verdicts).sort(), Object.keys(FRANCAIS.dire.verdicts).sort(), langue);
  }
  const page = (chemin, corps, pied = '') => ({ url: BASE + chemin, html: `<!doctype html><html lang="es"><body><a href="/carrito">Carrito</a><button>Añadir al carrito</button>${corps}<footer><a href="/condiciones-de-venta">Condiciones de venta</a>${pied}</footer></body></html>` });
  const pied = '<a href="/desistimiento">Desistir del contrato aquí</a>';
  const form = '<h1>Desistir del contrato</h1><form><label>Nombre y apellidos <input name="nombre"></label><label>Número de pedido <input name="pedido"></label><label>Correo electrónico <input type="email" name="correo"></label><button>Confirmar desistimiento</button></form>';
  const condiciones = (texte) => page('/condiciones-de-venta', `<h1>Condiciones de venta</h1><p>${texte}</p>`, pied);
  const bon = bilanUnion([page('/', '<h1>Cuencos</h1>', pied), page('/desistimiento', form, pied), condiciones('También puede ejercer su derecho de desistimiento en línea en www.boutique.test/desistimiento.')], 'es');
  assert.equal(bon.verdict, 'El botón de desistimiento está en su sitio', JSON.stringify(bon.points));
  assert.ok(bon.points.every((p) => p.etat === 'bon'));
  // Le lien du bas de page ne suffit pas : les conditions doivent le dire elles-mêmes.
  const muet = bilanUnion([page('/', '<h1>Cuencos</h1>', pied), page('/desistimiento', form, pied), condiciones('Tiene 14 días para cambiar de idea.')], 'es');
  assert.equal(etat(muet, 'Las condiciones de venta'), 'avertissement');
  assert.equal(muet.verdict, 'El botón está, con 1 punto por corregir');
  assert.equal(bilanUnion([page('/', '<h1>Cuencos</h1>')], 'es').verdict, 'No se ha encontrado el botón de desistimiento');
  const allemand = bilanUnion([page('/', '<h1>Schalen</h1>', '<a href="/w">Widerrufsrecht</a>')], 'de');
  assert.equal(allemand.verdict, 'Es gibt einen Link, aber er ist nicht eindeutig genug');
  assert.match(allemand.points[0].texte, /„Widerrufsrecht“ auf der Startseite gefunden/);
});

test('rétractation : un modèle à télécharger n’est pas un bouton', () => {
  for (const t of ['Download Widerrufsformular', 'Descargar formulario de desistimiento', 'Formulaire de rétractation (PDF)', 'Scarica il modulo di recesso']) assert.equal(lien(t)?.papier, true, t);
  assert.equal(lien('Vertrag widerrufen').papier, false);
});

test('rétractation : catalan, galicien et basque', () => {
  for (const t of ['Desistir del contracte aquí', 'Desistir do contrato aquí', 'Formulari de desistiment', 'Formulario de desistimento', 'Kontratutik atzera egin hemen']) assert.equal(lien(t)?.clair, true, t);
  for (const t of ['Dret de desistiment', 'Dereito de desistimento', 'Atzera egiteko eskubidea']) assert.equal(lien(t)?.clair, false, t);
  for (const [panier, acheter] of [['/cistella', 'Afegeix a la cistella'], ['/carret', 'Afegir al carret'], ['/carrino', 'Engadir ao carriño'], ['/saskia', 'Saskira gehitu']]) assert.ok(boutique(`<a href="${panier}">0</a><button>${acheter}</button>`, UNION), acheter);
});

test('rétractation : la phrase officielle que l’on donne à copier est reconnue, dans les 24 langues', () => {
  const dit = (t) => UNION.cgvEnParlent.test(simple(t));
  // Le crochet du modèle contient souvent le mot « fonction » : on le remplace par une adresse, comme le fera la boutique.
  for (const [code, phrase] of Object.entries(PHRASES)) assert.ok(dit(phrase.replace(/\[[^\]]*\]/g, 'www.boutique.test/abc').split(/(?<=abc)/)[0]), code);
  for (const t of ['Puede desistir del contrato en línea desde su cuenta.', 'Sie können den Vertrag online unter www.boutique.test widerrufen.', 'You may withdraw from the contract online at www.boutique.test.']) assert.ok(dit(t), t);
  // Le modèle ordinaire, d'avant le bouton : toutes les boutiques allemandes l'ont, il ne dit rien d'un retrait en ligne.
  for (const t of ['Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.', 'Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen zurückzuzahlen.', 'Možete jednostrano raskinuti: odustati od ugovora u roku od 14 dana.']) assert.ok(!dit(t), t);
  assert.ok(dit('Klicken Sie unten auf „Vertrag widerrufen“.'));
  for (const t of ['Tiene 14 días para desistir. En las compras online, los gastos de envío corren a cargo del cliente.', 'Bei Online-Bestellungen haben Sie ein Widerrufsrecht von 14 Tagen.', 'For online purchases you have a right of withdrawal of 14 days.']) assert.ok(!dit(t), t);
});

test('rétractation : « Fußgängerbogen » n’est pas le « ånger » suédois, et une fiche produit n’est pas un formulaire de rétractation', () => {
  assert.ok(!UNION.chemin.test('/fussgangerbogen/strassen-bogen.html'));
  for (const c of ['/angerratt', '/kundservice/ångerrätt', '/angra-avtal/angerformular']) assert.ok(UNION.chemin.test(c), c);
  assert.equal(formulaireRetractation('<form><label>Name auf dem Schild <input name="name"></label><label>Bestellmenge <input name="menge"></label><button>In den Warenkorb</button></form>', UNION), null);
});

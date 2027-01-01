// Le bouton de rétractation dans les autres langues de l'Union : mêmes règles que retractation.js, autres mots, phrases en anglais.
// Page en/eu-withdrawal-button-checker.html. Les mots officiels des 24 langues sont reconnus ; les tournures courantes, dans les langues ci-dessous.
import { LIBELLES, NATIONAUX } from './retractation-libelles.js';
import { FRANCAIS, bilanRetractation, simple } from './retractation.js';

const ou = (...morceaux) => new RegExp(morceaux.map((m) => m.source ?? m).join('|'), 'i');
const litteral = (t) => simple(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LIENS = LIBELLES.map((l) => litteral(l[3]));
const CONFIRMATIONS = [...LIBELLES, ...NATIONAUX].map((l) => litteral(l[4]));

// Tous ces motifs se lisent sur un texte sans accent ni majuscule : voir simple().
const CLAIR = {
  en: /\bwithdraw (?:here|online)\b|\bcancel (?:(?:my|the|your|a|this) )?contract\b|\bexercise (?:\w+ )?right (?:of|to) withdraw|\bonline withdrawal\b|\bwithdrawal (?:online|here|from (?:(?:the|a|my|your) )?contract)\b/,
  de: /\b(?:vertrage?|kaufvertrag|kauf|bestellung|auftrag|abo|abonnement|\w+versicherung)(?: \w+)? widerrufen\b|\b(?:hier|jetzt|online|elektronisch)(?: \w+){0,3} widerrufen\b|\bwiderruf (?:erklaren|anmelden|beantragen|bestatigen|einreichen|senden|absenden|starten|einleiten|ausuben|online|hier|meiner|ihrer|einer|des vertrags|der bestellung)\b|\bwiderrufs?[- ]?(?:button|formular|funktion|erklarung|antrag)\b|\bwiderrufsrecht (?:ausuben|online)\b|\bonline[- ]?widerruf\b/,
  es: /\bdesisti[r] (?:del?|de (?:un|mi|el|este|tu|su)|aqui|ahora|online)\b|\bdesist[ea] (?:del|aqui)\b|\b(?:formulario|solicitud|solicitar|boton|ejercer?|ejercitar|confirmar|comunicar|iniciar|tramitar|enviar|notificar|gestionar|funcion)(?: \w+){0,3} desistimiento\b|\bdesistimiento (?:online|aqui|en linea|electronico|de(?:l)? (?:contrato|compra|pedido))\b/,
  it: /\breced(?:ere|i|o)(?: \w+)? (?:dal(?:l'\w+)?|contratto|qui|ora|online)\b|\b(?:modulo|form|richiesta|richiedi|richiedere|esercita(?:re)?|conferma(?:re)?|pulsante|funzione|comunica(?:re)?|avvia(?:re)?|invia(?:re)?|procedura)(?: \w+){0,3} recesso\b|\brecesso (?:online|qui|digitale|dal (?:contratto|acquisto)|dall'(?:ordine|acquisto))\b/,
  nl: /\b(?:overeenkomst|bestelling|aankoop|koop|contract|order)(?: \w+){0,3}[ /(]+(?:herroepen|ontbinden)\b|\b(?:hier|online|direct|nu)(?: \w+){0,3} (?:herroepen|ontbinden)\b|\bherroep(?:en)? (?:hier|je|uw|mijn|jouw|de|een|overeenkomst|bestelling|aankoop)\b|^herroepen$|\bherroepings?[- ]?(?:formulier|knop|verzoek|functie)\b|\bherroeping (?:bevestigen|indienen|aanvragen|melden|starten|doorgeven|online)\b|\bherroepingsrecht (?:uitoefenen|gebruiken)\b/,
  pl: /\bodstapieni[ea] od umowy (?:tutaj|online|-? ?formularz)|\bodstapic od umowy\b|\bodstap(?:ic)? od umowy\b|\bformularz\w* odstapienia\b|\b(?:zglos|zgłos|potwierdz|zloz|złoz|wyslij|wyślij)(?: \w+){0,2} odstapieni/,
  pt: /\bretrat(?:e-se|ar-se) d[eo]\b|\b(?:formulario|pedido|exercer|botao|confirmar|solicitar)(?: \w+){0,3} (?:livre resolucao|retratacao|resolucao)\b|\blivre resolucao (?:online|do contrato|aqui)\b/,
  sv: /\bangra (?:avtal|kop|ditt|mitt|bestallning)\w*|\banger(?:blankett|formular|knapp|funktion)/,
  da: /\bfortryd (?:\w+ ){0,2}(?:aftale|køb|kob|ordre|bestilling)|\bfortrydelses(?:formular|knap|funktion)/,
  fi: /\bperuutustoiminto\b|\bperuuta (?:sopimus|tilaus|osto)\b|\bperuut(?:us|tamis)lomake/,
  hr: /^(?:online )?raskid ugovora\b|\bodustajem od\b|\bobrazac (?:za )?(?:jednostrani )?raskid/,
  cs: /\bodstoupeni (?:od (?:\w+ )?smlouvy )?(?:zde|online|\(?formular)|\bodstoupit od (?:\w+ )?smlouvy\b|\bformular (?:pro |k |na )?odstoupeni/,
  sk: /\bodstupeni[ea] (?:od (?:\w+ )?zmluvy )?(?:tu|online|\(?formular)\b|\bodstupit od (?:\w+ )?zmluvy\b|\bformular na odstupenie/,
  sl: /\bodstop(?:ite|iti|am) od (?:\w+ )?pogodbe\b|\bodstop od (?:\w+ )?pogodbe (?:tukaj|online)\b|\b(?:gumb|obrazec) za odstop\b/,
  el: /(?:φορμα|αιτημα|εντυπο|δηλωση|λειτουργια) υπαναχωρησης|υπαναχωρηση (?:απο (?:τη|την|τις) συμβαση )?εδω/,
  bg: /откаж(?:ете|и) се от (?:договор|поръчк|покупк)|(?:формуляр|заявление|бутон|функция) за отказ(?: от|$)|отказ от (?:договора?|поръчката?|покупката?) (?:тук|онлайн)/,
  lt: /\batsisaky(?:ti|kite) (?:\w+ )?sutarties\b|\bsutarties atsisakymo (?:forma|funkcija|prasymas)/,
  lv: /\b(?:atteikties|atteikumies|atsakies|atsakieties) no (?:\w+ )?liguma\b|\batteikuma (?:veidlapa|forma|funkcija)\b/,
  et: /\blepingust (?:taganemine|taganeda|taganemiseks) siin\b|\btaganemis(?:avaldus|vorm|nupp)|\btaganen\b/,
  hu: /\belallasi (?:nyilatkozat|urlap|gomb|funkcio|kerelem)|\bonline elallas\b|\belallas (?:itt|online)\b/,
  ro: /\bretrager(?:e|ea) din contract(?:ul)?\b|\bretrage(?:-te|ti-va)? din contract|\bformular\w* (?:de )?retragere/,
};
/** Ces liens-là en parlent, ou mènent à un règlement : rien ne dit qu'on peut renoncer ici. */
const FLOU = /\bwiderruf|\bdesistimiento\b|\brecess[io]\b|\bherroep|\bontbinding|\bodstapieni|\blivre resolucao\b|\bretratacao\b|\bangerratt|\bfortrydelsesret|\bperuut(?:us|tamis)oikeus|\bodstoupeni od|\bodstupeni[ea] od|\belallas|\bdreptul(?:ui)? de retragere|υπαναχωρ|отказ от (?:договор|поръчк|покупк)|\bodustaj|\bjednostran\w+ raskid|\bodstop od (?:\w+ )?(?:pogodb|nakup)|\btaganemis|\batteikuma|\batsisaky\w* (?:teis|sutart)|\bsutarties atsisak|\bodst(?:oupeni|upeni[ea])\b|\b(?:cancel|withdraw) (?:my |your |an |the )?order\b|\bbestelling annuleren\b|\bbestellung stornieren\b|\bcancelar (?:mi |el |un )?pedido\b|\bannulla(?:re)? (?:il mio |l'|un )?ordine\b/;
/** Un modèle à recopier ou une notice ne sont pas le moyen de se rétracter en ligne. */
const MODELE = /\bmuster|\bbelehrung|belehrung\b|\bmodel (?:withdrawal|cancellation|form)|\bmodelo\b|\bmodulo tipo\b|\bmodelformulier|\bstandaardformulier|\bvzor|\bwzor/;
/** « Zustimmung widerrufen » : ce sont les cookies, pas l'achat. */
const AUTRE = /zustimmung|einwilligung|consent|cookie|newsletter|toestemming/;

const PLATEFORMES = [
  ...FRANCAIS.plateformes,
  ['Shopware', /\/bundles\/storefront\/|\bshopware\b/i],
  ['OXID eSales', /\boxid(?:-|_)?(?:esales|eshop)?\b/i],
  ['JTL-Shop', /\bjtl[-_]?shop\b|\/templates\/NOVA\//i],
  ['Gambio', /\bgambio\b/i],
  ['plentymarkets', /\bplenty(?:markets|shop)\b/i],
  ['Lightspeed', /cdn\.webshopapp\.com/i],
  ['BigCommerce', /\.bigcommerce\.com/i],
];
const ALLER_AU_PANIER = /(?:^|[/=-])(?:panier|cart|basket|checkout|warenkorb|winkelwagen|winkelmand(?:je)?|carrito|cesta|carrello|koszyk|kosik|carrinho|varukorg\w*|\w*kurv|ostoskori|kosar|kosaric[ae]|cos(?:ul-meu|-de-cumparaturi|-cumparaturi)?|(?:prekiu-)?krepselis|grozs|ostukorv|καλαθι|количка|кошница|shopping-?cart|shop_cart|basketedit)(?:[/?#.]|$)/;
const AJOUTER = /in den warenkorb|a[ñn]adir al carrito|a[ñn]adir a la cesta|aggiungi al carrello|in winkel(?:wagen|mand)|toevoegen aan winkel|dodaj do koszyka|adicionar ao carrinho|l[äa]gg i varukorg|(?:l[æa]g|tilf[øo]j) (?:i|til) kurv|lis[äa][äa] ostoskoriin|do ko[šs][íi]k[ua]\b|kos[áa]rba\b|(?:\b[uv]|dodaj) ko[šs]aric[uo]\b|adaug[ăa](?:[țţt]i)? [îi]n co[șşs]|\b(?:pievienot|ielikt|likt) groz[āa]m?|(?:^|[^a-z])[įi] krep[šs]el[įi]|lisa (?:ostu)?korvi|добави в (?:количката|кошницата)|(?:προσθ[ήη]κη|προσθ[έε]στε) στο καλ[άα]θι/;
const ACHETER = /^(?:in den (?:warenkorb|einkaufswagen)|(?:zum |mein )?warenkorb|jetzt kaufen|anadir (?:al carrito|a la cesta)|agregar al carrito|(?:mi |ver )?(?:carrito|cesta)|comprar(?: ahora)?|aggiungi al carrello|(?:il mio )?carrello|acquista(?: ora)?|(?:in|naar|toevoegen aan)(?: de| mijn)? winkel(?:wagen|mand|mandje)|(?:mijn )?winkel(?:wagen|mandje)|dodaj do koszyka|koszyk|adicionar ao carrinho|carrinho|lagg i varukorg(?:en)?|varukorg|(?:læg|tilføj) i kurv(?:en)?|kurv|lisaa ostoskoriin|(?:pridat |vlozit )?do (?:kosiku|kosika)|(?:nakupni |nakupny )?kosik|kosar(?:ba(?: \w+)?)?|(?:(?:dodaj )?[uv] )?kosaric[auo]|(?:u kosaricu )?kupi(?:ti)?|adauga(?:ti)? in cos(?:ul de cumparaturi)?|cos(?:ul (?:meu|de cumparaturi))?|cumpara(?: acum)?|(?:i )?krepseli[s]?|pirkti|(?:(?:pievienot|ielikt|likt) )?groz(?:s|a|am)|pirkt|(?:lisa )?(?:ostukorvi?|korvi)|osta|(?:добави в )?(?:количка(?:та)?|кошница(?:та)?)|купи|(?:προσθηκη στο )?καλαθι|αγορα|add to (?:cart|basket|bag)|(?:view |my )?(?:cart|basket|bag)|buy now)(?: ?\(?\d*\)?)?$/;
const PROS = /\btrade (?:customers )?only\b|\bbusiness customers only\b|\bnur fur (?:gewerbetreibende|gewerbekunden|unternehmer)|\bausschließlich (?:an|fur) (?:gewerb|unternehm|geschaftskunden)|\bkein verkauf an privat|\bsolo (?:para )?profesionales\b|\bexclusiv\w* (?:para|a) profesionales\b|\bsolo (?:per |a )?(?:aziende|professionisti|rivenditori)\b|\b(?:uitsluitend|alleen) (?:voor |aan )?(?:zakelijke|bedrijven|ondernemers)/;

const CHEMIN = /widerruf|desist|recesso|recedere|herroep|ontbind|odstap|odst[oú]up|retratac|livre[-_]resolu|[aå]nger|fortryd|withdraw|odust|raskid|odstop-od|retrager|elallas|atsisaky|atteikum|taganemi|peruutus|ypanaxor|ypanachor|otkaz-ot/;
const CONDITIONS = /\bagb\b|gesch[äa]e?ftsbedingungen|condiciones[-_ ]+(?:generales|de[-_ ]+(?:la[-_ ]+)?(?:venta|compra|contrat))|condizioni[-_ ]+(?:generali|di[-_ ]+vendita)|algemene[-_ ]*voorwaarden|\bregulamin|condi[cç][oõ]es[-_ ]+gerais|obchodn[ií][-_ ]podm|allm[äa]nna[-_ ]villkor|k[öo]pvillkor|handelsbetingelser|(?:toimitus|sopimus)ehdot|(?:op[ćc]i|uvjeti)[-_ ](?:uvjeti|poslovanja|kupnje|prodaje)|splo[šs]ni[-_ ]pogoji|pogoji[-_ ]poslovanja|termeni[-_ ][șşs]i[-_ ]condi[țţt]ii|\b[áa]szf\b|pirkimo[-_ ]taisykl|distances[-_ ]l[īi]gum|m[üu][üu]gitingimus|общи[-_ ]условия|obshti[-_ ]uslovi|όροι[-_ ]χρήσης|οροι[-_ ]χρησης|oroi[-_ ]|\bterms\b/;
/** serveur/site.js lit ces pages avant les fiches des produits. */
export const PAGE_DE_VENTE_UE = ou(FRANCAIS.pageDeVente, CHEMIN, CONDITIONS, /returns?[-_ ]policy|retoure|r[üu]e?ckgabe|devoluc|\bresi\b|retourneren/);

const page = (adresse) => { const { pathname } = new URL(adresse); let chemin = pathname; try { chemin = decodeURI(pathname); } catch { /* adresse mal encodée : gardée telle quelle */ } return chemin === '/' ? 'the home page' : `“${chemin}”`; };

export const UNION = {
  plateformes: PLATEFORMES,
  panier: ou(FRANCAIS.panier, ALLER_AU_PANIER),
  ajouter: ou(FRANCAIS.ajouter, AJOUTER),
  acheter: ou(FRANCAIS.acheter, ACHETER),
  pros: ou(FRANCAIS.pros, PROS),
  clair: ou(FRANCAIS.clair, ...LIENS, ...CONFIRMATIONS, ...Object.values(CLAIR)),
  flou: ou(FRANCAIS.flou, FLOU),
  modele: MODELE,
  autreChose: AUTRE,
  adresse: /retractation|widerruf|desistimiento|recesso|herroep|withdrawal/i,
  chemin: ou(FRANCAIS.chemin, CHEMIN),
  pageDeVente: PAGE_DE_VENTE_UE,
  cgv: ou(FRANCAIS.cgv, CONDITIONS),
  cgvEnParlent: ou(FRANCAIS.cgvEnParlent, ...LIENS, /\b(?:withdrawal|cancellation) (?:function|button)|\bwiderrufs-?(?:button|funktion)|\b(?:funcion|boton) de desistimiento|\b(?:funzione|pulsante) di recesso|\b(?:herroepings|ontbindings)(?:knop|functie)|\bwithdraw (?:from [^.]{0,40})?online/),
  commande: ou(FRANCAIS.commande, /bestell|vertrag|auftrag|pedido|contrato|ordine|contratto|overeenkomst|zamowieni|umow|encomenda|objednav|comanda|rendeles|narudz|narocil|поръчк|παραγγελ|uzsakym|pasutij|tellimus|tilau|bestalln|\bordre|smlouv|zmluv|ugovor|pogodb|договор|συμβασ|sutart|ligum|leping|szerzod/),
  nom: ou(FRANCAIS.nom, /\bnombre\b|apellido|\bnome\b|cognome|\bnaam\b|\bimie\b|nazwisko|\bnamn\b|\bnavn\b|\bnimi\b|\bjmeno\b|\bmeno\b|\bnume(?:le)?\b|\bprezime\b|\bpriimek\b|\bpriezvisko\b|\bnev\b|\bime\b|(?:^| )име(?:$| |на)|ονομα|\bvardas\b|\bvards\b|\bperekonnanimi\b/),
  courriel: ou(FRANCAIS.courriel, /\bcorreo\b/),
  confirme: ou(FRANCAIS.confirme, ...CONFIRMATIONS, /confirm\w*.{0,20}(?:withdraw|cancellation|desistimiento|recesso|retratacao)|(?:widerruf|herroeping|ontbinding).{0,20}bevestig|widerruf.{0,20}bestatig/),
  dire: {
    page,
    vente: 'Online sales',
    pasDeBoutique: 'The tool found no shopping cart and no “buy” button in the pages it read. A website that only presents a business, with a contact or quote form, has nothing to add.',
    soiMeme: ['Check this yourself', 'Can a customer pay for a booking, a course or a subscription on your site? That is a contract made online too. See “Who needs it” below.'],
    boutique: (outil, pros) => `This site has a cart${outil ? `, with ${outil}` : ''}. ${pros ? 'It says it sells to businesses: the rule only covers sales to consumers.' : 'The rule applies as soon as a consumer in the EU can order, unless every product you sell is exempt.'}`,
    lien: 'The link',
    lienClair: (texte, ou_, nombre, total) => `“${texte}” is visible from ${ou_}${nombre > 1 ? `, and on ${nombre} of the ${total} pages read` : ''}.`,
    lienLoin: (texte, ou_) => `“${texte}” exists, but the tool only saw it on ${ou_}. The function must be prominent and easy to reach: add the link at the bottom of every page.`,
    lienCache: (texte) => `“${texte}” is in the code but hidden. A script may show it later: open your shop on a phone and look for it.`,
    lienFlou: (texte, ou_) => `The tool found “${texte}” on ${ou_}. Those words do not say that a customer can withdraw here. The official wording is clearer: copy it from the table below.`,
    lienPapier: (texte) => `“${texte}” leads to a file to fill in and send back. Keep it, but it does not replace online withdrawal.`,
    lienAbsent: (total) => `No withdrawal link or button in the ${total > 1 ? `${total} pages` : 'page'} read. If it only appears inside the customer account, or is added by a script, the tool cannot see it: check by eye.`,
    formulaire: 'The form',
    sansNom: 'the customer’s name',
    sansCourriel: 'where to send the acknowledgement',
    formulaireIncomplet: (ou_, manque, confirme) => `It is on ${ou_}, but the tool could not find a field for ${manque.join(', or for ')}.${confirme ? '' : ' If there is another step, check that it asks for it.'}`,
    formulaireComplet: (ou_) => `On ${ou_}, it asks for the name, the order and the e-mail address.`,
    formulaireIllisible: 'The tool could not read it: it may open with a script, or after signing in. Try it like a customer, without an account.',
    envoi: 'The confirmation button',
    envoiBon: (texte) => `It says “${texte}”.`,
    envoiAutre: (texte) => `It says “${texte}”. The last button must say “confirm withdrawal”, or something just as clear, in the customer’s language. Go through every step like a customer.`,
    conditions: 'The terms of sale',
    conditionsAbsentes: 'The tool did not read a page of terms and conditions. Customers must be told that the withdrawal function exists, and where it is.',
    conditionsBonnes: 'They mention online withdrawal. Check that they give the exact address of the link.',
    conditionsMuettes: (clair) => `${clair ? 'They do not seem to say' : 'They will have to say'} where to withdraw online. Customers must be told that the function exists, and where it is.`,
    verdicts: {
      pasDeBoutique: 'No online shop found on this site',
      cache: 'A hidden button, to check by eye',
      flou: 'There is a link, but it is not clear enough',
      absent: 'No withdrawal button found',
      loin: 'There is a link, but it is hard to find',
      aCorriger: (n) => `The button is there, with ${n} ${n > 1 ? 'points' : 'point'} to fix`,
      enPlace: 'The withdrawal button is in place',
    },
  },
};

export const bilanUnion = (pages) => bilanRetractation(pages, UNION);

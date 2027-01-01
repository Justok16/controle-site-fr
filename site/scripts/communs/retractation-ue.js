// Le bouton de rétractation dans les autres langues de l'Union : mêmes règles que retractation.js, autres mots. Les phrases du bilan sont dans retractation-dire.js.
// Pages en/eu-withdrawal-button-checker.html, es/boton-de-desistimiento.html et de/widerrufsbutton-pruefen.html. Les mots officiels des 24 langues sont reconnus ; les tournures courantes, dans les langues ci-dessous.
import { DIRE } from './retractation-dire.js';
import { CLAUSES, LIBELLES, NATIONAUX } from './retractation-libelles.js';
import { FRANCAIS, bilanRetractation, simple } from './retractation.js';

const ou = (...morceaux) => new RegExp(morceaux.map((m) => m.source ?? m).join('|'), 'i');
const litteral = (t) => simple(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LIENS = LIBELLES.map((l) => litteral(l[3]));
// « Vertrag widerrufen », « raskid ugovora » : sans le mot « ici », ces libellés sont aussi la formule ordinaire de toutes les conditions de vente (« wenn Sie diesen Vertrag widerrufen »). Entre guillemets, ils nomment bien le bouton.
const SANS_ICI = new Set(['hr', 'da', 'et', 'de', 'hu', 'lv']);
const NOMMES = LIBELLES.map((l) => (SANS_ICI.has(l[0]) ? `["„“”«»‚‘'] ?${litteral(l[3])} ?["„“”«»‚‘']` : litteral(l[3])));
const CONFIRMATIONS = [...LIBELLES, ...NATIONAUX].map((l) => litteral(l[4]));

// Tous ces motifs se lisent sur un texte sans accent ni majuscule : voir simple().
const CLAIR = {
  en: /\bwithdraw (?:here|online)\b|\bcancel (?:(?:my|the|your|a|this) )?contract\b|\bexercise (?:\w+ )?right (?:of|to) withdraw|\bonline withdrawal\b|\bwithdrawal (?:online|here|from (?:(?:the|a|my|your) )?contract)\b/,
  de: /\b(?:vertrage?|kaufvertrag|kauf|bestellung|auftrag|abo|abonnement|\w+versicherung)(?: \w+)? widerrufen\b|\b(?:hier|jetzt|online|elektronisch)(?: \w+){0,3} widerrufen\b|\bwiderruf (?:erklaren|anmelden|beantragen|bestatigen|einreichen|senden|absenden|starten|einleiten|ausuben|online|hier|meiner|ihrer|einer|des vertrags|der bestellung)\b|\bwiderrufs?[- ]?(?:button|formular|funktion|erklarung|antrag)\b|\bwiderrufsrecht (?:ausuben|online)\b|\bonline[- ]?widerruf\b/,
  // Avec le catalan, le galicien et le basque : ces boutiques-là sont aussi en Espagne.
  es: /\bdesisti[r] (?:del?|do|de (?:un|mi|el|este|tu|su)|aqui|ahora|online)\b|\bdesist[ea] (?:del|aqui)\b|\b(?:formulario|solicitud|solicitar|boton|ejercer?|ejercitar|confirmar|comunicar|iniciar|tramitar|enviar|notificar|gestionar|funcion)(?: \w+){0,3} desistim(?:iento|ento|ent)\b|\bdesistim(?:iento|ento|ent) (?:online|aqui|en linea|electronico|de(?:l)? (?:contrato|contracte|compra|pedido))\b|\bformulari (?:\w+ )?desistiment\b|\bkontratutik atzera egi[nt]|\batzera egiteko (?:botoia|inprimakia|eskaera)/,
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
const FLOU = /\bwiderruf|\bdesistim(?:iento|ento|ent)\b|\batzera egiteko eskubidea\b|\brecess[io]\b|\bherroep|\bontbinding|\bodstapieni|\blivre resolucao\b|\bretratacao\b|\bangerratt|\bfortrydelsesret|\bperuut(?:us|tamis)oikeus|\bodstoupeni od|\bodstupeni[ea] od|\belallas|\bdreptul(?:ui)? de retragere|υπαναχωρ|отказ от (?:договор|поръчк|покупк)|\bodustaj|\bjednostran\w+ raskid|\bodstop od (?:\w+ )?(?:pogodb|nakup)|\btaganemis|\batteikuma|\batsisaky\w* (?:teis|sutart)|\bsutarties atsisak|\bodst(?:oupeni|upeni[ea])\b|\b(?:cancel|withdraw) (?:my |your |an |the )?order\b|\bbestelling annuleren\b|\bbestellung stornieren\b|\bcancelar (?:mi |el |un )?pedido\b|\bannulla(?:re)? (?:il mio |l'|un )?ordine\b/;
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
const ALLER_AU_PANIER = /(?:^|[/=-])(?:panier|cart|basket|checkout|warenkorb|winkelwagen|winkelmand(?:je)?|carrito|cesta|carro|carret|cistell[ao]?|carrino|saskia|carrello|koszyk|kosik|carrinho|varukorg\w*|\w*kurv|ostoskori|kosar|kosaric[ae]|cos(?:ul-meu|-de-cumparaturi|-cumparaturi)?|(?:prekiu-)?krepselis|grozs|ostukorv|καλαθι|количка|кошница|shopping-?cart|shop_cart|basketedit)(?:[/?#.]|$)/;
const AJOUTER = /in den warenkorb|a[ñn]adir a(?:l| la| mi) (?:carrito|carro|cesta|bolsa)|afegeix (?:al|a la) (?:carret|cistell)|afegir (?:al|a la) (?:carret|cistell)|engadir (?:ao|[áa]) (?:carri[ñn]o|cesta)|saskira gehitu|gehitu saskira|aggiungi al carrello|in winkel(?:wagen|mand)|toevoegen aan winkel|dodaj do koszyka|adicionar ao carrinho|l[äa]gg i varukorg|(?:l[æa]g|tilf[øo]j) (?:i|til) kurv|lis[äa][äa] ostoskoriin|do ko[šs][íi]k[ua]\b|kos[áa]rba\b|(?:\b[uv]|dodaj) ko[šs]aric[uo]\b|adaug[ăa](?:[țţt]i)? [îi]n co[șşs]|\b(?:pievienot|ielikt|likt) groz[āa]m?|(?:^|[^a-z])[įi] krep[šs]el[įi]|lisa (?:ostu)?korvi|добави в (?:количката|кошницата)|(?:προσθ[ήη]κη|προσθ[έε]στε) στο καλ[άα]θι/;
const ACHETER = /^(?:in den (?:warenkorb|einkaufswagen)|(?:zum |mein )?warenkorb|jetzt kaufen|anadir a(?:l| la| mi) (?:carrito|carro|cesta|bolsa)|(?:afegeix|afegir) (?:al|a la) (?:carret|cistell[ao]?)|engadir (?:ao|a) (?:carrino|cesta)|saskira gehitu|gehitu saskira|agregar al carrito|(?:mi |ver )?(?:carrito|cesta)|comprar(?: ahora)?|aggiungi al carrello|(?:il mio )?carrello|acquista(?: ora)?|(?:in|naar|toevoegen aan)(?: de| mijn)? winkel(?:wagen|mand|mandje)|(?:mijn )?winkel(?:wagen|mandje)|dodaj do koszyka|koszyk|adicionar ao carrinho|carrinho|lagg i varukorg(?:en)?|varukorg|(?:læg|tilføj) i kurv(?:en)?|kurv|lisaa ostoskoriin|(?:pridat |vlozit )?do (?:kosiku|kosika)|(?:nakupni |nakupny )?kosik|kosar(?:ba(?: \w+)?)?|(?:(?:dodaj )?[uv] )?kosaric[auo]|(?:u kosaricu )?kupi(?:ti)?|adauga(?:ti)? in cos(?:ul de cumparaturi)?|cos(?:ul (?:meu|de cumparaturi))?|cumpara(?: acum)?|(?:i )?krepseli[s]?|pirkti|(?:(?:pievienot|ielikt|likt) )?groz(?:s|a|am)|pirkt|(?:lisa )?(?:ostukorvi?|korvi)|osta|(?:добави в )?(?:количка(?:та)?|кошница(?:та)?)|купи|(?:προσθηκη στο )?καλαθι|αγορα|add to (?:cart|basket|bag)|(?:view |my )?(?:cart|basket|bag)|buy now)(?: ?\(?\d*\)?)?$/;
const PROS = /\btrade (?:customers )?only\b|\bbusiness customers only\b|\bnur fur (?:gewerbetreibende|gewerbekunden|unternehmer)|\bausschließlich (?:an|fur) (?:gewerb|unternehm|geschaftskunden)|\bkein verkauf an privat|\bsolo (?:para )?profesionales\b|\bexclusiv\w* (?:para|a) profesionales\b|\bsolo (?:per |a )?(?:aziende|professionisti|rivenditori)\b|\b(?:uitsluitend|alleen) (?:voor |aan )?(?:zakelijke|bedrijven|ondernemers)/;

const CHEMIN = /widerruf|desist|atzera-egi|recesso|recedere|herroep|ontbind|odstap|odst[oú]up|retratac|livre[-_]resolu|(?:^|[^a-z])[aå]nger|fortryd|withdraw|odust|raskid|odstop-od|retrager|elallas|atsisaky|atteikum|taganemi|peruutus|ypanaxor|ypanachor|otkaz-ot/;
const CONDITIONS = /\bagb\b|gesch[äa]e?ftsbedingungen|widerrufs(?:belehrung|recht)|pol[ií]tica[-_ ]+de[-_ ]+(?:devoluc|cambios|desisti)|derecho[-_ ]+de[-_ ]+desistimiento|condicions[-_ ]+(?:generals|de[-_ ]+(?:venda|compra))|condici[óo]ns[-_ ]+xerais|baldintza[-_ ]+orokorrak|condiciones[-_ ]+(?:generales|de[-_ ]+(?:la[-_ ]+)?(?:venta|compra|contrat))|condizioni[-_ ]+(?:generali|di[-_ ]+vendita)|algemene[-_ ]*voorwaarden|\bregulamin|condi[cç][oõ]es[-_ ]+gerais|obchodn[ií][-_ ]podm|allm[äa]nna[-_ ]villkor|k[öo]pvillkor|handelsbetingelser|(?:toimitus|sopimus)ehdot|(?:op[ćc]i|uvjeti)[-_ ](?:uvjeti|poslovanja|kupnje|prodaje)|splo[šs]ni[-_ ]pogoji|pogoji[-_ ]poslovanja|termeni[-_ ][șşs]i[-_ ]condi[țţt]ii|\b[áa]szf\b|pirkimo[-_ ]taisykl|distances[-_ ]l[īi]gum|m[üu][üu]gitingimus|общи[-_ ]условия|obshti[-_ ]uslovi|όροι[-_ ]χρήσης|οροι[-_ ]χρησης|oroi[-_ ]|\bterms\b/;
/** serveur/site.js lit ces pages avant les fiches des produits. */
export const PAGE_DE_VENTE_UE = ou(FRANCAIS.pageDeVente, CHEMIN, CONDITIONS, /returns?[-_ ]policy|retoure|r[üu]e?ckgabe|devoluc|\bresi\b|retourneren/);

// « Puede desistir en línea desde… », « den Vertrag online widerrufen » : la clause dite autrement que dans le modèle. « En ligne » seul ne suffit pas : « pour un achat en ligne, vous avez 14 jours » ne dit pas où se rétracter.
const EN_LIGNE = /\bwithdraw\w* (?:\w+ ){0,4}online (?:at|via|through|using|on (?:our|the|this))\b|\b(?:widerruf\w*|vertrag|bestellung)(?: \w+){0,4} (?:online|elektronisch) (?:unter|uber|auf|erklaren|ausuben|widerrufen)\b|\bdesist(?:ir|imiento)(?: \w+){0,4} (?:en linea|online) (?:en|desde|a traves|mediante|con|pulsando)\b|\brece(?:sso|dere)(?: \w+){0,4} online (?:su|sul|sulla|tramite|alla|dalla|all'|cliccando)|\bherroep\w*(?: \w+){0,4} online (?:via|op|uitoefenen|doorgeven)\b/;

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
  cgvEnParlent: ou(FRANCAIS.cgvEnParlent, ...NOMMES, ...CLAUSES.map(litteral), EN_LIGNE, /\b(?:withdrawal|cancellation) (?:function|button)|\bwiderrufs-?(?:button|funktion)|\b(?:funcion|boton) de desistimiento|\b(?:funzione|pulsante) di recesso|\b(?:herroepings|ontbindings)(?:knop|functie)|\bwithdraw (?:from [^.]{0,40})?online/),
  commande: ou(FRANCAIS.commande, /bestell|vertrag|auftrag|pedido|contrato|ordine|contratto|overeenkomst|zamowieni|umow|encomenda|objednav|comanda|rendeles|narudz|narocil|поръчк|παραγγελ|uzsakym|pasutij|tellimus|tilau|bestalln|\bordre|smlouv|zmluv|ugovor|pogodb|договор|συμβασ|sutart|ligum|leping|szerzod/),
  nom: ou(FRANCAIS.nom, /\bnombre\b|apellido|\bnome\b|cognome|\bnaam\b|\bimie\b|nazwisko|\bnamn\b|\bnavn\b|\bnimi\b|\bjmeno\b|\bmeno\b|\bnume(?:le)?\b|\bprezime\b|\bpriimek\b|\bpriezvisko\b|\bnev\b|\bime\b|(?:^| )име(?:$| |на)|ονομα|\bvardas\b|\bvards\b|\bperekonnanimi\b/),
  courriel: ou(FRANCAIS.courriel, /\bcorreo\b/),
  confirme: ou(FRANCAIS.confirme, ...CONFIRMATIONS, /confirm\w*.{0,20}(?:withdraw|cancellation|desistimiento|recesso|retratacao)|(?:widerruf|herroeping|ontbinding).{0,20}bevestig|widerruf.{0,20}bestatig/),
  dire: DIRE.en,
};

/** langue : celle du bilan, 'en', 'es' ou 'de'. Les boutiques, elles, sont lues dans les 24 langues. */
export const bilanUnion = (pages, langue = 'en') => bilanRetractation(pages, { ...UNION, dire: DIRE[langue] });

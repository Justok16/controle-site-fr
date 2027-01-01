// La page allemande du bouton de rétractation : § 356a BGB pour l'Allemagne, § 13a FAGG pour l'Autriche.
import { enClair, nombre } from '../gabarit.js';
import { PAYS, PHRASES, barres, copier, demonstration, ecartees, enPage, fiches, mesure, message, pageDuPays, tableauDesPays } from '../retractation-page.js';
import { ACCUSES } from '../scripts/communs/accuse.js';

const JOUR = '2027-01-01';
const bgb = (n) => `https://www.gesetze-im-internet.de/bgb/__${n}.html`;
const uwg = (n) => `https://www.gesetze-im-internet.de/uwg_2004/__${n}.html`;
const EGBGB = 'https://www.gesetze-im-internet.de/bgbeg/art_246a__1.html';
const FAGG = 'https://www.ris.bka.gv.at/Dokumente/Bundesnormen/NOR40279256/NOR40279256.pdf';
const FAGG_GANZ = 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&amp;Gesetzesnummer=20008847';
const BUSSGELD = 'https://dejure.org/gesetze/EGBGB/246e.html';
const RICHTLINIE = 'https://eur-lex.europa.eu/eli/dir/2023/2673/oj/deu';
const EVZ = 'https://www.evz.de/themen/einkaufen-digitales/online-handel/widerrufsbutton/';
const EUROPA = '../en/eu-withdrawal-button-checker.html';

const FORMULAR = `<h1>Vertrag widerrufen</h1>
<p>Sie können Ihren Vertrag innerhalb von 14 Tagen nach Erhalt der Ware (bei Dienstleistungen: nach Vertragsschluss) ohne Angabe von Gründen widerrufen.</p>
<form method="post" action="/widerruf">
  <label for="name">Vor- und Nachname</label>
  <input id="name" name="name" autocomplete="name" required>
  <label for="bestellung">Bestell- oder Vertragsnummer</label>
  <input id="bestellung" name="bestellung" required>
  <label for="artikel">Nur einzelne Artikel? Welche? (freiwillig)</label>
  <input id="artikel" name="artikel">
  <label for="email">E-Mail-Adresse für die Eingangsbestätigung</label>
  <input id="email" name="email" type="email" autocomplete="email" required>
  <button type="submit">Widerruf bestätigen</button>
</form>`;
const BESTAETIGUNG = ACCUSES.de({ nom: '[Vor- und Nachname]', commande: '[Bestellnummer]', courriel: '[E-Mail-Adresse]', jour: '[Datum]', heure: '[Uhrzeit]', retour: '[Adresse für die Rücksendung]', produit: '[Nur bei Waren] ', boutique: '[Name des Shops]' });

const SYSTEME = [
  ['<a href="https://docs.shopware.com/de/shopware-6/konfiguration/einstellungen/shop/stammdaten/">Shopware 6</a>', 'Ab Version 6.7.10.0: Aktivieren Sie in den Stammdaten die Option „Button ‚Vertrag widerrufen‘ im Footer anzeigen“ und prüfen Sie dort das Shopseiten-Layout für den Widerrufsantrag.', 'Shopware'],
  ['<a href="https://developer.woocommerce.com/2026/08/27/order-withdrawal-woocommerce-11-1/" hreflang="en">WooCommerce</a>', 'Seit Version 11.1 (September 2026) liefert die Funktion „Widerruf“ die Seite, das Formular, den letzten Button und die Eingangsbestätigung. Sie ist standardmäßig deaktiviert: Aktivieren Sie sie unter <b>WooCommerce &gt; Einstellungen &gt; Erweitert &gt; Funktionen</b>. Den Link setzen Sie danach selbst, zum Beispiel in den Footer. Vergleichen Sie die Beschriftungen mit denen auf dieser Seite.', 'WooCommerce'],
  ['<a href="https://help.shopify.com/de/manual/compliance/legal/eu-right-of-withdrawal">Shopify</a>', 'Richten Sie Self-Service-Rückgaben und -Stornierungen ein, mit mindestens 14 Tagen Rückgabefrist, und verlinken Sie sie gut sichtbar. Laut Shopify können diese Regeln „dazu beitragen“, die Anforderung zu erfüllen: Prüfen Sie den Rest mit den Schritten auf dieser Seite.', 'Shopify'],
  ['<a href="https://www.strato.de/faq/webshop/widerrufsbutton-im-smartwebshop-erstellen/">STRATO SmartWebshop</a>', 'Aktivieren Sie unter <b>Konfiguration &gt; Einstellungen &gt; Allgemeine Einstellungen &gt; Warenkorb</b> den „Widerrufsantrag für Bestellungen“ und veröffentlichen Sie die Website neu. Hängen Sie dann an die Adresse der Seite „Mein Konto“ den Zusatz <code>?withdrawalForm=true</code> an und verlinken Sie sie im Kopf- oder Fußbereich als „Vertrag widerrufen“.'],
  ['<a href="https://support.squarespace.com/hc/de/articles/46757991027213">Squarespace</a>', 'Fügen Sie dem Footer einen Formular-Block im Lightbox-Modus hinzu: So wird er zum Button. Die Eingangsbestätigung müssen Sie selbst versenden.', 'Squarespace'],
  ['<a href="https://support.wix.com/en/article/displaying-an-order-cancelation-button-on-your-site" hreflang="en">Wix</a>', 'Legen Sie eine Seite mit einem Formular an und einen Button, der sie öffnet. Beschriften Sie ihn mit „Vertrag widerrufen“.', 'Wix'],
];

const FAQ = [
  ['Ab wann ist der Widerrufsbutton Pflicht?', 'In Deutschland seit dem 19. Juni 2026 (§ 356a BGB), in Österreich für Verträge, die nach dem 30. September 2026 geschlossen werden (§ 13a FAGG). Ist der Button einmal da, können Kunden damit in der Regel auch ältere Verträge widerrufen, solange deren Widerrufsfrist noch läuft.'],
  ['Was muss auf dem Widerrufsbutton stehen?', '„Vertrag widerrufen“, und auf dem letzten Button „Widerruf bestätigen“. Das Gesetz erlaubt auch andere Wörter, wenn sie gleichbedeutend und eindeutig sind. „Widerrufsrecht“, „Widerrufsbelehrung“ oder „Retoure“ sagen nicht, dass man hier widerrufen kann.'],
  ['Reicht ein Link im Footer?', 'Ein Link ist möglich, das schreibt auch das Europäische Verbraucherzentrum Deutschland. Er muss gut lesbar, hervorgehoben und leicht zu finden sein. Der Footer ist ein üblicher Platz, aber kein Freibrief: Ein blasser, winziger Link zwischen zwanzig anderen ist nicht hervorgehoben.'],
  ['Muss der Widerrufsbutton ohne Login erreichbar sein?', 'Ja, wenn man bei Ihnen ohne Kundenkonto bestellen kann. Nur wenn der Kauf ein Konto voraussetzt, darf der Button nach Auskunft des Europäischen Verbraucherzentrums allein im Login-Bereich stehen.'],
  ['Brauchen auch Kleinunternehmer einen Widerrufsbutton?', 'Ja. § 356a BGB kennt keine Ausnahme für kleine Betriebe. Entscheidend ist, ob Verbraucher online bestellen können und ob dafür ein Widerrufsrecht besteht.'],
  ['Gilt die Pflicht auch im B2B-Bereich?', 'Nein. Das gesetzliche Widerrufsrecht steht nur Verbrauchern zu. Es muss aber klar sein, dass Verbraucher bei Ihnen nicht bestellen können.'],
  ['Was ist der Unterschied zum Kündigungsbutton?', 'Mit dem Widerrufsbutton machen Kunden einen Vertrag in den ersten 14 Tagen rückgängig. Mit dem Kündigungsbutton (§ 312k BGB) beenden sie einen laufenden Vertrag, etwa ein Abo. Wer online Abos verkauft, braucht in der Regel beide.'],
  ['Muss man auch nur einen Teil der Bestellung widerrufen können?', 'Das ist nicht eindeutig geklärt. Nach Auskunft des Europäischen Verbraucherzentrums müssen Sie es nicht anbieten. § 356a Abs. 2 BGB nennt aber auch Angaben zu dem Teil des Vertrags, den der Kunde widerrufen möchte. Sicherer ist deshalb ein freiwilliges Feld im Formular: „Nur einzelne Artikel? Welche?“'],
  ['Ersetzt der Button das Muster-Widerrufsformular?', 'Nein. Widerrufsbelehrung und Muster-Widerrufsformular bleiben Pflicht. Der Button kommt hinzu, und die Widerrufsbelehrung muss ihn erwähnen.'],
  ['Kann sich das Tool irren?', 'Ja. Es liest den Code von höchstens zehn Seiten, ohne Kundenkonto. Einen Button, den ein Skript später einfügt, oder einen Link im Kundenbereich sieht es nicht. Es weiß auch nicht, ob für Ihre Produkte ein Widerrufsrecht besteht. Es zeigt Ihnen, wo Sie nachsehen sollten, und Sie entscheiden.'],
];

const LAENDER = { Germany: 'Deutschland', Italy: 'Italien', France: 'Frankreich', Spain: 'Spanien', Netherlands: 'Niederlande' };
const ab = (pays) => enClair(PAYS.liste.find((p) => p.pays === pays).date, 'de');

export default () => {
  const d = mesure('Germany');
  const sansLien = d.boutiques - d.clair;
  return pageDuPays({
    langue: 'de', jour: JOUR,
    titre: 'Widerrufsbutton prüfen: kostenloser Test für Online-Shops',
    description: 'Pflicht seit dem 19. Juni 2026: Prüfen Sie kostenlos, ob Ihr Online-Shop den Widerrufsbutton nach § 356a BGB hat. Mit Mustertexten zum Kopieren.',
    h1: 'Hat Ihr Online-Shop einen Widerrufsbutton?',
    nomCourt: 'Widerrufsbutton',
    chapo: 'Wer online kauft, muss auch online widerrufen können. Geben Sie die Adresse Ihres Shops ein: Das Tool sucht den Link, das Formular und den Satz in Ihrer Widerrufsbelehrung.',
    adresse: { nom: 'Adresse Ihres Shops', exemple: 'www.mein-shop.de', bouton: 'Button suchen' },
    garantie: 'Kostenlos. Ohne Konto, ohne Cookies.',
    outil: { nom: 'Widerrufsbutton-Prüfung', navigateur: 'Webbrowser', description: `Sucht in einem Online-Shop die Widerrufsfunktion nach § 356a BGB (Deutschland, seit 19. Juni 2026) und § 13a FAGG (Österreich, seit 1. Oktober 2026): Link, Formular, Bestätigungsbutton, AGB und Widerrufsbelehrung. Am ${enClair(JOUR, 'de').replace(/\u00a0/g, ' ')} zeigten ${d.part} % von ${d.boutiques} deutschen Shops einen eindeutigen Link auf der Startseite.` },
    resultat: 'Ergebnis',
    miseAJour: (datum) => `Aktualisiert am ${datum} von <a href="https://dig16.fr/" hreflang="fr">DIG16</a>.`,
    questions: { id: 'fragen', nom: 'Häufige Fragen' },
    faq: FAQ,
    avis: 'Diese Seite ist ein Leitfaden, keine Rechtsberatung. Gesetzestexte: gesetze-im-internet.de, dejure.org und RIS. Fragen Sie im Zweifel eine Anwältin, einen Anwalt oder Ihre Kammer.',
    contenu: `<div class="reponse"><p>Der Widerrufsbutton ist in Deutschland <strong>seit dem 19. Juni 2026</strong> Pflicht, in Österreich seit dem 1. Oktober 2026. § 356a BGB verlangt von Online-Shops, die an Verbraucher verkaufen, vier Dinge: einen gut sichtbaren Link „Vertrag widerrufen“, ein kurzes Formular, einen Button „Widerruf bestätigen“ und eine Eingangsbestätigung mit Datum und Uhrzeit.</p></div>
<h2 id="muster">Mustertexte für den Widerrufsbutton</h2>
<p>Probieren Sie das Beispiel aus: Ändern Sie den Namen oder die Bestellnummer und bestätigen Sie. Es wird nichts gesendet.</p>
${demonstration({
    langue: 'de', boutique: 'Keramikladen Muster', retour: 'unsere Werkstatt', pied: [['Versand', 'AGB'], ['Impressum', 'Datenschutz']],
    titres: ['1. Ein Link, unten auf jeder Seite', '2. Ein kurzes Formular', '3. Eine Eingangsbestätigung, sofort'],
    lien: 'Vertrag widerrufen', confirmer: 'Widerruf bestätigen', champs: ['Vor- und Nachname', 'Bestellnummer', 'E-Mail für die Eingangsbestätigung'],
    exemple: { nom: 'Erika Mustermann', commande: '1042', courriel: 'erika@example.com', jour: '4.\u00a0Januar\u00a02027', heure: '18:20' },
    copies: ['Linktext kopieren', 'Buttontext kopieren'], main: 'mit Datum und Uhrzeit',
  })}
<h3>Der Satz für Ihre Widerrufsbelehrung</h3>
<div class="apercu"><p>${enPage(PHRASES.de)}</p></div>
${copier(PHRASES.de, 'Satz kopieren')}
<p>Er stammt aus der amtlichen Muster-Widerrufsbelehrung der <a href="${RICHTLINIE}">EU-Richtlinie</a>. Ersetzen Sie die eckige Klammer samt Inhalt durch die Adresse Ihrer Widerrufsseite.</p>
<h3>Das Formular</h3>
<pre class="a-copier"><code>${enPage(FORMULAR)}</code></pre>
${copier(FORMULAR, 'Formular kopieren')}
<p>Dieser Code zeigt nur das Formular an. Sie brauchen außerdem etwas, das Ihnen die Angaben schickt und dem Kunden antwortet. In einem Baukastensystem bauen Sie es mit dem Formularwerkzeug nach: drei Pflichtfelder, ein freiwilliges Feld, und auf dem Button die Wörter aus dem Gesetz.</p>
<h3>Die Eingangsbestätigung per E-Mail</h3>
${message(BESTAETIGUNG, 'E-Mail kopieren')}
<h2>Was § 356a BGB verlangt, Schritt für Schritt</h2>
<ol>
<li><strong>Vor dem Kauf informieren.</strong> Sie sagen in der Widerrufsbelehrung, dass es die Widerrufsfunktion gibt und wo sie steht (<a href="${EGBGB}">Art. 246a § 1 Abs. 2 EGBGB</a>).</li>
<li><strong>Ein gut sichtbarer Zugang.</strong> Er ist gut lesbar, hervorgehoben und leicht zugänglich, und er bleibt während der ganzen Widerrufsfrist verfügbar.</li>
<li><strong>Drei Angaben.</strong> Der Kunde nennt oder bestätigt seinen Namen, den Vertrag und die E-Mail-Adresse (oder einen anderen elektronischen Weg) für die Eingangsbestätigung.</li>
<li><strong>Eine Bestätigung.</strong> Auf einem zweiten Button steht „Widerruf bestätigen“ oder etwas ebenso Eindeutiges.</li>
<li><strong>Eine Eingangsbestätigung.</strong> Sie schicken sie unverzüglich, zum Beispiel per E-Mail, mit dem Inhalt der Erklärung, dem Datum und der Uhrzeit.</li>
</ol>
<p>Die Schritte 2 bis 5 stehen in <a href="${bgb('356a')}">§ 356a BGB</a>, der die EU-Richtlinie umsetzt. Die Frist ist gewahrt, wenn der Kunde seinen Widerruf vor ihrem Ablauf abschickt.</p>
<h2 id="oesterreich">Österreich: Rücktrittsfunktion seit dem 1. Oktober 2026</h2>
<p>In Österreich regelt <a href="${FAGG}">§ 13a FAGG</a> das Gleiche unter dem Namen „Rücktrittsfunktion“, für Verträge, die nach dem 30. September 2026 geschlossen werden. Auf dem Link steht trotzdem „Vertrag widerrufen“ und auf dem letzten Button „Widerruf bestätigen“: Derselbe Button passt also für beide Länder.</p>
<p>Sie verkaufen auch in andere EU-Länder? In Frankreich und Italien gilt die Pflicht seit dem ${ab('France')}, in Spanien ab dem ${ab('Spain')}. Die Daten für ${PAYS.liste.length} Länder und die amtlichen Wörter in 24 Sprachen stehen auf <a href="${EUROPA}" hreflang="en">unserer englischen Seite</a>.</p>
<h2 id="wer">Wer braucht den Widerrufsbutton?</h2>
${fiches(['Ihr Fall', 'Widerrufsbutton'], [
    ['Online-Shop, in dem Verbraucher bestellen können', '<strong>Ja</strong>, auch als Kleinunternehmer'],
    ['Kurs, Abo oder Dienstleistung, online gebucht', '<strong>Ja</strong>, sofern ein Widerrufsrecht besteht'],
    ['Verkauf über einen Marktplatz', '<strong>Ja</strong>: Ob über die eigene Website oder eine Plattform verkauft wird, spielt laut <a href="' + EVZ + '">Europäischem Verbraucherzentrum</a> keine Rolle. Fragen Sie die Plattform, wie sie den Button bereitstellt'],
    ['Shop im Ausland, der sich an Kunden in Deutschland richtet', '<strong>Ja</strong>'],
    ['Bestellung nur per Telefon oder E-Mail', 'Nein. Das Widerrufsrecht von 14 Tagen bleibt aber bestehen'],
    ['Verkauf nur an Unternehmen (B2B)', 'Nein, wenn klar ist, dass Verbraucher nicht bestellen können'],
    ['Website ohne Online-Verkauf', 'Nein'],
  ])}
<h3>Verträge ohne Widerrufsrecht</h3>
<p>Wenn Sie nur so etwas verkaufen, brauchen Sie keinen Button:</p>
<ul>
<li>Waren, die nach Kundenwunsch angefertigt oder eindeutig personalisiert werden;</li>
<li>schnell verderbliche Waren, etwa Schnittblumen oder frische Lebensmittel;</li>
<li>Übernachtungen, Mietwagen, Freizeitangebote oder die Lieferung von Speisen und Getränken (etwa Catering), jeweils zu einem festen Termin oder Zeitraum;</li>
<li>dringende Reparaturen, für die der Kunde Sie ausdrücklich zu sich bestellt hat.</li>
</ul>
<p>Bei anderen Verträgen besteht das Recht zunächst, der Kunde kann es aber später verlieren. <strong>Hier bleibt der Button nötig:</strong></p>
<ul>
<li>versiegelte Waren, die aus Gründen des Gesundheitsschutzes oder der Hygiene nicht zurückgegeben werden können, bis der Kunde die Versiegelung öffnet;</li>
<li>digitale Inhalte, sobald der Download oder das Streaming begonnen hat, wenn der Kunde ausdrücklich zugestimmt und bestätigt hat, dass er damit sein Widerrufsrecht verliert, und Sie ihm das bestätigt haben;</li>
<li>Dienstleistungen, sobald sie vollständig erbracht sind, wenn der Kunde vorher ausdrücklich zugestimmt und bestätigt hat, dass er damit sein Widerrufsrecht verliert.</li>
</ul>
<p>Die vollständige Liste steht in <a href="${bgb('312g')}">§ 312g Abs. 2 BGB</a> und <a href="${bgb('356')}">§ 356 BGB</a>.</p>
<h2 id="kuendigung">Widerrufsbutton oder Kündigungsbutton?</h2>
<p>Das sind zwei verschiedene Pflichten. Wer online Abos oder Mitgliedschaften verkauft, braucht in der Regel beide Buttons.</p>
<table class="fiches">
<thead><tr><th scope="col">Frage</th><th scope="col">Widerrufsbutton</th><th scope="col">Kündigungsbutton</th></tr></thead>
<tbody>
<tr><th scope="row">Wozu?</th><td data-nom="Widerrufsbutton">Einen Vertrag in den ersten 14 Tagen rückgängig machen</td><td data-nom="Kündigungsbutton">Einen laufenden Vertrag beenden</td></tr>
<tr><th scope="row">Wer?</th><td data-nom="Widerrufsbutton">Shops, bei denen ein Widerrufsrecht besteht</td><td data-nom="Kündigungsbutton">Websites, auf denen man kostenpflichtige Dauerverträge abschließen kann</td></tr>
<tr><th scope="row">Erster Button</th><td data-nom="Widerrufsbutton">„Vertrag widerrufen“</td><td data-nom="Kündigungsbutton">„Verträge hier kündigen“</td></tr>
<tr><th scope="row">Letzter Button</th><td data-nom="Widerrufsbutton">„Widerruf bestätigen“</td><td data-nom="Kündigungsbutton">„jetzt kündigen“</td></tr>
<tr><th scope="row">Gesetz</th><td data-nom="Widerrufsbutton"><a href="${bgb('356a')}">§ 356a BGB</a></td><td data-nom="Kündigungsbutton"><a href="${bgb('312k')}">§ 312k BGB</a></td></tr>
</tbody></table>
<h2>Shopware, WooCommerce, Shopify, STRATO und andere</h2>
${fiches(['Ihr Shopsystem', 'So geht es'], SYSTEME)}
<p class="discret">Offizielle Hilfeseiten, gelesen am ${enClair(JOUR, 'de')}. Ihr System fehlt? Dann hilft eine Seite mit dem Formular von oben, verlinkt am Ende jeder Seite. Prüfen Sie vor dem Kauf eines Plugins, ob es die Schritte auf dieser Seite einhält.</p>
<h2 id="studie">Wir haben ${d.boutiques} deutsche Shops geprüft</h2>
<p>Am ${enClair(JOUR, 'de')}, gut sechs Monate nach dem Start, zeigten ${d.clair} von ${d.boutiques} Shops (${d.part} %) einen eindeutigen Link auf ihrer Startseite. Bei den ${sansLien} anderen war er unklar beschriftet (${d.vague}), nur auf einer anderen Seite zu finden (${d.ailleurs}) oder gar nicht zu sehen (${d.rien}). Unter den fünf untersuchten Ländern liegt Deutschland damit vorn.</p>
${barres(LAENDER, (m) => `${m.clair} von ${m.boutiques} Shops zeigen einen eindeutigen Link auf der Startseite`, '\u00a0%')}
<details class="methode"><summary>So haben wir gezählt, und das sind die Grenzen</summary>
<p>Für jedes Land haben wir ${nombre(3000, 'de')} Adressen aus den nationalen Domains (.de, .fr, .it, .nl, .es) der <a href="https://tranco-list.eu/" hreflang="en">Tranco-Liste</a> der meistbesuchten Websites ausgelost. Berücksichtigt haben wir Websites mit Warenkorb, deren Startseite unser Tool lesen konnte. Ein Link gilt als eindeutig, wenn seine Wörter sagen, was er tut, etwa „Vertrag widerrufen“. „Widerrufsrecht“ allein reicht nicht.</p>
${tableauDesPays(LAENDER, ['Land', 'Shops', 'Eindeutiger Link', 'Unklarer Link', 'Nur in AGB oder Hilfe', 'Kein Link gefunden'], ['Land', 'Shops', 'Eindeutig', 'Unklar', 'Anderswo', 'Keiner'])}
<p>Shops ohne eindeutigen Link im Code haben wir in einem echten Browser noch einmal geöffnet, von den USA aus: Einen Button, den nur Besucher aus Europa sehen, können wir übersehen haben. Nicht gezählt sind ${ecartees('professionnels')} Shops, die nur an Unternehmen verkaufen, und ${ecartees('illisibles')}, die sich im Browser nicht öffnen ließen.</p>
<p>Die Zahlen sagen nicht, wie viele Shops gegen das Gesetz verstoßen. Manche verkaufen nur Waren ohne Widerrufsrecht, andere haben den Button im Kundenbereich. Wir nennen keinen Shop.</p></details>
<h2>Was droht, wenn der Widerrufsbutton fehlt?</h2>
<ul>
<li><strong>Abmahnungen.</strong> In Deutschland können Mitbewerber, Wirtschafts- und Verbraucherverbände und Kammern gegen unlautere geschäftliche Handlungen vorgehen und abmahnen (<a href="${uwg('8')}">§ 8</a> und <a href="${uwg('13')}">§ 13 UWG</a>). Auch das <a href="${EVZ}">Europäische Verbraucherzentrum</a> warnt vor Abmahnungen.</li>
<li><strong>Eine viel längere Widerrufsfrist.</strong> Ohne korrekte Belehrung beginnt sie nicht zu laufen. Das Widerrufsrecht erlischt dann spätestens zwölf Monate und 14 Tage nach Erhalt der Ware (bei Dienstleistungen: nach Vertragsschluss, <a href="${bgb('356')}">§ 356 BGB</a>). Die Belehrung muss jetzt auch die Widerrufsfunktion nennen.</li>
<li><strong>Bußgelder.</strong> In Deutschland nur in besonderen Fällen: bis zu ${nombre(50000, 'de')} Euro, bei mehr als 1,25 Millionen Euro Jahresumsatz bis zu 4 % des Jahresumsatzes. Das gilt nur, wenn Behörden mehrerer EU-Länder gemeinsam gegen einen Verstoß vorgehen (<a href="${BUSSGELD}">Art. 246e EGBGB</a>). In Österreich droht schon für die fehlende Rücktrittsfunktion eine Geldstrafe bis zu ${nombre(1450, 'de')} Euro (<a href="${FAGG_GANZ}">§ 19 Abs. 1 Z 6a FAGG</a>).</li>
</ul>
<h2>Nach dem Widerruf</h2>
<p>Sie erstatten den Kaufpreis und die Kosten der günstigsten Standardlieferung innerhalb von 14 Tagen nach Eingang des Widerrufs, auf demselben Zahlungsweg. Bei Waren dürfen Sie warten, bis sie zurück sind oder der Kunde nachweist, dass er sie abgeschickt hat, es sei denn, Sie haben angeboten, sie abzuholen. Die Rücksendung zahlt der Kunde nur, wenn Sie ihn vorher darüber informiert haben (<a href="${bgb('357')}">§ 357 BGB</a>).</p>`,
  });
};

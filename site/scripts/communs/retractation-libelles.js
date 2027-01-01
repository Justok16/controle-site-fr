// Les mots du lien et du bouton de confirmation dans les 24 langues officielles de l'Union :
// directive (UE) 2023/2673, article 1er, qui insère l'article 11 bis (paragraphes 1 et 3) dans la directive 2011/83/UE.
// Recopiés un à un de chaque version linguistique du Journal officiel, lues le 1er janvier 2027. Ne pas traduire, ne pas « corriger » une majuscule.

/** [code de langue, nom anglais, nom dans la langue, mots du lien, mots de la confirmation] */
export const LIBELLES = [
  ['bg', 'Bulgarian', 'български', 'откажете се от договора тук', 'потвърждавам отказа'],
  ['hr', 'Croatian', 'hrvatski', 'odustati od ugovora', 'potvrditi odustajanje'],
  ['cs', 'Czech', 'čeština', 'zde odstoupit od smlouvy', 'potvrdit odstoupení od smlouvy'],
  ['da', 'Danish', 'dansk', 'Fortryd aftale', 'Bekræft fortrydelse'],
  ['nl', 'Dutch', 'Nederlands', 'hier de overeenkomst herroepen', 'herroeping bevestigen'],
  ['en', 'English', 'English', 'withdraw from contract here', 'confirm withdrawal'],
  ['et', 'Estonian', 'eesti', 'Taganen lepingust', 'Kinnitan taganemise'],
  ['fi', 'Finnish', 'suomi', 'Peruuta sopimus tästä', 'Vahvista peruuttaminen'],
  ['fr', 'French', 'français', 'renoncer au contrat ici', 'confirmer la rétractation'],
  ['de', 'German', 'Deutsch', 'Vertrag widerrufen', 'Widerruf bestätigen'],
  ['el', 'Greek', 'ελληνικά', 'Πατήστε εδώ για υπαναχώρηση', 'επιβεβαίωση υπαναχώρησης'],
  ['hu', 'Hungarian', 'magyar', 'elállás a szerződéstől', 'elállás megerősítése'],
  ['ga', 'Irish', 'Gaeilge', 'tarraing siar ón gconradh anseo', 'dearbhaigh an tarraingt siar'],
  ['it', 'Italian', 'italiano', 'recedere dal contratto qui', 'conferma recesso'],
  ['lv', 'Latvian', 'latviešu', 'Atteikties no līguma', 'Apstiprināt atteikumu'],
  ['lt', 'Lithuanian', 'lietuvių', 'atsisakyti sutarties čia', 'patvirtinti sutarties atsisakymą'],
  ['mt', 'Maltese', 'Malti', 'irtira mill-kuntratt hawnhekk', 'ikkonferma r-reċess'],
  ['pl', 'Polish', 'polski', 'odstąp od umowy tutaj', 'potwierdź odstąpienie od umowy'],
  ['pt', 'Portuguese', 'português', 'retrate-se do contrato aqui', 'confirmar retratação'],
  ['ro', 'Romanian', 'română', 'retrageți-vă din contract aici', 'confirmați retragerea'],
  ['sk', 'Slovak', 'slovenčina', 'odstúpiť od zmluvy tu', 'potvrdiť odstúpenie od zmluvy'],
  ['sl', 'Slovenian', 'slovenščina', 'kliknite tukaj za odstop od pogodbe', 'potrdi odstop od pogodbe'],
  ['es', 'Spanish', 'español', 'desistir del contrato aquí', 'confirmar desistimiento'],
  ['sv', 'Swedish', 'svenska', 'ångra avtalet här', 'bekräfta frånträde'],
];

/**
 * Trois lois nationales donnent d'autres mots que la directive : S.I. 309/2026 (Irlande), NN 59/2026, art. 81.a (Croatie), 159/2026 Sb., § 1830a (Tchéquie). Lues le 1er janvier 2027.
 * Le croate et le tchèque ne sont la langue que d'un pays : ses mots remplacent ceux de la directive sur la page. L'anglais sert ailleurs : l'Irlande a sa propre ligne.
 */
export const NATIONAUX = [
  ['en-IE', 'English, in Ireland', '', 'cancel contract here', 'confirm cancellation'],
  ['hr', 'Croatian', 'hrvatski', 'raskid ugovora', 'potvrditi raskid ugovora'],
  ['cs', 'Czech', 'čeština', 'Odstoupit od smlouvy', 'Potvrdit odstoupení od smlouvy'],
];

/** La phrase officielle que les conditions de vente doivent contenir (retractation-phrases.json) : les mots qui précèdent l'adresse, dans chaque langue. Un test vérifie qu'ils y sont bien. */
export const CLAUSES = [
  'правото си на отказ онлайн', 'pravo odustajanja možete ostvariti i putem interneta', 'právo odstoupit od smlouvy online', 'fortrydelsesret online',
  'herroepingsrecht ook online', 'right of withdrawal online', 'right of cancellation online', 'taganemisõigust ka internetis', 'peruuttamisoikeuttanne myös verkossa',
  'droit de rétractation en ligne', 'Widerrufsrecht auch online', 'δικαίωμα υπαναχώρησης ηλεκτρονικά', 'elállási jogát ön online', 'tarraingt siar a fheidhmiú ar líne',
  'diritto di recesso online', 'Atteikuma tiesības varat izmantot arī tiešsaistē', 'teise atsisakyti sutarties internetu', 'ta\' reċess online', 'prawo do odstąpienia od umowy przez internet',
  'direito de retratação em linha', 'dreptul de retragere și online', 'odstúpenie od zmluvy si môžete uplatniť aj online', 'odstopa od pogodbe lahko uveljavljate tudi na spletu',
  'derecho de desistimiento en línea', 'ångerrätt online',
];

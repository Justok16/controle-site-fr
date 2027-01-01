// Une petite feuille corrigée au crayon rouge pour chaque sujet : dans la liste des guides, puis en haut de la page du guide.
// Même papier, même marge et mêmes traits que la planche du rapport. Décor : cachée aux lecteurs d'écran.
const T = (x, y, w, h = 1.6, c = 'v-t') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx=".8"/>`;
const lignes = (x, y, ...larges) => larges.map((w, i) => T(x, y + i * 4.2, w)).join('');
const titre = (x, y, w) => T(x, y, w, 5.2, 'v-h');
const mot = (x, y, taille, texte, classe = 'v-titre') => `<text class="${classe}" x="${x}" y="${y}" font-size="${taille}">${texte}</text>`;
const trait = (d, w = 1.7) => `<path class="v-crayon" stroke-width="${w}" pathLength="1" d="${d}"/>`;
const coche = (x, y, e = 1) => trait(`M${x} ${y}l${2.6 * e} ${3.4 * e} ${5.4 * e} ${-7.6 * e}`, 1.9);
const main = (x, y, taille, texte) => mot(x, y, taille, texte, 'v-main');

export const DESSINS = {
  // Un formulaire qui se remplit, coché ligne à ligne.
  generateur: titre(18, 14, 40) + [30, 48, 66].map((y, i) => `${T(18, y, [16, 22, 13][i])}<rect class="v-champ" x="18" y="${y + 4}" width="48" height="8" rx="1.2"/>${T(21, y + 7.3, [30, 24, 34][i], 1.6, 'v-e')}`).join('') + [38, 56, 74].map((y) => coche(68, y)).join('') + '<rect class="v-plein" x="18" y="88" width="26" height="9" rx="1.4"/>',
  // Le pied de page d'une boutique, et le lien que le crayon ajoute.
  retractation: titre(18, 13, 30) + [26, 47, 68].map((x) => `<rect class="v-champ" x="${x - 8}" y="23" width="17" height="13" rx="1.2"/>`).join('') + T(18, 42.5, 59, .9, 'v-e') + main(18.5, 56, 10.4, 'renoncer ici') + trait('M19 60.5c17 1.8 38 1.3 53-1.1') + lignes(18, 69, 59, 46, 52),
  // La même, en anglais, en espagnol et en allemand.
  'retractation-en': titre(18, 13, 30) + [26, 47, 68].map((x) => `<rect class="v-champ" x="${x - 8}" y="23" width="17" height="13" rx="1.2"/>`).join('') + T(18, 42.5, 59, .9, 'v-e') + main(18.5, 56, 10.4, 'withdraw') + trait('M19 60.5c17 1.8 38 1.3 53-1.1') + lignes(18, 69, 59, 46, 52),
  'retractation-es': titre(18, 13, 30) + [26, 47, 68].map((x) => `<rect class="v-champ" x="${x - 8}" y="23" width="17" height="13" rx="1.2"/>`).join('') + T(18, 42.5, 59, .9, 'v-e') + main(18.5, 56, 10.4, 'desistir') + trait('M19 60.5c17 1.8 38 1.3 53-1.1') + lignes(18, 69, 59, 46, 52),
  'retractation-de': titre(18, 13, 30) + [26, 47, 68].map((x) => `<rect class="v-champ" x="${x - 8}" y="23" width="17" height="13" rx="1.2"/>`).join('') + T(18, 42.5, 59, .9, 'v-e') + main(18.5, 56, 10.4, 'widerrufen') + trait('M19 60.5c17 1.8 38 1.3 53-1.1') + lignes(18, 69, 59, 46, 52),
  // Une recherche, et la place qui reste vide dans les résultats.
  google: '<rect class="v-champ" x="18" y="13" width="58" height="12" rx="6"/>' + mot(24, 22, 8.6, 'durand.fr') + '<circle class="v-champ" cx="67.5" cy="18.3" r="2.3"/><path class="v-champ" d="M69.2 20.1l2.3 2.4"/>' + [33, 78].map((y) => T(18, y, 40, 2.4, 'v-l') + lignes(18, y + 5.6, 56, 46)).join('') + main(25, 63.5, 11, 'et moi ?') + trait('M25 50.5C38 47.3 60 47.3 70 50.5 78.5 53.5 78.5 65.5 70 68.8 57 72 35 72 23 68.8 14.5 65.5 15 54 27 50.2 31 49 35 48.6 40 48.6'),
  // Un cadenas au crayon sur la page qui dit tout.
  confidentialite: titre(18, 14, 44) + lignes(18, 26, 56, 48) + '<rect class="v-image" x="31" y="57" width="32" height="27" rx="4"/>' + trait('M37.5 56.500V48.500C37.500 35.500 56.500 35.500 56.500 48.500V56.500', 3.6) + trait('M33 56.500C40 55.600 54 55.600 61 56.500 63.300 57 63.600 59 63.700 62 63.900 69 63.800 75 63.400 80 63.100 83 61.500 84.300 59 84.400 50 84.900 43 84.800 35 84.400 31.800 84.200 30.700 82.500 30.500 80 30.200 73 30.200 67 30.500 61 30.700 58 31.500 56.700 34.500 56.400', 2) + '<circle class="v-rouge" cx="47" cy="68" r="3.1"/>' + trait('M47 69.500V76', 2.4) + lignes(18, 92, 50, 34),
  // Le formulaire, et la phrase ajoutée dessous.
  formulaire: [14, 32].map((y, i) => `${T(18, y, [16, 22][i])}<rect class="v-champ" x="18" y="${y + 4}" width="58" height="${[8, 16][i]}" rx="1.2"/>`).join('') + '<rect class="v-plein" x="18" y="58" width="26" height="9" rx="1.4"/>' + lignes(18, 78, 52, 46) + T(18, 86.6, 34, 1.8, 'v-l') + trait('M14.500 74C30 71.500 60 71.500 74 74.500 77 80 76 88 72 91.500 54 94 30 94 16 91.500 12 87 12 79 15.500 73'),
  // La ligne qui manque dans la page.
  obligatoires: titre(18, 14, 46) + lignes(18, 28, 56, 48) + lignes(18, 40, 52, 58) + main(24, 65, 9.5, 'manque') + trait('M17 62C15 52.5 34 51 50 51.5 68 52 75 56 73 62 71 69.5 50 71 36 70.5 24 70 18 68 17.300 60.5') + lignes(18, 80, 44, 54, 30),
  // La page relue ligne à ligne : tout y est, sauf une mention.
  mentions: titre(18, 14, 46) + [30, 46, 62, 78].map((y, i) => T(18, y, [24, 18, 28, 21][i], 2.4, 'v-h') + T(18, y + 5.4, [40, 36, 30, 42][i])).join('') + coche(66, 33) + coche(66, 49) + trait('M65.500 63.500l8 8') + trait('M73.500 63.500l-8 8') + coche(66, 81) + lignes(18, 96, 34),
  // Trois statuts, trois pages.
  exemples: `${[['EI', 14], ['Asso', 37], ['SASU', 60]].map(([nom, y]) => `${mot(18, y + 10, 9.5, nom)}${lignes(46, y + 2, 30, 22, 27)}<path class="v-regle" d="M18 ${y + 17}h58"/>`).join('')}${lignes(18, 86, 38, 30)}${coche(66, 89, 1.2)}`,
  // Une adresse, comme sur une enveloppe.
  hebergeur: titre(18, 14, 34) + '<rect class="v-champ" x="18" y="28" width="58" height="38" rx="1.5"/>' + '<rect class="v-plein" x="61" y="32" width="11" height="13" rx="1"/>' + lignes(23, 47, 26, 34, 22) + lignes(18, 76, 50, 56, 38) + trait('M58 47C56 38 58 30 66 30 75 30 76 38 74 46 72 50 62 50 58 46'),
  // Le bandeau qu'on peut barrer.
  cookies: titre(18, 14, 44) + '<rect class="v-image" x="18" y="25" width="58" height="26" rx="1.2"/>' + lignes(18, 57, 50, 38) + '<rect class="v-nuit" x="14" y="72" width="66" height="26" rx="1.5"/>' + T(19, 78, 40, 1.8, 'v-clair') + '<rect class="v-plein" x="19" y="85" width="22" height="8" rx="1.2"/><rect class="v-vide" x="45" y="85" width="22" height="8" rx="1.2"/>' + trait('M13 97C30 90 60 80 82 71', 2.2),
  // Les cases de la liste.
  liste: titre(18, 14, 36) + [28, 42, 56, 70, 84].map((y, i) => `<rect class="v-champ" x="18" y="${y}" width="8" height="8" rx="1.2"/>${T(31, y + 1.2, [40, 34, 44, 30, 38][i])}${T(31, y + 5.2, [28, 38, 22, 36, 18][i])}${i < 4 ? coche(19.5, y + 3.5) : ''}`).join(''),
  // Le tiret : ce que l'image dit à qui ne la voit pas.
  image: '<rect class="v-image" x="18" y="14" width="58" height="42" rx="1.2"/><path class="v-bois" d="M24 52V44h9v-8h9v-8h9v-8h12v32z"/>' + trait('M17 16C16 10 70 9 77 14 80 26 80 48 76 57 60 61 24 61 17 56 14 44 15 26 18 13') + main(18, 74, 9.5, 'Escalier') + main(18, 86, 9.5, 'en chêne') + lignes(18, 93, 48),
  // L'espace qui retient le signe.
  espace: titre(18, 14, 28) + mot(18.5, 45, 25, '15') + mot(58, 45, 25, '€') + trait('M41.5 39.5v7.5h12.5v-7.5', 2) + lignes(18, 62, 56, 50, 58, 34) + lignes(18, 84, 52, 28),
  // La touche Tab, et le cadre qui montre où l'on est.
  acces: titre(18, 14, 42) + lignes(18, 26, 54) + '<rect class="v-plein" x="24" y="38" width="34" height="13" rx="2"/>' + T(31, 43.7, 20, 1.8, 'v-clair') + trait('M20 34.5C33 33 50 33 62 34.5 63.5 40 63.5 49 62 54.8 48 56.3 33 56.3 20 54.8 18.500 49 18.500 40 20 34') + '<rect class="v-champ" x="18" y="62" width="22" height="15" rx="2.500"/>' + mot(21.7, 72.6, 8.5, 'Tab') + main(47, 73, 10, 'vu !') + lignes(18, 85, 56, 48, 34),
  // La note ne dit pas tout.
  outils: titre(18, 14, 40) + '<path class="v-arc" d="M25 58a22 22 0 1 1 44 0"/><path class="v-arc plein" pathLength="100" stroke-dasharray="84 100" d="M25 58a22 22 0 1 1 44 0"/>' + `<text class="v-titre" x="47" y="59" font-size="17" text-anchor="middle">100</text>` + main(20, 80, 9.5, 'et le reste ?') + lignes(18, 89, 54, 40),
  // Une balise jamais fermée.
  code: `<g class="v-code">${mot(18, 24, 8, '&lt;ul&gt;', 'v-code')}${mot(24, 37, 8, '&lt;li&gt;', 'v-code')}${mot(24, 50, 8, '&lt;p&gt;', 'v-code')}${mot(18, 76, 8, '&lt;/ul&gt;', 'v-code')}</g>${T(45, 32, 26)}${T(41, 45, 32)}${trait('M23 54q2-2.4 4 0t4 0 4 0 4 0')}${trait('M24 60h20', 1.3)}${main(47, 65, 8.5, '&lt;/li&gt;')}${lignes(18, 86, 50, 34)}`,
  // Le lien qui mène à rien.
  liens: titre(18, 14, 38) + lignes(18, 27, 54, 44) + mot(18, 63, 27, '404') + trait('M15 46C30 50 58 55 78 65', 2.2) + trait('M77 45C60 50 34 57 16 67', 2.2) + lignes(18, 77, 56, 48) + T(18, 86, 26, 1.8, 'v-l') + lignes(18, 91.5, 40),
  // Quatorze chiffres, un seul faux.
  siret: titre(18, 14, 30) + [['732', '829', '320'], ['000', '47']].map((r, j) => r.map((n, i) => mot(18 + i * (j ? 22 : 20), 42 + j * 17, 9.5, n, 'v-code')).join('')).join('') + trait('M38.800 53C43 49.300 54 49.300 56 54 57.600 60 53 63.200 47 63 40.500 62.800 36.700 59.800 38 55.200 38.800 52.800 41.500 51 45 50.400', 1.5) + main(60.5, 60, 9, 'faux') + lignes(18, 73, 56, 46, 52),
  // Le signe collé au mot.
  typographie: titre(18, 14, 26) + mot(18, 38, 13, 'Bonjour!') + trait('M51.5 47.5l4.5-6.5 4.5 6.5', 2) + mot(18, 66, 13, '« Oui »') + coche(66, 62, 1.2) + lignes(18, 78, 56, 50, 58, 30),
  // La question et la réponse.
  assistant: '<rect class="v-plein" x="34" y="14" width="42" height="17" rx="4"/>' + T(39, 20, 30, 1.8, 'v-clair') + T(39, 24.5, 20, 1.8, 'v-clair') + '<rect class="v-champ" x="16" y="38" width="54" height="46" rx="4"/>' + [45, 57, 69].map((y, i) => `${T(30, y, [32, 28, 34][i])}${T(30, y + 4.2, [22, 30, 18][i])}`).join('') + [48, 60, 72].map((y) => coche(19.5, y, .85)).join('') + lignes(18, 92, 34),
  // Le menu sombre de l'administration, et la page relue à côté.
  wordpress: '<rect class="v-nuit" x="15" y="14" width="19" height="74" rx="1.5"/>' + [21, 29, 37, 53, 61].map((y) => T(19, y, 11, 1.8, 'v-clair')).join('') + '<rect class="v-plein" x="15" y="42.500" width="19" height="7.500"/>' + T(19, 45.4, 11, 1.8, 'v-clair') + titre(39, 15, 30) + lignes(39, 26, 37, 33, 36) + trait('M39 41.500q2-2.4 4 0t4 0 4 0 4 0 4 0') + lignes(39, 47, 35, 37, 24) + trait('M39 62.500q2-2.4 4 0t4 0 4 0') + lignes(39, 69, 37, 31) + coche(62, 86, 1.5),
  // La commande tapée, et la faute qui arrête tout.
  commande: '<rect class="v-nuit" x="17" y="14" width="60" height="52" rx="2.5"/>' + `<text class="v-code v-inverse" x="22" y="26.500" font-size="7">$ npx</text>` + T(22, 33, 30, 1.8, 'v-clair') + T(22, 39, 42, 1.8, 'v-clair') + T(22, 45, 24, 1.8, 'v-rouge') + T(22, 51, 36, 1.8, 'v-clair') + trait('M20 43.500C28 41.800 44 41.800 50 43.600 51.500 46 51 48.400 48.500 49.400 40 50.500 26 50.400 20.500 49.200 18.800 47.500 19 45 21 43') + main(18, 82, 9.5, 'arrêté ici') + lignes(18, 91, 50, 34),
  // Toutes les marques dans la marge.
  regles: titre(18, 14, 46) + [28, 45, 62, 79].map((y) => lignes(18, y, 56, 48, 34)).join('') + [29, 49, 63, 66, 83].map((y) => trait(`M3.5 ${y}h5`, 2)).join('') + trait('M18 41q2-2.4 4 0t4 0 4 0 4 0 4 0') + trait('M18 92q2-2.4 4 0t4 0 4 0'),
  // Les barres de l'étude.
  etude: titre(18, 14, 34) + [76, 40, 39, 31, 20].map((p, i) => `${T(18, 27 + i * 14, [40, 34, 44, 30, 36][i])}<rect class="v-piste" x="18" y="${31.5 + i * 14}" width="58" height="4.5" rx=".8"/><rect class="${i ? 'v-plein' : 'v-rouge'}" x="18" y="${31.5 + i * 14}" width="${(58 * p) / 100}" height="4.5" rx=".8"/>`).join(''),
};

/** nom : clé de DESSINS. suivi : la feuille garde son identité d'une page à l'autre (transition du navigateur). */
export const vignette = (nom, classe = '') => `<span class="vignette${classe ? ` ${classe}` : ''} vt-${nom}" aria-hidden="true" data-controle="ignorer"><svg viewBox="0 0 84 112" width="84" height="112" focusable="false"><path class="s-marge" d="M10.5 0V112"/>${DESSINS[nom]}</svg></span>`;

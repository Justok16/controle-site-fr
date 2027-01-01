// Pour corriger une faute, la page du site qui aide vraiment : un générateur, une phrase à copier, un guide.
// Le rapport et la liste des contrôles s'en servent. Sans accès à la page : testé avec Node.
const MENTIONS = ['generateur-mentions-legales.html', 'Générer une page à jour'];
const COOKIES = ['bandeau-cookies-obligatoire.html', 'Bandeau cookies\u00a0: ce qui est obligatoire'];
const ALT = ['texte-alternatif-image.html', 'Texte alternatif\u00a0: des exemples'];
const GOOGLE = ['mon-site-n-apparait-pas-sur-google.html', 'Site absent de Google\u00a0: quoi faire'];
const RETRACTATION = ['bouton-retractation-obligatoire.html', 'Bouton de rétractation\u00a0: les textes à copier'];
const REMEDES = {
  'referencement/robots-bloque-tout': [GOOGLE],
  'en-ligne/accueil-noindex': [GOOGLE],
  'formulaires/donnees-personnelles': [['mention-rgpd-formulaire-contact.html', 'La phrase à copier'], ['generateur-politique-confidentialite.html', 'Générer la politique de confidentialité']],
  'legal/mentions-legales': [MENTIONS],
  'legal/numero-absent': [MENTIONS],
  'legal/directeur-publication-absent': [MENTIONS],
  'legal/article-perime': [MENTIONS],
  'legal/hebergeur-absent': [['adresse-hebergeur-mentions-legales.html', 'L’adresse de votre hébergeur'], MENTIONS],
  'legal/telephone-absent': [['adresse-hebergeur-mentions-legales.html', 'Le téléphone de votre hébergeur']],
  'legal/numero-invalide': [['verifier-siret.html', 'Vérifier ce numéro']],
  'vie-privee/traceur-sans-consentement': [COOKIES],
  'en-ligne/retractation-absente': [RETRACTATION],
  'images/alt-absent': [ALT],
  'images/alt-inutile': [ALT],
  'images/alt-vide-dans-lien': [ALT],
  'typo/espace-insecable': [['corriger-typographie.html', 'Corriger un texte'], ['espace-insecable.html', 'Copier l’espace insécable']],
};
/** Les pages qui aident à corriger cette règle : [[page, nom]…]. */
export const remedes = (regle) => REMEDES[regle] || (regle.startsWith('typo/') ? [['corriger-typographie.html', 'Corriger un texte']] : []);
export const REGLES_AIDEES = Object.keys(REMEDES);

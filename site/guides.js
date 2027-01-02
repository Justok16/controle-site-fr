// Les guides et les outils, décrits une seule fois : la page des guides, l'accueil, le pied de page
// et « À lire ensuite » s'en servent tous. Un guide ajouté ici apparaît partout.
import { vignette } from './vignettes.js';

export const RAYONS = [
  { nom: 'Être en règle', liens: [
    { page: 'generateur-mentions-legales.html', dessin: 'generateur', nom: 'Générer ses mentions légales', texte: 'Un formulaire, une page à jour de l’article 1-1, à copier dans votre site.', suite: ['mentions-legales-obligatoires.html', 'generateur-politique-confidentialite.html', 'exemples-mentions-legales.html'] },
    { page: 'verifier-mentions-legales.html', dessin: 'mentions', nom: 'Vérifier ses mentions légales', texte: 'Donnez l’adresse du site : ce qui y est, ce qui manque, et le SIRET contrôlé.', suite: ['generateur-mentions-legales.html', 'exemples-mentions-legales.html', 'adresse-hebergeur-mentions-legales.html'] },
    { page: 'generateur-politique-confidentialite.html', dessin: 'confidentialite', nom: 'Générer sa politique de confidentialité', texte: 'Cochez ce que fait votre site : la page RGPD s’écrit seule, d’après les exemples de la CNIL.', suite: ['mention-rgpd-formulaire-contact.html', 'generateur-mentions-legales.html', 'bandeau-cookies-obligatoire.html'] },
    { page: 'mention-rgpd-formulaire-contact.html', dessin: 'formulaire', nom: 'La phrase RGPD d’un formulaire', texte: 'Contact, devis, lettre d’information : la phrase à copier, et quand il faut une case à cocher.', suite: ['generateur-politique-confidentialite.html', 'bandeau-cookies-obligatoire.html', 'mentions-legales-obligatoires.html'] },
    { page: 'bouton-retractation-obligatoire.html', dessin: 'retractation', nom: 'Bouton de rétractation', texte: 'Obligatoire pour vendre en ligne depuis juin 2026 : votre boutique vérifiée, et les textes à copier.', suite: ['mention-rgpd-formulaire-contact.html', 'verifier-mentions-legales.html', 'bandeau-cookies-obligatoire.html'] },
    { page: 'mentions-legales-obligatoires.html', dessin: 'obligatoires', nom: 'Mentions légales obligatoires', texte: 'Ce que la loi impose à une entreprise, une société ou un particulier, et ce que l’on risque.', suite: ['generateur-mentions-legales.html', 'exemples-mentions-legales.html', 'bandeau-cookies-obligatoire.html'] },
    { page: 'exemples-mentions-legales.html', dessin: 'exemples', nom: 'Exemples de mentions légales', texte: 'Auto-entrepreneur, société, association, particulier : la page remplie et le modèle.', suite: ['generateur-mentions-legales.html', 'adresse-hebergeur-mentions-legales.html', 'verifier-siret.html'] },
    { page: 'adresse-hebergeur-mentions-legales.html', dessin: 'hebergeur', nom: 'L’adresse de votre hébergeur', texte: 'OVH, IONOS, o2switch, Wix, Hostinger… Nom, adresse et téléphone à copier.', suite: ['generateur-mentions-legales.html', 'mentions-legales-obligatoires.html', 'exemples-mentions-legales.html'] },
    { page: 'verifier-siret.html', dessin: 'siret', nom: 'Vérifier un SIRET', texte: 'La clé de contrôle repère un chiffre faux, l’annuaire de l’État dit à qui est le numéro.', suite: ['mentions-legales-obligatoires.html', 'exemples-mentions-legales.html', 'generateur-mentions-legales.html'] },
    { page: 'bandeau-cookies-obligatoire.html', dessin: 'cookies', nom: 'Bandeau cookies : obligatoire ?', texte: 'Les cookies qui demandent l’accord du visiteur, ceux qui en sont dispensés.', suite: ['generateur-politique-confidentialite.html', 'mentions-legales-obligatoires.html', 'checklist-mise-en-ligne.html'] },
  ] },
  { nom: 'Avant de publier', liens: [
    { page: 'checklist-mise-en-ligne.html', dessin: 'liste', nom: 'La liste avant la mise en ligne', texte: '20 points à vérifier avant de publier un site, dont 15 contrôlés par l’outil.', suite: ['verifier-liens-casses.html', 'mentions-legales-obligatoires.html', 'outils-gratuits-tester-site.html'] },
    { page: 'mon-site-n-apparait-pas-sur-google.html', dessin: 'google', nom: 'Absent de Google ?', texte: 'Le réglage qui ferme un site aux moteurs, le délai normal, et comment demander une visite.', suite: ['outils-gratuits-tester-site.html', 'checklist-mise-en-ligne.html', 'verifier-liens-casses.html'] },
    { page: 'verifier-liens-casses.html', dessin: 'liens', nom: 'Trouver les liens cassés', texte: 'Tout le site, liens vers d’autres sites compris, avec la page à corriger.', suite: ['checklist-mise-en-ligne.html', 'outils-gratuits-tester-site.html', 'verifier-code-html.html'] },
    { page: 'tester-accessibilite-site.html', dessin: 'acces', nom: 'Tester l’accessibilité', texte: 'Ce qui gêne une personne aveugle ou sans souris, et ce qu’il faut vérifier à la main.', suite: ['texte-alternatif-image.html', 'outils-gratuits-tester-site.html', 'checklist-mise-en-ligne.html'] },
    { page: 'outils-gratuits-tester-site.html', dessin: 'outils', nom: 'Quel outil gratuit pour tester quoi', texte: 'Vitesse, accessibilité, sécurité, Google : dix outils, et ce que chacun ne voit pas.', suite: ['tester-accessibilite-site.html', 'verifier-liens-casses.html', 'verifier-code-html.html'] },
    { page: 'verifier-code-html.html', dessin: 'code', nom: 'Vérifier son code HTML sans le W3C', texte: 'Le validateur officiel est arrêté depuis le 20 décembre 2026. Son moteur marche chez vous.', suite: ['outils-gratuits-tester-site.html', 'texte-alternatif-image.html', 'checklist-mise-en-ligne.html'] },
  ] },
  { nom: 'Écrire juste', liens: [
    { page: 'texte-alternatif-image.html', dessin: 'image', nom: 'Le texte alternatif d’une image', texte: 'Bons et mauvais exemples, image décorative, logo, image dans un lien.', suite: ['tester-accessibilite-site.html', 'checklist-mise-en-ligne.html', 'espace-insecable.html'] },
    { page: 'espace-insecable.html', dessin: 'espace', nom: 'L’espace insécable', texte: 'La copier en un clic, la taper sous Windows, Mac, Word ou Excel.', suite: ['corriger-typographie.html', 'texte-alternatif-image.html', 'checklist-mise-en-ligne.html'] },
    { page: 'corriger-typographie.html', dessin: 'typographie', nom: 'Corriger la typographie', texte: 'Collez un texte : espaces, guillemets et points de suspension corrigés.', suite: ['espace-insecable.html', 'texte-alternatif-image.html', 'checklist-mise-en-ligne.html'] },
  ] },
  { nom: 'Aller plus loin', liens: [
    { page: 'assistants-ia.html', dessin: 'assistant', nom: 'Depuis Claude, ChatGPT ou Mistral', texte: 'Branchez l’outil à votre assistant IA : il relit votre site à votre place.', suite: ['outils-gratuits-tester-site.html', 'checklist-mise-en-ligne.html', 'mentions-legales-obligatoires.html'] },
    { page: 'extension-wordpress.html', dessin: 'wordpress', nom: 'L’extension WordPress', texte: 'Le texte relu pendant que vous l’écrivez, tout le site à la demande, et la typographie corrigée en un clic.', suite: ['checklist-mise-en-ligne.html', 'espace-insecable.html', 'mentions-legales-obligatoires.html'] },
    { page: 'controler-site-ligne-de-commande.html', dessin: 'commande', nom: 'En ligne de commande', texte: 'Pour les développeurs : tout le dossier relu, et la mise en ligne arrêtée s’il reste une alerte.', suite: ['verifier-code-html.html', 'checklist-mise-en-ligne.html', 'assistants-ia.html'] },
    { page: 'regles.html', dessin: 'regles', nom: 'Les {{nbControles}} contrôles expliqués', texte: 'Chaque erreur possible, pourquoi elle compte, et le code corrigé.', suite: [] },
    { page: 'etude-sites-artisans.html', dessin: 'etude', nom: 'L’étude sur {{analyses}} sites d’artisans', texte: 'Ce qui manque vraiment, avec la méthode et les chiffres à télécharger.', suite: [] },
  ] },
];

const TOUS = RAYONS.flatMap((r) => r.liens);
const AUTRES_LANGUES = { 'en/index.html': 'typographie', 'en/rules.html': 'regles', 'en/study.html': 'etude', 'en/french-legal-notice.html': 'obligatoires', 'en/eu-withdrawal-button-checker.html': 'retractation-en', 'es/boton-de-desistimiento.html': 'retractation-es', 'de/widerrufsbutton-pruefen.html': 'retractation-de' };
export const guide = (page) => TOUS.find((g) => g.page === page);
/** Les outils qui répondent à une seule question : le menu, le pied de page et l'accueil. */
export const OUTILS = ['extension-wordpress.html', 'mon-site-n-apparait-pas-sur-google.html', 'verifier-liens-casses.html', 'verifier-mentions-legales.html', 'generateur-mentions-legales.html', 'generateur-politique-confidentialite.html', 'bouton-retractation-obligatoire.html', 'tester-accessibilite-site.html', 'verifier-siret.html', 'corriger-typographie.html'].map(guide);
export const dessinDe = (page) => guide(page)?.dessin || AUTRES_LANGUES[page];

/** Une ligne de la liste : le dessin, le titre, une phrase. Toute la ligne se touche. */
export const ligneGuide = ({ page, dessin, nom, texte }, titre = 'h3') => `<li>${vignette(dessin)}<div><${titre}><a href="${page}">${nom}</a></${titre}><p>${texte}</p></div></li>`;

/** En bas d'un guide : trois pages qui répondent à la question d'après. */
export function aLireEnsuite(page) {
  const suite = guide(page)?.suite || [];
  return suite.length ? `<nav class="cadre ensuite" aria-labelledby="ensuite"><h2 id="ensuite">À lire ensuite</h2><ul class="guides">${suite.map((p) => ligneGuide(guide(p))).join('')}</ul></nav>` : '';
}

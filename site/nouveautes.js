// Ce qui a changé sur le site, du plus récent au plus ancien. La page « Nouveautés » et son fil (nouveautes.xml) viennent d'ici.
// Une page publiée sans sa ligne ici fait échouer un test : le fil annonce donc tout, aux lecteurs comme aux moteurs de recherche.
import { corrigerHtml } from '../src/corriger.js';

export const FIL = 'nouveautes.xml';
/** Le relais WebSub, prévenu à chaque publication (scripts/annoncer.mjs) : il passe le mot aux abonnés et à Google. */
export const HUB = 'https://pubsubhubbub.appspot.com/';
export const NOUVEAUTES = [
  { date: '2027-01-02', page: 'presse.html', titre: 'Un film et des images pour présenter l’outil', texte: 'De l’adresse tapée au rapport, en largeur ou en hauteur. Avec des textes prêts à copier et les chiffres de l’étude, à reprendre librement.' },
  { date: '2027-01-02', page: 'extension-wordpress.html', titre: 'WordPress : le texte relu pendant que vous l’écrivez', texte: 'L’extension ouvre un volet dans l’éditeur. Il montre les oublis, corrige la typographie d’un clic et vérifie les liens, avant même de publier.' },
  { date: '2027-01-01', page: 'extension-wordpress.html', titre: 'Une extension gratuite pour WordPress', texte: 'Tout le site se relit depuis l’administration, brouillons compris. Elle s’essaie en ligne, sans rien installer.' },
  { date: '2027-01-01', page: 'bouton-retractation-obligatoire.html', titre: 'Le bouton de rétractation, vérifié sur votre boutique', texte: 'Obligatoire depuis le 19 juin 2026 pour vendre en ligne à des particuliers. L’outil cherche le lien, le formulaire et la phrase des conditions de vente.' },
  { date: '2027-01-01', page: 'en/eu-withdrawal-button-checker.html', langue: 'en', titre: 'EU withdrawal button checker', texte: 'The official wording in 24 languages, the start date in each country, and a free test for online shops.' },
  { date: '2027-01-01', page: 'de/widerrufsbutton-pruefen.html', langue: 'de', titre: 'Widerrufsbutton prüfen', texte: 'Ein kostenloser Test für Online-Shops in Deutschland und Österreich, mit den Texten zum Kopieren.' },
  { date: '2027-01-01', page: 'es/boton-de-desistimiento.html', langue: 'es', titre: 'Botón de desistimiento', texte: 'Una prueba gratuita para tiendas online, con los textos de la ley española para copiar.' },
  { date: '2027-01-01', page: 'controler-site-ligne-de-commande.html', titre: 'Contrôler un site en ligne de commande', texte: 'La commande, ses options, et de quoi bloquer une mise en ligne fautive avec GitHub, GitLab ou Jenkins.' },
  { date: '2026-12-31', page: 'mon-site-n-apparait-pas-sur-google.html', titre: 'Mon site n’apparaît pas sur Google', texte: 'Donnez son adresse : l’outil cherche ce qui le ferme à Google, et vérifie que ChatGPT, Claude et Perplexity peuvent le lire.' },
  { date: '2026-12-31', page: 'generateur-politique-confidentialite.html', titre: 'Générer sa politique de confidentialité', texte: 'Cochez ce que fait votre site, la page s’écrit d’après les exemples et les durées de la CNIL.' },
  { date: '2026-12-31', page: 'mention-rgpd-formulaire-contact.html', titre: 'La phrase RGPD d’un formulaire', texte: 'Contact, commande, candidature, lettre d’information : la phrase à copier, et quand il faut une case à cocher.' },
  { date: '2026-12-31', page: 'index.html', titre: 'La vraie page, corrigée au crayon', texte: 'Le rapport affiche la page relue. Chaque faute est entourée, avec un mot dans la marge et le lien vers la correction.' },
  { date: '2026-12-31', page: 'tester-accessibilite-site.html', titre: 'Tester l’accessibilité d’un site', texte: 'Quinze défauts cherchés sur 25 pages, chacun avec son critère WCAG et son critère RGAA.' },
  { date: '2026-12-30', page: 'verifier-mentions-legales.html', titre: 'Vérifier ses mentions légales', texte: 'Ce qui y est, ce qui manque, et l’entreprise cherchée dans l’annuaire de l’État.' },
  { date: '2026-12-29', page: 'etude-sites-artisans.html', titre: 'L’étude : les erreurs de 1 076 sites d’artisans', texte: 'Des sites tirés au hasard dans la liste officielle, et tous les chiffres à télécharger.' },
];

/** Les mêmes espaces insécables que sur la page ; XML ne connaît pas « &nbsp; ». */
const lisse = (t, langue) => (langue === 'fr' ? corrigerHtml(xml(t)).html.replace(/&nbsp;/g, '&#160;') : xml(t));
const xml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Le fil, au format Atom. site : l'adresse du site, adresse : d'une page à son adresse publique. */
export function fil(site, adresse) {
  const hote = new URL(site).host;
  const entrees = NOUVEAUTES.map(({ date, page, titre, texte, langue = 'fr' }) => `<entry xml:lang="${langue}"><id>tag:${hote},${date}:${page.replace(/\.html$/, '')}</id><title>${lisse(titre, langue)}</title><link href="${adresse(page)}"/><updated>${date}T00:00:00Z</updated><summary>${lisse(texte, langue)}</summary></entry>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="fr">
<id>${site}</id><title>controle-site-fr&#160;: les nouveautés</title><subtitle>Les nouvelles pages et les nouveaux outils pour relire un site en français.</subtitle>
<link rel="alternate" href="${adresse('nouveautes.html')}"/><link rel="self" type="application/atom+xml" href="${site}${FIL}"/><link rel="hub" href="${HUB}"/>
<updated>${NOUVEAUTES[0].date}T00:00:00Z</updated><author><name>DIG16</name><uri>https://dig16.fr/</uri></author><icon>${site}icone-180.png</icon>
${entrees.join('\n')}
</feed>
`;
}

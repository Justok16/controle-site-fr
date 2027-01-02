import { avecSommaire, sommaire, echapper, enClair } from '../gabarit.js';
import { HEBERGEURS } from './hebergeurs.js';
import { siretValide, sirenValide } from '../../src/regles/legal.js';
import { enHtml, enTexte, mentions } from '../scripts/communs/mentions.js';

const PUBLIE = '2026-12-29';
const MODIFIE = '2026-12-31';
const outils = { siretValide, sirenValide };
const ovh = HEBERGEURS.liste.find((h) => h.id === 'ovhcloud') || HEBERGEURS.liste.find((h) => /OVH/.test(h.nom));
const HEBERGEUR = { hSociete: ovh.societe, hAdresse: ovh.adresse, hTelephone: ovh.telephone };
// Personnes et entreprises inventées. Téléphone : plage 05 36 49, réservée par l'Arcep aux œuvres de fiction.
const COMMUN = { adresse: '12 rue des Artisans, 16700 Ruffec', telephone: '05 36 49 12 34', siret: '000 000 000 00000', ...HEBERGEUR };

export const EXEMPLES = [
  { id: 'auto-entrepreneur', titre: 'Auto-entrepreneur ou entreprise individuelle', champs: { type: 'ei', nom: 'Camille Durand', commercial: 'Durand Menuiserie', courriel: 'contact@durand-menuiserie.example', registre: 'RNE', ...COMMUN }, vide: { type: 'ei' },
    notes: ['La mention « entrepreneur individuel » ou « EI » suit votre nom : la fiche officielle la demande.', 'Commerçant : écrivez votre numéro RCS et la ville du greffe. Artisan ou profession libérale : le registre national des entreprises (RNE).', 'Vous ne voulez pas publier l’adresse de votre domicile ? L’adresse de domiciliation de l’entreprise convient.', 'En franchise de TVA, vous n’avez souvent pas de numéro de TVA : la ligne est alors inutile.'] },
  { id: 'societe', titre: 'Société : SARL, EURL, SAS, SASU', champs: { type: 'societe', raison: 'Durand & Fils', forme: 'SARL au capital de 5 000 €', courriel: 'contact@durand-et-fils.example', registre: 'RCS Angoulême 000 000 000', tva: 'FR 00 000000000', directeur: 'Camille Durand', ...COMMUN }, vide: { type: 'societe', tva: '[numéro de TVA]' },
    notes: ['Le capital social est obligatoire pour une société, avec la forme juridique.', 'Le directeur de la publication est une personne : en général le gérant ou le président, jamais le nom de la société.'] },
  { id: 'association', titre: 'Association loi 1901', champs: { type: 'association', raison: 'Les Amis du Marais', courriel: 'bonjour@amis-du-marais.example', directeur: 'Camille Durand', ...COMMUN, siret: '' }, vide: { type: 'association' },
    notes: ['Le directeur de la publication est le plus souvent la personne qui préside l’association.', 'Si l’association a un numéro SIRET ou est inscrite à un registre, ajoutez-le.'] },
  { id: 'particulier', titre: 'Site de particulier, anonyme', champs: { type: 'particulier', ...HEBERGEUR }, vide: { type: 'particulier' },
    notes: ['Réservé aux sites sans activité professionnelle : ni vente, ni publicité pour votre métier.', 'L’hébergeur doit connaître votre identité. Son nom et son adresse suffisent, le téléphone est un plus.'] },
];

/** L'exemple rempli : tout ce qui est à remplacer sort en rouge, comme sur une épreuve corrigée. */
function rempli(champs) {
  const valeurs = Object.entries(champs).filter(([c, v]) => c !== 'type' && v).map(([c, v]) => (c === 'siret' ? v.replace(/ /g, '&nbsp;') : echapper(v))).sort((a, b) => b.length - a.length);
  const motif = new RegExp(valeurs.map((v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g');
  return enHtml(mentions(champs, outils))
    .replace(/<h1>.*<\/h1>\n/, '').replace(/<(\/?)h2>/g, '<$1h3>')
    .replace(/<a href="[^"]*">(.*?)<\/a>/g, '$1') // un exemple ne s'appelle pas
    .replace(/>([^<]+)</g, (_, t) => `>${t.replace(motif, (v) => `<span class="manque">${v}</span>`)}<`);
}
const enAttribut = (t) => echapper(t).replace(/\n/g, '&#10;');

export default () => {
  const { html, titres } = avecSommaire(`<div class="reponse"><p>Remplacez ce qui est <strong class="rouge">en rouge</strong> par vos informations. Les boutons copient le même texte avec des [crochets] à remplir, pour ne rien laisser de l’exemple sur votre site.</p></div>
${EXEMPLES.map(({ id, titre, champs, vide, notes }) => {
    const modele = mentions(vide, outils);
    return `<h2 id="${id}">${titre}</h2>
<div class="apercu" data-controle="ignorer">
${rempli(champs)}</div>
<div class="boutons">
<button type="button" class="bouton plein" data-copier="${enAttribut(enTexte(modele))}">Copier le texte</button>
<button type="button" class="bouton" data-copier="${enAttribut(enHtml(modele))}">Copier le code HTML</button>
</div>
<ul>${notes.map((n) => `<li>${n}</li>`).join('')}</ul>`;
  }).join('\n')}

<h2 id="hebergeur">Trouver l’adresse de votre hébergeur</h2>
<p>Les exemples citent OVHcloud. Voici <a href="adresse-hebergeur-mentions-legales.html">le nom, l’adresse et le téléphone de ${HEBERGEURS.liste.length} hébergeurs</a>, dont Wix, IONOS, Hostinger, Shopify et Squarespace, relevés sur leurs propres pages.</p>

<h2 id="remplir">Le faire remplir pour vous</h2>
<p>Le <a href="generateur-mentions-legales.html">générateur gratuit</a> pose les questions, vérifie votre SIRET et écrit la page. Rien ne quitte votre navigateur.</p>

<h2 id="autres">Ce que ces modèles ne couvrent pas</h2>
<p>Vente en ligne, profession réglementée, assurance décennale, médiateur de la consommation, <a href="generateur-politique-confidentialite.html">politique de confidentialité</a> : ces mentions dépendent de votre activité. La <a href="https://entreprendre.service-public.gouv.fr/vosdroits/F37351">fiche officielle de Service Public Entreprendre</a> les liste, et <a href="mentions-legales-obligatoires.html">notre guide</a> explique la loi.</p>
<p>Méfiez-vous des vieux modèles : dans <a href="etude-sites-artisans.html">notre étude de {{analyses}} sites</a>, {{partArticle6}} % des pages qui citent la loi citent un article remplacé en 2024. Ces modèles n’en citent aucun, la loi ne le demande pas.</p>
<p class="discret">Personnes et entreprises inventées. Cette page est une aide, pas un avis juridique.</p>`);
  return {
    chemin: 'exemples-mentions-legales.html', langue: 'fr', type: 'Article', publie: PUBLIE, modifie: MODIFIE, nomCourt: 'Exemples de mentions légales', scripts: [],
    titre: 'Exemple de mentions légales : auto-entrepreneur, société',
    description: 'Quatre exemples de mentions légales à jour, avec le modèle à copier : auto-entrepreneur, société, association, particulier. Gratuit, sans compte.',
    h1: 'Exemples de mentions légales à copier',
    chapo: 'Quatre pages déjà remplies, pour voir à quoi elles doivent ressembler : auto-entrepreneur, société, association et site de particulier.',
    corps: `<div class="cadre feuille article">
${sommaire(titres)}
<article class="article-corps">
<p class="dates">Mis à jour le ${enClair(MODIFIE)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
</article>
</div>`,
  };
};

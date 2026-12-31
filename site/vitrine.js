// La vitrine de l'accueil : le site d'essai est relu pour de vrai à chaque fabrication du site,
// puis ses pages sont dessinées par le même code que dans le rapport. Rien n'est mis en scène à la main.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { controlerDossier } from '../src/index.js';
import { corrigerTexte } from '../src/corriger.js';
import { echapper } from './gabarit.js';
import { EXEMPLE } from './scripts/communs/exemple.js';
import { passage, proposition, raccourcir } from './scripts/communs/passage.js';
import { dessinerFeuillet, etatDe } from './scripts/communs/planche.js';
import { fusionner } from './scripts/communs/relire-site.js';
import { resumer } from './scripts/communs/resumer.js';

/** Le strict nécessaire du DOM pour dessiner un SVG sans navigateur. */
class Noeud {
  constructor(nom) { this.nom = nom; this.attributs = []; this.enfants = []; }
  setAttribute(cle, valeur) { this.attributs.push([cle, valeur]); }
  append(...enfants) { this.enfants.push(...enfants); }
  toString() { return `<${this.nom}${this.attributs.map(([c, v]) => ` ${c}="${echapper(v)}"`).join('')}>${this.enfants.join('')}</${this.nom}>`; }
}
function dessiner(fabrique) {
  const avant = globalThis.document;
  globalThis.document = { createElementNS: (_, nom) => new Noeud(nom) };
  try { return String(fabrique()); } finally { if (avant === undefined) delete globalThis.document; else globalThis.document = avant; }
}

const NOMS = { 'index.html': 'Accueil', 'fenetres.html': 'Fenêtres', 'escaliers.html': 'Escaliers', 'realisations.html': 'Réalisations', 'devis.html': 'Devis', 'contact.html': 'Contact', 'mentions-legales.html': 'Mentions légales' };
/** Les trois corrections montrées en grand : [règle, ce que le client voit]. */
const EN_GRAND = [
  ['telephone/non-cliquable', 'Le numéro ne s’appelle pas', 'Sur un téléphone, le client doit le recopier.'],
  ['legal/article-perime', 'La loi citée a changé', 'Depuis mai 2024, l’éditeur d’un site relève de l’article\u00a01\u20111.'],
  ['typo/espace-avant-ponctuation', 'Il manque une espace', 'Le signe se colle au mot, ou passe seul à la ligne.'],
];

/** Le terminal : quelques lignes du vrai rapport, dans l'ordre où l'outil les écrit. */
const AU_TERMINAL = [
  ['index.html', ['images/alt-absent', 'typo/espace-avant-ponctuation', 'brouillon/texte-oublie', 'liens/page-introuvable']],
  ['robots.txt', ['referencement/robots-bloque-tout']],
];
const ETIQUETTES = { alerte: 'ALERTE', avertissement: 'ATTENTION', info: 'CONSEIL' };
/** Ce qu'un assistant IA en dit : [règle, sa phrase]. La page et la ligne viennent du rapport. */
const EN_BREF = [
  ['referencement/robots-bloque-tout', 'le site entier est interdit à Google. À corriger en premier'],
  ['legal/numero-invalide', 'le SIRET est faux, un chiffre a dû être mal tapé'],
  ['brouillon/texte-oublie', 'un texte de brouillon est resté en ligne'],
];

/** Les captures du rapport d'exemple (scripts/apercus.mjs), de la plus précise à celle par défaut. Tailles en pixels d'écran. */
export const COPIES = [
  { fichier: 'copie-telephone-sombre.webp', media: '(max-width: 40rem) and (prefers-color-scheme: dark)', largeur: 350, hauteur: 632, sombre: true, telephone: true },
  { fichier: 'copie-telephone.webp', media: '(max-width: 40rem)', largeur: 350, hauteur: 632, telephone: true },
  { fichier: 'copie-sombre.webp', media: '(prefers-color-scheme: dark)', largeur: 1160, hauteur: 666, sombre: true },
  { fichier: 'copie.webp', media: 'all', largeur: 1160, hauteur: 666 },
];

function relire() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'exemple-'));
  try {
    for (const [nom, texte] of Object.entries(EXEMPLE)) {
      fs.mkdirSync(path.dirname(path.join(dossier, nom)), { recursive: true });
      fs.writeFileSync(path.join(dossier, nom), texte);
    }
    return controlerDossier(dossier);
  } finally { fs.rmSync(dossier, { recursive: true, force: true }); }
}

const ligne = ({ avant, faute, apres }, sorte, nom) => `<p class="epreuve-ligne ${sorte}"><span class="epreuve-nom">${nom}</span><code>${echapper(avant)}<mark>${echapper(raccourcir(faute)).replace(/[\u00a0\u202f]/g, '<span class="insecable">&nbsp;</span>')}</mark>${echapper(apres)}</code></p>`;

export function vitrine(explications) {
  const { problemes, total } = relire();
  const uniques = fusionner(problemes);
  const compte = (niveau) => uniques.filter((p) => p.niveau === niveau).length;
  const pages = Object.keys(EXEMPLE).filter((f) => f.endsWith('.html'));
  const feuillets = pages.map((f) => {
    const siens = problemes.filter((p) => p.fichier === f);
    const [etat, mots] = etatDe(siens);
    return `<li><span class="papier">${dessiner(() => dessinerFeuillet(resumer(EXEMPLE[f]).blocs, siens))}</span><span class="feuillet-nom">${NOMS[f]}</span><span class="etat ${etat}">${mots}</span></li>`;
  });
  const corrections = EN_GRAND.map(([regle, titre, pourquoi]) => {
    const p = problemes.find((x) => x.regle === regle);
    const vu = passage(EXEMPLE[p.fichier], p.ligne, p.extrait);
    const exemple = explications[regle][2];
    const mieux = regle.startsWith('legal/')
      ? { ecrit: { avant: '', faute: 'article 6', apres: exemple[0].split('article 6')[1] }, propose: { avant: '', faute: 'article 1-1', apres: exemple[1].split('article 1-1')[1] } }
      : proposition(regle, vu ? vu.faute : p.extrait, corrigerTexte);
    return `<li><h3>${titre}</h3><p class="discret">${NOMS[p.fichier]}, ligne ${p.ligne}. ${pourquoi}</p><div class="epreuves" data-controle="ignorer">${ligne(mieux.ecrit, 'faute', 'Écrit')}${ligne(mieux.propose, 'mieux', 'À écrire')}</div></li>`;
  });
  const trouver = (regle, fichier) => {
    const p = problemes.find((x) => x.regle === regle && (!fichier || x.fichier === fichier));
    if (!p) throw new Error(`Le site d’essai ne montre plus la règle ${regle}`);
    return p;
  };
  const terminal = `${AU_TERMINAL.map(([fichier, regles]) => `<p class="t-fichier">${fichier}</p><ul>${regles.map((r) => {
    const p = trouver(r, fichier);
    return `<li><span class="t-niveau ${p.niveau}">${ETIQUETTES[p.niveau]}</span> <span class="t-ligne">ligne ${p.ligne}</span> <span class="t-quoi">${echapper(corrigerTexte(p.message))}<span class="t-extrait">${echapper(raccourcir(p.extrait))}</span></span></li>`;
  }).join('')}</ul>`).join('<p class="t-suite" aria-hidden="true">…</p>')}<p class="t-total">${pages.length} pages contrôlées : <span class="alerte">${total.alerte}\u00a0alertes</span>, <span class="avertissement">${total.avertissement}\u00a0avertissements</span>, <span class="info">${total.info}\u00a0conseils</span>.</p>`;
  const reponse = EN_BREF.map(([regle, dit]) => {
    const p = trouver(regle);
    return `<li><strong>${NOMS[p.fichier] || p.fichier}, ligne ${p.ligne}</strong> : ${dit}.</li>`;
  }).join('');
  return { feuillets, corrections, terminal, reponse, pages: pages.length, alertes: compte('alerte'), attention: compte('avertissement'), conseils: compte('info') };
}

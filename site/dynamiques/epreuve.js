// La feuille du haut de la page d'accueil : le site d'un menuisier, annoté comme par un relecteur. Ses textes et sa photo sont ceux du site d'essai.
// Décor : cachée aux lecteurs d'écran (le texte à côté dit la même chose) et ignorée par le contrôle.
import { crayon } from '../crayon.js';
import { EXEMPLE } from '../scripts/communs/exemple.js';

const MAISON = EXEMPLE['photos/chantier-2.svg'].replace(/<svg[^>]*>/, '<svg class="maison" viewBox="40 60 720 380" width="720" height="380">');

export const EPREUVE = `<div class="epreuve" aria-hidden="true" data-controle="ignorer">
      <div><span class="enseigne">Menuiserie Durand</span><span class="gros">Fenêtres, portes et escaliers sur mesure</span></div>
      <div class="note"></div>
      <div class="photo"><span class="faute">${MAISON}${crayon({ nom: 'photo', forme: 'boucle', l: 340, h: 180, graine: 11, large: 3.6 })}</span></div>
      <div class="note"><span class="ecrit q1">Image sans description</span></div>
      <div><span class="faute">Devis gratuit<b>!</b>${crayon({ nom: 'espace', forme: 'chevron', l: 20, h: 15, graine: 4, large: 3 })}</span></div>
      <div class="note"><span class="ecrit q2">Espace oubliée</span></div>
      <div><span class="faute"><span class="large">Tél. </span>05 45 00 00 00${crayon({ nom: 'souligne', forme: 'ligne', l: 140, h: 6, graine: 23, large: 3.2, pente: -2 })}</span></div>
      <div class="note"><span class="ecrit q3">À rendre cliquable</span></div>
      <div><span class="faute">Lorem ipsum dolor<span class="large"> sit amet</span>${crayon({ nom: 'barre', forme: 'ligne', l: 210, h: 7, graine: 31, large: 3, pente: -3 })}</span></div>
      <div class="note"><span class="ecrit q4">Texte de brouillon !</span></div>
      <div class="bas">© Menuiserie Durand</div>
      <div class="note"><span class="ecrit q5">Et les mentions légales ?</span></div>
    </div>`;

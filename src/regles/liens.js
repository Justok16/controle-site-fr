// Liens : pages introuvables, ancres absentes, liens vides, téléphone et e-mail.
import fs from 'node:fs';
import path from 'node:path';
import { cheminLocal, estExterne } from '../chemins.js';
import { decoder, estCache, nomAccessible } from '../nom.js';
import { horsIndex } from './referencement.js';

/** Textes de lien qui ne disent pas où mène le lien (liste inspirée de l'audit « link-text » de Lighthouse). */
export const TEXTES_VAGUES = new Set(['ici', 'là', 'cliquez ici', 'cliquer ici', 'clique ici', 'cliquez là', 'en savoir plus', 'en savoir +', 'savoir plus', 'pour en savoir plus', 'lire la suite', 'lire plus', 'la suite', 'suite', 'plus', 'voir plus', 'voir', 'lien', 'ce lien', 'cette page', 'click here', 'here', 'read more', 'more', 'learn more', 'link', 'this']);

/** Texte de lien ramené à sa forme simple : minuscules, sans flèches ni ponctuation finale. */
export function texteSimple(texte) {
  return texte.toLowerCase().replace(/[\s\u00a0\u202f]+/g, ' ').replace(/^[\s›»→>….:!-]+|[\s›»→>….:!-]+$/gu, '').trim();
}

/** Ancres qui ne visent pas un endroit de la page : scripts (Elementor, « #! », « #/ », « #0 », Tilda) et surlignage de texte (« #:~:text= »). */
const ANCRE_DE_SCRIPT = /^(?:0$|!|\/|:~:|popup:|elementor-action)/;

/** Lien « # » qui sert de bouton : un script ouvre un menu, une fenêtre… */
function estBouton(lien) {
  return /^(?:button|tab|menuitem|switch)$/i.test(lien.getAttribute('role') || '') || ['aria-expanded', 'aria-haspopup', 'aria-controls', 'data-toggle', 'data-bs-toggle', 'onclick'].some((a) => lien.hasAttribute(a));
}

/** L'image du lien est déjà signalée par la règle « images » (texte alternatif absent ou vide) : inutile de le dire deux fois. */
function imageDejaSignalee(lien) {
  return lien.querySelectorAll('img').some((img) => !img.hasAttribute('alt') || (img.parentNode === lien && !(img.getAttribute('alt') || '').trim()));
}

function fichierCible(chemin) {
  if (!fs.existsSync(chemin)) {
    if (!path.extname(chemin) && fs.existsSync(`${chemin}.html`)) return `${chemin}.html`;
    return null;
  }
  if (fs.statSync(chemin).isDirectory()) {
    const index = path.join(chemin, 'index.html');
    if (fs.existsSync(index)) return index;
    // « /de » avec un dossier de/ sans index.html et un fichier de.html : les hébergeurs (Cloudflare Pages, Netlify, Vercel) servent de.html.
    const voisin = `${chemin.replace(/[\\/]+$/, '')}.html`;
    return fs.existsSync(voisin) ? voisin : null;
  }
  return chemin;
}

export default {
  nom: 'liens',
  page(page, signaler, contexte) {
    const identifiants = new Set(page.tous('[id]').map((e) => e.getAttribute('id')));
    for (const a of page.tous('a[name]')) identifiants.add(a.getAttribute('name'));

    for (const lien of page.tous('a')) {
      const ligne = page.ligne(lien);
      const href = lien.getAttribute('href');
      const nom = (lien.text || '').replace(/\s+/g, ' ').trim();

      if (href === undefined || href === null || estCache(lien)) continue;
      const adresse = href.trim();
      if (!nomAccessible(lien)) {
        if (!imageDejaSignalee(lien)) signaler({ regle: 'liens/sans-nom', niveau: 'alerte', ligne, message: 'Lien sans texte : impossible de savoir où il mène.', extrait: adresse });
      } else if (nom && TEXTES_VAGUES.has(texteSimple(nom)) && !lien.getAttribute('aria-label') && !lien.getAttribute('aria-labelledby') && !lien.getAttribute('title')) {
        signaler({ regle: 'liens/texte-vague', niveau: 'info', ligne, message: `Texte de lien trop vague : « ${nom} ». Ni Google ni un lecteur d’écran ne savent où il mène.`, extrait: nom, aide: 'Dire où mène le lien, par exemple « Voir nos tarifs » au lieu de « Cliquez ici ».' });
      }
      if (adresse === '' || adresse === '#' || /^javascript:/i.test(adresse)) {
        if (!estBouton(lien)) signaler({ regle: 'liens/vide', niveau: 'avertissement', ligne, message: 'Lien qui ne mène nulle part.', extrait: nom || adresse });
        continue;
      }
      if (/^tel:/i.test(adresse)) {
        // Les téléphones acceptent « tel:05%2045… » et « tel:// » : seul le numéro obtenu compte.
        const numero = decoder(adresse.slice(4)).replace(/^\/\//, '').replace(/[\s\u00a0\u202f.()-]/g, '');
        const aide = 'Exemple : href="tel:+33545000000".';
        if (!numero) {
          signaler({ regle: 'liens/telephone', niveau: 'alerte', ligne, message: 'Lien d’appel sans numéro : rien ne se passe au toucher.', extrait: adresse, aide });
        } else if (/^\+0/.test(numero)) {
          signaler({ regle: 'liens/telephone', niveau: 'alerte', ligne, message: 'Numéro de téléphone sans indicatif de pays après le « + » : l’appel ne partira pas.', extrait: adresse, aide: 'Après « + » vient l’indicatif du pays : +33 pour la France, sans le 0. Exemple : href="tel:+33545000000".' });
        } else if (!/^\+?\d{6,15}$/.test(numero)) {
          signaler({ regle: 'liens/telephone', niveau: 'alerte', ligne, message: 'Numéro de téléphone mal écrit dans le lien : l’appel ne partira pas.', extrait: adresse, aide });
        }
        continue;
      }
      if (/^mailto:/i.test(adresse)) {
        // Plusieurs destinataires séparés par une virgule, ou aucun avec un texte tout prêt (« partager par e-mail ») : prévu par la norme (RFC 6068).
        const [destinataires, champs] = adresse.slice(7).split('?');
        const partage = !destinataires && /(?:^|&(?:amp;)?)(?:subject|body)=/i.test(champs || '');
        if (!partage && !destinataires.split(',').every((d) => /^[^\s@,]+@[^\s@,]+\.[a-z]{2,}$/i.test(decoder(d).trim()))) {
          signaler({ regle: 'liens/courriel', niveau: 'alerte', ligne, message: 'Adresse e-mail mal écrite dans le lien.', extrait: adresse });
        }
        continue;
      }
      if (/^http:\/\//i.test(adresse)) {
        signaler({ regle: 'liens/http', niveau: 'info', ligne, message: 'Lien en http:// : vérifier si le site existe en https://.', extrait: adresse });
      }
      if (lien.getAttribute('target') === '_blank' && estExterne(adresse) && !/noopener|noreferrer/.test(lien.getAttribute('rel') || '')) {
        signaler({ regle: 'liens/nouvel-onglet', niveau: 'info', ligne, message: 'Lien ouvert dans un nouvel onglet sans rel="noopener".', extrait: adresse });
      }
      if (adresse.startsWith('#')) {
        const ancre = decoder(adresse.slice(1));
        if (ancre && ancre.toLowerCase() !== 'top' && !ANCRE_DE_SCRIPT.test(ancre) && !estBouton(lien) && !identifiants.has(ancre)) {
          signaler({ regle: 'liens/ancre-absente', niveau: 'avertissement', ligne, message: `L’ancre « #${ancre} » n’existe pas dans la page.`, extrait: nom });
        }
        continue;
      }
      if (!contexte.racine) continue;
      const chemin = cheminLocal(adresse, page.fichier, contexte.racine);
      if (!chemin) continue;
      const cible = fichierCible(chemin);
      if (!cible) {
        signaler({ regle: 'liens/page-introuvable', niveau: 'alerte', ligne, message: 'Lien cassé : la page ou le fichier n’existe pas.', extrait: adresse });
        continue;
      }
      const ancre = adresse.includes('#') ? decoder(adresse.split('#')[1]) : '';
      if (ancre && !ANCRE_DE_SCRIPT.test(ancre) && /\.html?$/i.test(cible)) {
        // Vérifiée à la fin, quand toutes les pages ont été lues (une seule page en mémoire à la fois).
        contexte.ancresAVerifier?.push({ fichier: page.fichier, cible, ancre, probleme: { regle: 'liens/ancre-absente', niveau: 'avertissement', ligne, message: `L’ancre « #${ancre} » n’existe pas dans la page visée.`, extrait: adresse } });
      }
    }

    // Feuilles de style et scripts locaux introuvables.
    if (!contexte.racine) return;
    for (const [selecteur, attribut] of [['link[rel~="stylesheet"]', 'href'], ['link[rel~="icon"]', 'href'], ['script[src]', 'src'], ['source[src]', 'src'], ['video[src]', 'src']]) {
      for (const element of page.tous(selecteur)) {
        const adresse = (element.getAttribute(attribut) || '').trim();
        const chemin = cheminLocal(adresse, page.fichier, contexte.racine);
        if (chemin && !fs.existsSync(chemin)) {
          signaler({ regle: 'liens/fichier-introuvable', niveau: 'alerte', ligne: page.ligne(element), message: 'Fichier appelé par la page mais introuvable.', extrait: adresse });
        }
      }
    }
  },

  // Page orpheline : aucune autre page du site n'y mène, donc ni les visiteurs ni Google ne la trouvent en naviguant.
  site(pages, signaler, contexte) {
    if (!contexte.racine || pages.length < 3) return;
    const recues = new Set();
    for (const page of pages) {
      const source = path.join(contexte.racine, page.fichier);
      for (const href of page.liens) {
        const chemin = cheminLocal(href, page.fichier, contexte.racine);
        const cible = chemin && fichierCible(chemin);
        if (cible && cible !== source) recues.add(cible);
      }
    }
    for (const page of pages) {
      const fichier = path.join(contexte.racine, page.fichier);
      if (recues.has(fichier) || horsIndex(page) || /^index\.html?$/i.test(page.fichier)) continue;
      signaler({ regle: 'liens/page-orpheline', niveau: 'info', fichier: page.fichier, ligne: 1, message: 'Page orpheline : aucune autre page du site ne mène ici.', aide: 'Ajouter un lien depuis le menu, le pied de page ou une page proche. Google trouve et classe mieux une page reliée au reste du site.' });
    }
  },
};

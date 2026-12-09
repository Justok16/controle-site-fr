// Site professionnel français : mentions légales, numéro SIREN ou SIRET valide.
import { extrait } from '../page.js';

export function luhn(chiffres) {
  let somme = 0;
  for (let i = 0; i < chiffres.length; i++) {
    let n = Number(chiffres[chiffres.length - 1 - i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    somme += n;
  }
  return somme % 10 === 0;
}

export function siretValide(siret) {
  if (!/^\d{14}$/.test(siret)) return false;
  if (luhn(siret)) return true;
  // La Poste (SIREN 356 000 000) : hors siège, c'est la somme des chiffres qui doit être un multiple de 5.
  return siret.startsWith('356000000') && [...siret].reduce((s, c) => s + Number(c), 0) % 5 === 0;
}

export function sirenValide(siren) {
  return /^\d{9}$/.test(siren) && luhn(siren);
}

const SIRET = /\bSIRET\b[^\d]{0,20}((?:\d[ .\u00A0\u202F]?){13}\d)(?!\d)/giu;
const SIREN = /\b(?:SIREN|RCS)\b[^\d]{0,40}((?:\d[ .\u00A0\u202F]?){8}\d)(?![ .\u00A0\u202F]?\d)/giu;

export default {
  nom: 'legal',
  page(page, signaler) {
    for (const { texte, noeud } of page.textes) {
      for (const [motif, valide, nom] of [[SIRET, siretValide, 'SIRET'], [SIREN, sirenValide, 'SIREN']]) {
        motif.lastIndex = 0;
        let m;
        while ((m = motif.exec(texte))) {
          const numero = m[1].replace(/\D/g, '');
          if (!valide(numero)) {
            signaler({ regle: 'legal/numero-invalide', niveau: 'alerte', ligne: page.ligne(noeud), message: `Numéro ${nom} invalide (la clé de contrôle ne correspond pas) : sans doute une faute de frappe.`, extrait: extrait(texte, m.index) });
          }
        }
      }
    }
  },

  site(pages, signaler, contexte) {
    if (pages.length === 0) return;
    const professionnel = contexte.options?.professionnel !== false;
    // Contenu de la page « Mentions légales » (LCEN, art. 1-1, I).
    // La vraie page d'abord (nom ou titre exacts), puis une page dont le nom ou le titre en parle.
    const nomExact = (p) => /(?:^|\/)mentions[-_ ]?l[eé]gales\.html?$/i.test(p.fichier) || /^\s*mentions l[ée]gales\s*$/i.test(p.un('h1')?.text || '');
    const pageMentions = pages.find(nomExact) || pages.find((p) => /mentions[-_ ]?l[eé]gales/i.test(p.fichier) || /mentions l[ée]gales/i.test(p.un('h1')?.text || ''));
    if (pageMentions) {
      const texte = pageMentions.texteComplet;
      const AIDE = 'Article 1-1 de la LCEN : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614';
      // Obligatoire pour tous, même un particulier qui reste anonyme (art. 1-1, II).
      if (!/h[ée]berg/i.test(texte)) {
        signaler({ regle: 'legal/hebergeur-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Les mentions légales ne citent pas l’hébergeur du site.', aide: `Nom, adresse et téléphone de l’hébergeur sont obligatoires, même pour un particulier. ${AIDE}` });
      }
      if (professionnel) {
        if (!/(?:directeur|directrice|responsable|codirecteur|codirectrice)\s+de\s+(?:la\s+)?publication/i.test(texte)) {
          signaler({ regle: 'legal/directeur-publication-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Les mentions légales ne nomment pas le directeur de la publication.', aide: `En général le gérant ou le président de l’entreprise. ${AIDE}` });
        }
        const telephone = pageMentions.tous('a[href^="tel:"]').length > 0 || /(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}\b|\+\d{1,3}[\s.-]?\d(?:[\s.-]?\d){6,12}/.test(texte);
        if (!telephone) {
          signaler({ regle: 'legal/telephone-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Aucun numéro de téléphone dans les mentions légales.', aide: `Le numéro de téléphone de l’éditeur est obligatoire depuis 2024. ${AIDE}` });
        }
      }
    }
    if (!professionnel) return;
    const accueil = pages.find((p) => /^index\.html?$/i.test(p.fichier)) || pages[0];
    const aMentions = pages.some(
      (p) => /mentions[-_ ]?l[eé]gales/i.test(p.fichier) || p.tous('a[href]').some((a) => /mentions[-_ ]?l[eé]gales/i.test(`${a.getAttribute('href')} ${a.text}`)) || /mentions l[ée]gales/i.test(p.un('h1, h2')?.text || ''),
    );
    if (!aMentions) {
      signaler({ regle: 'legal/mentions-legales', niveau: 'avertissement', fichier: accueil.fichier, ligne: 1, message: 'Aucune page ni lien « Mentions légales » trouvé sur le site.', aide: 'Voir la fiche officielle « Mentions obligatoires sur le site internet d’une entreprise » : https://entreprendre.service-public.gouv.fr/vosdroits/F37351' });
    }
    const aNumero = pages.some((p) => /\b(?:SIRET|SIREN|RCS|RNE)\b/i.test(p.texteComplet));
    if (aMentions && !aNumero) {
      signaler({ regle: 'legal/numero-absent', niveau: 'avertissement', fichier: accueil.fichier, ligne: 1, message: 'Aucun numéro d’immatriculation (RCS, RNE, SIREN ou SIRET) trouvé sur le site.', aide: 'Il fait partie des mentions obligatoires d’une entreprise : https://entreprendre.service-public.gouv.fr/vosdroits/F37351' });
    }
  },
};

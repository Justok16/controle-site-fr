// Site professionnel français : mentions légales, numéro SIREN ou SIRET valide.
import { passages } from '../chercher.js';
import { extrait, MENTIONS } from '../page.js';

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

const ISOLE = /\d{3}([ .\u00A0\u202F]?)\d{3}\1\d{3}[ .\u00A0\u202F]?\d{5}(?![ .\u00A0\u202F]?\d)/gu;
/** Les SIRET écrits sans le mot « SIRET » : « Durand SARL 732 829 320 00074 ». */
export const siretsIsoles = (texte) => [...passages(ISOLE, texte, /[\d.,/+]$|\d[ \u00A0\u202F-]$/)].map((m) => m[0].replace(/\D/g, '')).filter(siretValide);

const TVA = /\bFR[ .\u00A0\u202F]?(\d{2})[ .\u00A0\u202F]?(\d{3})[ .\u00A0\u202F]?(\d{3})[ .\u00A0\u202F]?(\d{3})(?![ .\u00A0\u202F]?\d)/gu;
/** Les SIREN contenus dans un numéro de TVA français : « FR » + clé + SIREN, la clé valant (12 + 3 × (SIREN mod 97)) mod 97. */
export const sirensDeTva = (texte) => [...texte.matchAll(TVA)].map((m) => [Number(m[1]), m[2] + m[3] + m[4]]).filter(([cle, siren]) => sirenValide(siren) && (12 + 3 * (Number(siren) % 97)) % 97 === cle).map(([, siren]) => siren);

const SIRET = /\bSIRET\b[^\d]{0,20}((?:\d[ .\u00A0\u202F]?){13}\d)(?!\d)/giu;
const SIREN = /\b(?:SIREN|RCS)\b[^\d]{0,40}((?:\d[ .\u00A0\u202F]?){8}\d)(?![ .\u00A0\u202F]?\d)/giu;

// « Directeur de la publication », « Directrice de publication », « Directeur/trice de publication », « Direction de la publication »,
// « Directeur de la rédaction/publication » (modèle Solocal), « Responsable rédaction et publication »…
const DIRECTEUR = /(?:co)?direct(?:eur|rice|ion)[^.:;!?]{0,45}?publications?\b|responsable[^.:;!?]{0,45}?publications?\b|publication[^.:;!?]{0,12}(?:directeur|directrice|responsable)/i;
// « Hébergeur », « hébergé par », ou les mots mêmes de la loi : « stockage direct et permanent ».
const HEBERGEUR = /h[ée]berg|stockage direct et permanent|hosting provider|hosted by/i;
// 05 45 00 00 00, 0809 540 040, +33 (0)5 45 00 00 00, 0033 5…, numéro étranger commençant par « + ».
const TELEPHONE = /(?:(?:\+|\b00)\s?33[\s.()-]*(?:0\)?)?[\s.-]?|\b0)[1-9](?:[\s./-]?\d){8}\b|\+\d{1,3}[\s.-]?\d(?:[\s.-]?\d){6,12}/;
// L'ancien « article 6, III » de la LCEN a été déplacé à l'article 1-1 par la loi SREN du 21 mai 2024.
const ANCIEN_ARTICLE = /articles?\s*6\b(?!\s*[-.,]?\s*I\b)[^.;:]{0,60}?(?:2004|LCEN|confiance dans l)|(?:2004-575|LCEN|confiance dans l)[^;:]{0,140}?articles?\s*6\b(?!\s*[-.,]?\s*I\b)/i;

// Une association loi 1901 n'est en général inscrite ni au RCS ni au RNE : l'article 1-1 ne lui demande alors pas de numéro.
const ASSOCIATION = /association[^.;:]{0,60}?\bloi\b[^.;:]{0,25}?1901|\bRNA\b[^.;]{0,15}?W\d{9}/i;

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
            signaler({ regle: 'legal/numero-invalide', niveau: 'alerte', ...page.ou(noeud, texte, m.index), message: `Numéro ${nom} invalide (la clé de contrôle ne correspond pas) : sans doute une faute de frappe.`, extrait: extrait(texte, m.index) });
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
    const nomExact = (p) => /(?:^|\/)mentions[-_ ]?l[eé]gales\.html?$/i.test(p.fichier) || /^\s*mentions l[ée]gales\s*$/i.test(p.h1);
    const pageMentions = pages.find(nomExact) || pages.find((p) => MENTIONS.test(p.fichier) || MENTIONS.test(p.h1));
    if (pageMentions) {
      const texte = pageMentions.texteComplet;
      const AIDE = 'Article 1-1 de la LCEN : https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614';
      // Obligatoire pour tous, même un particulier qui reste anonyme (art. 1-1, II).
      if (!HEBERGEUR.test(texte)) {
        signaler({ regle: 'legal/hebergeur-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Les mentions légales ne citent pas l’hébergeur du site.', aide: `Nom, adresse et téléphone de l’hébergeur sont obligatoires, même pour un particulier. ${AIDE}` });
      }
      const ancien = ANCIEN_ARTICLE.exec(texte);
      if (ancien && !/article\s*1(?:er)?\s*[-–]\s*1\b/i.test(texte)) {
        signaler({ regle: 'legal/article-perime', niveau: 'info', fichier: pageMentions.fichier, ligne: pageMentions.ligneArticle6 || 1, message: 'Les mentions légales citent l’ancien article 6 de la LCEN.', aide: `Depuis le 23 mai 2024 (loi SREN), l’obligation d’identifier l’éditeur du site est à l’article 1-1. ${AIDE}`, extrait: extrait(texte, ancien.index) });
      }
      if (professionnel) {
        if (!DIRECTEUR.test(texte)) {
          signaler({ regle: 'legal/directeur-publication-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Les mentions légales ne nomment pas le directeur de la publication.', aide: `En général le gérant ou le président de l’entreprise. ${AIDE}` });
        }
        const telephone = pageMentions.telephone || TELEPHONE.test(texte);
        if (!telephone) {
          signaler({ regle: 'legal/telephone-absent', niveau: 'avertissement', fichier: pageMentions.fichier, ligne: 1, message: 'Aucun numéro de téléphone dans les mentions légales.', aide: `Le numéro de téléphone de l’éditeur est obligatoire depuis 2024. ${AIDE}` });
        }
      }
    }
    if (!professionnel) return;
    const accueil = pages.find((p) => /^index\.html?$/i.test(p.fichier)) || pages[0];
    const aMentions = pages.some(
      (p) => MENTIONS.test(p.fichier) || p.lienMentions || MENTIONS.test(p.h1h2),
    );
    if (!aMentions) {
      signaler({ regle: 'legal/mentions-legales', niveau: 'avertissement', fichier: accueil.fichier, ligne: 1, message: 'Aucune page ni lien « Mentions légales » trouvé sur le site.', aide: 'Voir la fiche officielle « Mentions obligatoires sur le site internet d’une entreprise » : https://entreprendre.service-public.gouv.fr/vosdroits/F37351' });
    }
    const aNumero = pages.some((p) => p.numero);
    const association = Boolean(pageMentions) && ASSOCIATION.test(pageMentions.texteComplet);
    if (aMentions && !aNumero && !association && !pages.some((p) => siretsIsoles(p.texteComplet).length)) {
      const siren = pages.flatMap((p) => sirensDeTva(p.texteComplet))[0];
      if (siren) {
        signaler({ regle: 'legal/numero-absent', niveau: 'info', fichier: accueil.fichier, ligne: 1, message: `Le numéro SIREN (${siren}) n’apparaît que dans le numéro de TVA.`, aide: 'Écrivez-le aussi à part, avec « RCS » et la ville du greffe, ou « RNE » pour un artisan : https://entreprendre.service-public.gouv.fr/vosdroits/F37351' });
        return;
      }
      signaler({ regle: 'legal/numero-absent', niveau: 'avertissement', fichier: accueil.fichier, ligne: 1, message: 'Aucun numéro d’immatriculation (RCS, RNE, SIREN ou SIRET) trouvé sur le site.', aide: 'Il fait partie des mentions obligatoires d’une entreprise : https://entreprendre.service-public.gouv.fr/vosdroits/F37351' });
    }
  },
};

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
    if (contexte.options?.professionnel === false || pages.length === 0) return;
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

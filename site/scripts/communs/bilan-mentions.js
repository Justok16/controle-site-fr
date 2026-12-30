// Le bilan d'une page de mentions légales, dans l'ordre de la loi : ce qui y est, ce qui manque, ce que dit l'annuaire de l'État.
// Fonction pure : la page verifier-mentions-legales.html l'affiche, les tests la vérifient.
import { grouper, phraseEntreprise } from './entreprise.js';
import { estHebergeur } from './numeros.js';

/** En dessous, la page est vide ou écrite par un script : on ne conclut rien. */
export const TROP_COURT = 150;

/**
 * problemes : les règles « legal/… » trouvées. texte : le texte lisible de la page. professionnel : faux pour un site personnel.
 * entreprises : les réponses de l'annuaire (null quand il n'a pas répondu).
 * Rend [{ etat: 'bon' | 'avertissement' | 'alerte' | 'info', nom, texte, regle?, page? }].
 */
export function bilanMentions({ problemes, texte, professionnel = true, entreprises = [] }) {
  const faute = (id) => problemes.find((p) => p.regle === `legal/${id}`);
  const points = [];
  const point = (nom, id, bon, mauvais, page) => {
    const p = faute(id);
    points.push(p ? { etat: p.niveau, nom, texte: mauvais, regle: p.regle, page } : { etat: 'bon', nom, texte: bon });
  };

  if (professionnel) {
    point('Directeur de la publication', 'directeur-publication-absent', 'La mention est là. Vérifiez qu’elle donne le nom d’une personne.', 'La mention manque. Ajoutez « Directeur de la publication » et un nom de personne : vous-même en entreprise individuelle, le gérant ou le président en société.');
    point('Téléphone', 'telephone-absent', 'Un numéro est affiché. Vérifiez que c’est bien le vôtre, pas seulement celui de l’hébergeur.', 'Aucun numéro sur la page. L’article 1-1 l’exige, une adresse e-mail ne le remplace pas.');

    const connues = entreprises.filter((e) => e?.trouvee);
    const aVous = connues.filter((e) => !estHebergeur(e.nom));
    const inscrit = entreprises.length > 0 || /\b(?:SIRET|SIREN|R\.?\s?C\.?\s?S|RNE|RM)\b/i.test(texte);
    if (faute('numero-absent')) point('Numéro d’inscription', 'numero-absent', '', faute('numero-absent').niveau === 'info' ? 'Il n’apparaît que dans le numéro de TVA. Écrivez-le aussi à part, avec « RCS » et la ville du greffe, ou « RNE » pour un artisan.' : 'Aucun numéro RCS, RNE, SIREN ou SIRET trouvé. Une entreprise inscrite à un registre doit le donner.');
    else if (connues.length > 0 && !aVous.length && entreprises.every(Boolean) && !faute('numero-invalide')) points.push({ etat: 'avertissement', nom: 'Numéro d’inscription', texte: `Le seul numéro reconnu est celui de l’hébergeur (${connues[0].nom}). Vérifiez que le vôtre est bien écrit.` });
    else points.push({ etat: 'bon', nom: 'Numéro d’inscription', texte: inscrit ? 'Un numéro ou un registre est cité.' : 'Aucun numéro, mais rien d’anormal pour une association qui n’est pas inscrite à un registre.' });
  }

  for (const p of problemes.filter((x) => x.regle === 'legal/numero-invalide')) points.push({ etat: 'alerte', nom: 'Chiffres du numéro', texte: `La clé de contrôle est fausse : il y a une faute de frappe${p.extrait ? ` dans « ${p.extrait} »` : ''}. Recopiez le numéro depuis un document officiel.`, regle: p.regle });
  for (const e of entreprises) {
    if (!e) continue;
    const enRegle = e.trouvee && e.active && !e.etablissementFerme;
    if (e.trouvee && estHebergeur(e.nom)) {
      if (!enRegle) points.push({ etat: 'info', nom: 'Numéro de l’hébergeur', texte: `Le ${grouper(e.numero)} ne désigne plus le siège de ${e.nom}. Son adresse a sans doute changé aussi.`, page: 'adresse-hebergeur-mentions-legales.html' });
      continue;
    }
    points.push({ etat: enRegle ? 'bon' : e.trouvee ? 'avertissement' : 'info', nom: `${e.numero.length === 14 ? 'SIRET' : 'SIREN'} ${grouper(e.numero)}`, texte: phraseEntreprise(e) });
  }
  if (entreprises.some((e) => !e)) points.push({ etat: 'info', nom: 'Annuaire des entreprises', texte: 'L’annuaire de l’État n’a pas répondu : le numéro n’a pas pu être recherché. Réessayez dans un instant.' });

  point('Hébergeur', 'hebergeur-absent', 'L’hébergeur est cité. Vérifiez qu’il y a son nom, son adresse et son téléphone.', 'L’hébergeur n’est pas cité. Son nom, son adresse et son téléphone sont obligatoires, même pour un particulier.', 'adresse-hebergeur-mentions-legales.html');
  point('Article de loi', 'article-perime', 'Aucune référence périmée.', 'La page cite l’ancien article 6 de la LCEN. Depuis le 23 mai 2024, c’est l’article 1-1.');
  return points;
}

export const aCorriger = (points) => points.filter((p) => p.etat === 'alerte' || p.etat === 'avertissement' || p.regle).length;

export function bilanEnTexte(url, points) {
  const SIGNE = { bon: 'OK', info: 'À savoir', avertissement: 'À corriger', alerte: 'À corriger' };
  return [`Mentions légales de ${url}`, '', ...points.map((p) => `- ${SIGNE[p.etat]} : ${p.nom}. ${p.texte}`)].join('\n');
}

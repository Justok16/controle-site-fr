// L'accusé de réception d'une rétractation : son contenu, sa date et son heure (code de la consommation, articles D221-5, L221-23 et L221-24).
// Commun à la page fabriquée et à l'exemple que l'on essaie dedans.
// Il ne promet un remboursement qu'à qui y a droit : un envoi automatique part aussi vers une demande hors délai.
export const accuse = ({ nom, commande, courriel, jour, heure, retour, boutique, produit = '' }) => `Objet\u00a0: nous avons reçu votre rétractation

Bonjour,

Nous avons bien reçu votre déclaration, envoyée le ${jour} à ${heure}.

Nom\u00a0: ${nom}
Commande\u00a0: ${commande}
E-mail\u00a0: ${courriel}
Déclaration\u00a0: je renonce au contrat

Si votre achat ouvre ce droit et que le délai est respecté, nous vous remboursons au plus tard 14 jours après votre déclaration.

${produit}Renvoyez le produit sous 14 jours à ${retour}. Nous pouvons attendre de l’avoir reçu, ou d’avoir la preuve de son envoi, avant de vous rembourser.

${boutique}`;

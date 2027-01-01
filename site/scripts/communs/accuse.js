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

/** Le même, en espagnol (TRLGDCU, articles 106 bis, 107 et 108). */
const accuseEspagnol = ({ nom, commande, courriel, jour, heure, retour, boutique, produit = '' }) => `Asunto: hemos recibido su desistimiento

Hola:

Hemos recibido su declaración, enviada el ${jour} a las ${heure}.

Nombre: ${nom}
Pedido: ${commande}
Correo electrónico: ${courriel}
Declaración: desisto del contrato

Si su compra da derecho a desistir y ha enviado la declaración dentro del plazo, le devolveremos el dinero en un máximo de 14 días naturales desde que la recibimos.

${produit}Devuelva el producto a ${retour} en un plazo de 14 días naturales desde que envió su declaración. Podemos esperar a recibirlo, o a tener una prueba de su devolución, antes de reembolsarle.

${boutique}`;

/** Et en allemand (BGB, §§ 355, 356a et 357). */
const accuseAllemand = ({ nom, commande, courriel, jour, heure, retour, boutique, produit = '' }) => `Betreff: Ihr Widerruf ist bei uns eingegangen

Guten Tag,

Ihre Erklärung ist am ${jour} um ${heure} Uhr bei uns eingegangen.

Name: ${nom}
Bestellung: ${commande}
E-Mail: ${courriel}
Erklärung: Ich widerrufe den Vertrag

Wenn für Ihren Kauf ein Widerrufsrecht besteht und die Frist eingehalten ist, erstatten wir Ihnen Ihre Zahlung spätestens 14 Tage nach Eingang Ihres Widerrufs.

${produit}Bitte senden Sie die Ware innerhalb von 14 Tagen nach Absenden Ihres Widerrufs an ${retour} zurück. Wir dürfen mit der Rückzahlung warten, bis die Ware oder ein Nachweis über den Versand bei uns ist.

Mit freundlichen Grüßen
${boutique}`;

export const ACCUSES = { fr: accuse, es: accuseEspagnol, de: accuseAllemand };

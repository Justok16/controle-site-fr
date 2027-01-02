// L'accessibilité : à quel critère de l'État (RGAA 4.1) répond chaque règle de l'outil, et ce qui reste à regarder soi-même.
// Critères relus le 31/12/2026 sur https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/
// Les 25 critères « absolument essentiels » : https://design.numerique.gouv.fr/outils/audit-rapide/
export const RGAA = {
  'images/alt-absent': '1.1',
  'images/alt-inutile': '1.3',
  'accessibilite/cadre-sans-titre': '2.1',
  'accessibilite/son-automatique': '4.10',
  'liens/texte-vague': '6.1',
  'liens/sans-nom': '6.2',
  'images/alt-vide-dans-lien': '6.2',
  'page/langue': '8.3',
  'accessibilite/langue-invalide': '8.4',
  'page/titre': '8.5',
  'page/titre-en-double': '8.6',
  'page/h1': '9.1',
  'accessibilite/titre-saute': '9.1',
  'accessibilite/zoom-bloque': '10.4',
  'formulaires/champ-sans-nom': '11.1',
  'accessibilite/bouton-sans-nom': '11.9',
};

/** Les critères essentiels que l'outil regarde tout seul, et ce qu'il y cherche. */
export const VUS = [
  ['1.1', 'Une image sans texte alternatif'],
  ['4.10', 'Un son peut démarrer tout seul. Au-delà de trois secondes, vérifiez qu’on peut l’arrêter ou régler son volume séparément.'],
  ['6.1', 'Un lien trop vague, comme « cliquez ici »'],
  ['6.2', 'Un lien sans aucun nom : une icône ou une image muette'],
  ['8.3', 'La langue de la page n’est pas indiquée'],
  ['8.4', 'Le code de langue n’existe pas'],
  ['8.5', 'La page n’a pas de titre'],
  ['9.1', 'Pas de titre principal, ou un niveau de titre sauté'],
  ['11.1', 'Un champ de formulaire sans étiquette'],
  ['11.9', 'Un bouton sans nom'],
];

/** Les critères essentiels qu'aucun robot ne juge : [le geste, ce qu'il faut voir, les critères]. */
export const A_LA_MAIN = [
  ['Rangez la souris', 'Avec la touche Tab, puis Entrée, atteignez-vous tous les menus, liens et boutons, dans un ordre logique ? Voyez-vous toujours où vous êtes ? Pouvez-vous toujours repartir ?', ['7.3', '10.7', '12.8', '12.9']],
  ['Oubliez les couleurs', 'Une erreur, une promotion ou un lien au milieu d’un texte se reconnaissent-ils autrement que par leur couleur ?', ['3.1', '10.6']],
  ['Remplissez votre formulaire', 'Chaque étiquette dit-elle quoi écrire ? Les choix qui vont ensemble sont-ils groupés sous un titre ? Une erreur est-elle expliquée avec des mots ?', ['11.2', '11.5', '11.6', '11.10']],
  ['Coupez le son, puis l’image', 'Une vidéo ou un fichier audio a-t-il un texte qui dit la même chose ?', ['4.1']],
  ['Lisez vos tableaux case par case', 'Sait-on à quelle colonne et à quelle ligne appartient chaque case ? Un tableau qui ne sert qu’à la mise en page se lit-il encore dans l’ordre ?', ['5.3', '5.7']],
  ['Écoutez votre page', 'Avec un lecteur d’écran, comme NVDA, gratuit sous Windows, les menus et les fenêtres qui s’ouvrent sont-ils annoncés ? Sans mise en page, le texte garde-t-il un ordre logique ?', ['7.1', '10.3']],
];

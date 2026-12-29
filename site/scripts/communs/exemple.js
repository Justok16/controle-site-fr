// Le site d'essai de la page d'accueil : sept pages d’un menuisier imaginaire, avec les fautes que l'on trouve en vrai.
const MENU = '<nav><a href="index.html">Accueil</a> <a href="fenetres.html">Fenêtres</a> <a href="escaliers.html">Escaliers</a> <a href="realisations.html">Réalisations</a> <a href="devis.html">Devis</a> <a href="contact.html">Contact</a></nav>';
const PIED = '<footer><p>© Menuiserie Durand</p>\n<a href="mentions-legales.html">Mentions légales</a></footer>';
const page = (titre, description, corps) => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titre}</title>${description ? `\n<meta name="description" content="${description}">` : ''}
</head>
<body>
<header>${MENU}</header>
<main>
${corps}
</main>
${PIED}
</body>
</html>
`;
const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500"/>';
const photo = (nom, alt) => `<img src="photos/${nom}"${alt === undefined ? '' : ` alt="${alt}"`} width="800" height="500">`;

export const EXEMPLE = {
  'index.html': page('Menuiserie Durand, fenêtres et escaliers sur mesure', '', `<h1>Fenêtres, portes et escaliers sur mesure</h1>
<img src="photos/escalier.jpg">
<p>Devis gratuit!</p>
<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.</p>
<h2>Nos services</h2>
<p>Pose de fenêtres en bois, en aluminium et en PVC, dans le neuf comme dans l’ancien.</p>
<p>Escaliers droits ou tournants, fabriqués dans notre atelier.</p>
<h2>Nos prix</h2>
<p>Chaque chantier est différent, mais nous annonçons toujours une fourchette dès le premier appel.</p>
<a href="tarifs.html">Voir nos tarifs</a>`),
  'fenetres.html': page('Fenêtres en bois, aluminium ou PVC | Menuiserie Durand', 'Fenêtres sur mesure en bois, aluminium ou PVC : fabrication, pose et réglages, avec un double vitrage adapté à votre maison.', `<h1>Des fenêtres à la mesure de votre maison</h1>
${photo('fenetre.svg', 'Fenêtre en chêne à deux vantaux, ouverte sur un jardin')}
<h2>Le bois</h2>
<p>Le chêne et le pin se réparent, se repeignent et durent des dizaines d’années.</p>
<h2>L’aluminium</h2>
<p>Des profils fins, plus de lumière, et presque aucun entretien.</p>
<h2>Le PVC</h2>
<p>Le meilleur rapport entre le prix et l’isolation.</p>
<a href="devis.html">Demander un devis pour vos fenêtres</a>`),
  'escaliers.html': page('Menuiserie Durand', 'Escaliers en bois droits, quart tournant ou à deux volées, dessinés et fabriqués dans notre atelier.', `<h1>Escaliers en bois</h1>
${photo('atelier.svg', 'Limon d’escalier en frêne sur l’établi de l’atelier')}
<p>Droit, tournant ou à deux volées : nous dessinons l’escalier avec vous.</p>
<h3>Le frêne</h3>
<p>Clair et très solide, il supporte bien le passage.</p>
<h3>Le chêne</h3>
<p>Le bois le plus demandé . Il fonce avec le temps.</p>`),
  'realisations.html': page('Menuiserie Durand', 'Photos de chantiers : fenêtres, portes d’entrée et escaliers posés chez nos clients.', `<h1>Nos réalisations</h1>
${photo('chantier-1.svg')}
<p>Une porte d’entrée en chêne.</p>
${photo('chantier-2.svg')}
<p>Six fenêtres dans une maison de bourg.</p>
${photo('chantier-3.svg', 'Escalier tournant en frêne, vu d’en haut')}
<p>Un escalier tournant.</p>
<a href="fenetres.html">Cliquez ici</a>`),
  'devis.html': page('Demander un devis gratuit | Menuiserie Durand', 'Décrivez votre projet de menuiserie et recevez un devis gratuit sous une semaine.', `<h1>Votre devis gratuit</h1>
<p>Décrivez votre projet : nous vous rappelons sous deux jours.</p>
<form action="envoi.php" method="post">
<input type="text" name="nom" placeholder="Nom">
<input type="email" name="email" placeholder="Email">
<textarea name="projet"></textarea>
<button type="submit">Envoyer ma demande</button>
</form>`),
  'contact.html': page('Contact et horaires | Menuiserie Durand', 'Adresse, téléphone et horaires de l’atelier de la Menuiserie Durand.', `<h1>Nous trouver</h1>
<p>L’atelier est ouvert du lundi au vendredi, de 8 h à 17 h.</p>
<p>Tél. 05 45 00 00 00</p>
<p>SIRET : 123 456 789 00011</p>
<h2>Venir à l’atelier</h2>
<p>Un parking est réservé aux clients, devant le portail vert.</p>`),
  'mentions-legales.html': page('Mentions légales | Menuiserie Durand', 'Éditeur, hébergeur et directeur de la publication du site de la Menuiserie Durand.', `<h1>Mentions légales</h1>
<p>Conformément à l’article 6 de la loi n° 2004-575 du 21 juin 2004 pour la confiance dans l’économie numérique.</p>
<h2>Éditeur</h2>
<p>Menuiserie Durand, entreprise individuelle.</p>
<h2>Hébergeur</h2>
<p>Un hébergeur français.</p>`),
  'robots.txt': 'User-agent: *\nDisallow: /\n',
  'photos/fenetre.svg': PHOTO, 'photos/atelier.svg': PHOTO, 'photos/chantier-1.svg': PHOTO, 'photos/chantier-2.svg': PHOTO, 'photos/chantier-3.svg': PHOTO,
};

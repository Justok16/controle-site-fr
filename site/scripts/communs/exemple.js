// Le site d'essai de la page d'accueil : sept pages d’un menuisier imaginaire, avec les fautes que l'on trouve en vrai.
const MENU = '<nav><a href="index.html">Accueil</a> <a href="fenetres.html">Fenêtres</a> <a href="escaliers.html">Escaliers</a> <a href="realisations.html">Réalisations</a> <a href="devis.html">Devis</a> <a href="contact.html">Contact</a></nav>';
const PIED = '<footer><p>© Menuiserie Durand</p>\n<a href="mentions-legales.html">Mentions légales</a></footer>';
const page = (titre, description, corps, classe = '') => `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="style.css">
<title>${titre}</title>${description ? `\n<meta name="description" content="${description}">` : ''}
</head>
<body>
<header><a href="index.html" class="enseigne">Menuiserie Durand</a> ${MENU}</header>
<main${classe && ` class="${classe}"`}>
${corps}
</main>
${PIED}
</body>
</html>
`;

// Son habit et ses photos (dessinées ici) : la page corrigée du rapport d'exemple ressemble à un vrai site.
const STYLE = `*{box-sizing:border-box}body{margin:0;font:18px/1.6 "Avenir Next",Avenir,"Segoe UI",Roboto,"Liberation Sans",sans-serif;color:#22302a}
header{display:flex;flex-wrap:wrap;gap:.8rem 3rem;align-items:center;justify-content:space-between;padding:1.3rem 6vw;background:#17392e;color:#fff}
.enseigne{font-size:1.35rem;font-weight:800;letter-spacing:-.02em;color:#fff;text-decoration:none}nav{display:flex;flex-wrap:wrap;gap:.4rem 1.6rem}nav a{color:#dcebe2;text-decoration:none}
main{padding:4.5rem 6vw 5rem;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:5vw;align-content:start;min-height:560px}main>*{grid-column:1;margin:0 0 1.1rem;max-width:36em}
h1{font-size:clamp(2.2rem,4.6vw,3.7rem);line-height:1.05;letter-spacing:-.03em;color:#17392e;margin-bottom:1.6rem}h2,h3{font-size:1.6rem;line-height:1.2;color:#17392e;margin:1.4rem 0 .6rem}h3{font-size:1.25rem}
main>img{grid-column:2;grid-row:1/span 12;width:100%;height:auto;max-width:none;aspect-ratio:8/7;object-fit:cover;border-radius:6px}
main>a{justify-self:start;margin-top:1rem;padding:.85rem 1.5rem;border-radius:6px;background:#8f5413;color:#fff;font-weight:700;text-decoration:none}
.galerie{display:block;columns:3;column-gap:2.5vw}.galerie h1,.galerie a{column-span:all;display:table}.galerie img{margin:0 0 .6rem;aspect-ratio:8/5}.galerie p{margin:0 0 2rem;break-before:avoid}
form{display:grid;gap:1rem}input,textarea{font:inherit;padding:.8rem 1rem;border:1px solid #a9bbb1;border-radius:6px;width:100%}textarea{min-height:8rem}button{justify-self:start;font:700 1rem/1 inherit;font-family:inherit;padding:1rem 1.5rem;border:0;border-radius:6px;background:#8f5413;color:#fff}
footer{display:flex;flex-wrap:wrap;gap:.5rem 2rem;justify-content:space-between;align-items:center;padding:1.6rem 6vw;background:#eaf1ec}footer p{margin:0}footer a{color:#17392e}
@media(max-width:760px){header{padding:1rem 1.25rem}nav{gap:.3rem 1.1rem;font-size:.95rem}main,.galerie{display:block;columns:1;padding:2rem 1.25rem 3rem;min-height:0}main>img{margin-bottom:1.4rem}main>a{display:inline-block}footer{padding:1.4rem 1.25rem}}`;
const dessin = (corps) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500">${corps}</svg>`;
const DESSINS = {
  fenetre: dessin('<path fill="#e4ece5" d="M0 0h800v500H0z"/><path fill="#8f5413" d="M200 40h400v390H200z"/><path fill="#a9d3e6" d="M225 65h165v340H225zM410 65h165v340H410z"/><path fill="#5f9a6c" d="M225 290q80-60 165-10v125H225zM410 280q80-50 165 20v105H410z"/><circle cx="500" cy="225" r="52" fill="#3e7a50"/><path fill="#6b4216" d="M494 250h12v80h-12z"/><path fill="#b97a34" d="M200 40 90 85v390l110-45zM600 40l110 45v390l-110-45z"/><path fill="#c5e2ee" d="M182 80 110 110v335l72-30zM618 80l72 30v335l-72-30z"/><path fill="#6b4216" d="M180 430h440v26H180z"/>'),
  atelier: dessin('<path fill="#dfe8e1" d="M0 0h800v500H0z"/><path fill="#c3d2c8" d="M0 0h800v150H0z"/><path fill="#8a9c91" fill-rule="evenodd" d="M64 60 212 46v54L64 80zM294 38h58l16 11-16 11h-58zM410 34v88h88zM425 71v36h36zM546 74h14v44l-14 12z"/><path fill="#8f5413" fill-rule="evenodd" d="M208 40h42q12 0 12 12v44q0 12-12 12h-42zM222 58v32h24V58zM316 60h13v70h-13zM545 30h16v44h-16z"/><path fill="#6b4216" d="M40 350h720v34H40zM90 384h36v116H90zM674 384h36v116h-36z"/><path fill="#c98f4a" d="M110 350 640 170l26 44L250 350z"/><path fill="#a56a24" d="M190 322h70v-24h70v-24h70v-24h70v-24h70v-24h70l-14-26-380 128z"/><path fill="#e5b87a" d="M110 350 640 170l6 10L150 350z"/>'),
  'chantier-1': dessin('<path fill="#d9d3c4" d="M0 0h800v500H0z"/><path fill="#c5bda9" d="M0 0h800v30H0zM0 120h260v6H0zM540 120h260v6H540zM0 240h260v6H0zM540 240h260v6H540zM0 360h260v6H0zM540 360h260v6H540z"/><path fill="#8d846f" d="M250 40h300v460H250z"/><path fill="#9a5f1e" d="M275 65h250v435H275z"/><path fill="#7a4710" d="M300 90h90v150h-90zM410 90h90v150h-90zM300 265h90v200h-90zM410 265h90v200h-90z"/><path fill="#b8742a" d="M310 100h70v130h-70zM420 100h70v130h-70zM310 275h70v180h-70zM420 275h70v180h-70z"/><circle cx="506" cy="285" r="9" fill="#e9d9a8"/>'),
  'chantier-2': dessin('<path fill="#cfe4ee" d="M0 0h800v500H0z"/><path fill="#6f9d78" d="M0 400h800v100H0z"/><path fill="#efe9db" d="M130 190h540v230H130z"/><path fill="#8c4b3a" d="m90 200 90-110h440l90 110z"/><path fill="#8f5413" d="M170 215h80v80h-80zM290 215h80v80h-80zM430 215h80v80h-80zM550 215h80v80h-80zM170 325h80v80h-80zM550 325h80v80h-80z"/><path fill="#a9d3e6" d="M178 223h28v64h-28zM214 223h28v64h-28zM298 223h28v64h-28zM334 223h28v64h-28zM438 223h28v64h-28zM474 223h28v64h-28zM558 223h28v64h-28zM594 223h28v64h-28zM178 333h28v64h-28zM214 333h28v64h-28zM558 333h28v64h-28zM594 333h28v64h-28z"/><path fill="#17392e" d="M360 320h80v100h-80z"/>'),
  'chantier-3': dessin(`<path fill="#e4ece5" d="M0 0h800v500H0z"/><circle cx="400" cy="250" r="225" fill="#6b4216"/>${Array.from({ length: 12 }, (_, i) => { const [a, b] = [i, i + 0.94].map((x) => (x * Math.PI) / 6.5); const p = (t, r) => `${Math.round(400 + r * Math.cos(t))} ${Math.round(250 + r * Math.sin(t))}`; return `<path fill="${['#e5b87a', '#d9a65f', '#c98f4a', '#b97f3a', '#a56f2c', '#925f20'][Math.floor(i / 2)]}" d="M${p(a, 40)}L${p(a, 210)}A210 210 0 0 1 ${p(b, 210)}L${p(b, 40)}z"/>`; }).join('')}<circle cx="400" cy="250" r="36" fill="#17392e"/>`),
};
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
<a href="fenetres.html">Cliquez ici</a>`, 'galerie'),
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
  'style.css': STYLE,
  ...Object.fromEntries(Object.entries(DESSINS).map(([nom, corps]) => [`photos/${nom}.svg`, corps])),
};

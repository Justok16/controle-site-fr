// Les mots du gabarit dans chaque langue du site. Une langue de plus = une entrée ici, un menu dans gabarit.js, et ses phrases dans scripts/communs.
const dig16 = (texte) => `<a href="https://dig16.fr/" hreflang="fr">${texte}</a>`;
const liens = (code, paquet, erreur) => (depot) => [[depot, code], ['https://www.npmjs.com/package/controle-site-fr', paquet], [`${depot}/issues`, erreur]];

export const LANGUES = {
  fr: {
    nom: 'Français', locale: 'fr-FR', accueil: 'Accueil', versAccueil: 'accueil', evitement: 'Aller au contenu', menu: 'Menu', menuPrincipal: 'Menu principal', ariane: 'Fil d’Ariane', langue: 'Langue', sommaire: 'Sommaire', surCettePage: 'Sur cette page',
    libre: (v) => `Logiciel libre (licence MIT), version ${v}. Aucun cookie, aucune mesure d’audience, aucun compte.`,
    editeur: 'Publié par <a href="https://dig16.fr/">DIG16, création de sites internet pour artisans en Charente</a>.',
  },
  en: {
    nom: 'English', locale: 'en-GB', accueil: 'Home', versAccueil: 'home', evitement: 'Skip to content', menu: 'Menu', menuPrincipal: 'Main menu', ariane: 'Breadcrumb', langue: 'Language', sommaire: 'Contents', surCettePage: 'On this page',
    libre: (v) => `Open source (MIT licence), version ${v}. No cookies, no analytics, no account.`,
    editeur: `Published by ${dig16('DIG16')}, a web studio for tradespeople in Charente, France.`,
  },
  es: {
    nom: 'Español', locale: 'es-ES', accueil: 'Inicio (en inglés)', versAccueil: 'inicio, en inglés', evitement: 'Ir al contenido', menu: 'Menú', menuPrincipal: 'Menú principal', ariane: 'Ruta de navegación', langue: 'Idioma', sommaire: 'Índice', surCettePage: 'En esta página',
    libre: (v) => `Software libre (licencia MIT), versión ${v}. Sin cookies, sin estadísticas de visitas, sin cuenta.`,
    editeur: `Publicado por ${dig16('DIG16')}, creación de páginas web para profesionales de oficios en Charente (Francia).`,
    outil: 'Herramienta', union: 'Toda la Unión Europea (en inglés)', projet: { nom: 'Proyecto', liens: liens('Código fuente', 'Paquete npm', 'Avisar de un error') },
  },
  de: {
    nom: 'Deutsch', locale: 'de-DE', accueil: 'Startseite (Englisch)', versAccueil: 'Startseite auf Englisch', evitement: 'Zum Inhalt springen', menu: 'Menü', menuPrincipal: 'Hauptmenü', ariane: 'Brotkrümelnavigation', langue: 'Sprache', sommaire: 'Inhaltsverzeichnis', surCettePage: 'Auf dieser Seite',
    libre: (v) => `Freie Software (MIT-Lizenz), Version ${v}. Keine Cookies, keine Besucherstatistik, kein Konto.`,
    editeur: `Herausgegeben von ${dig16('DIG16')}, Websites für Handwerksbetriebe in der Charente (Frankreich).`,
    outil: 'Tool', union: 'Die ganze EU (Englisch)', projet: { nom: 'Projekt', liens: liens('Quellcode', 'npm-Paket', 'Fehler melden') },
  },
};

/** Le choix de la langue, au bout du menu : un lien quand il n'y a qu'une autre langue, un tiroir au-delà. */
export function tiroirDesLangues(langue, autres) {
  const versUne = ({ code, nom, href }) => `<a href="${href}" hreflang="${code}" lang="${code}">${nom}</a>`;
  if (autres.length === 1) return `<li class="langue">${versUne(autres[0])}</li>`;
  return `<li class="langue tiroir"><details><summary><span class="hors-vue">${LANGUES[langue].langue}${langue === 'fr' ? '\u00a0:' : ':'} </span>${LANGUES[langue].nom}</summary><ul>${autres.map((a) => `<li>${versUne(a)}</li>`).join('')}</ul></details></li>`;
}

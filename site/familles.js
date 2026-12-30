// Les familles de règles, dans l'ordre d'affichage : { id, vedette: la règle montrée en exemple sur l'accueil, nom, en, accueil: ce qu'on en dit sur la page d'accueil }.
export const FAMILLES = [
  { id: 'liens', vedette: 'liens/vide', nom: 'Liens', en: 'Links', accueil: 'Pages introuvables, ancres mortes, liens sans nom, « cliquez ici ».' },
  { id: 'images', vedette: 'images/alt-absent', nom: 'Images', en: 'Images', accueil: 'Description absente, photo floue, fichier trop lourd ou manquant.' },
  { id: 'legal', vedette: 'legal/article-perime', nom: 'Mentions légales', en: 'Legal notice', accueil: 'Hébergeur, directeur de la publication, téléphone, clé du SIRET, article de loi périmé.' },
  { id: 'vie-privee', vedette: 'vie-privee/traceur-sans-consentement', nom: 'Vie privée', en: 'Privacy', accueil: 'Google Analytics, pixel Meta ou YouTube chargés sans accord.' },
  { id: 'formulaires', vedette: 'formulaires/champ-sans-nom', nom: 'Formulaires', en: 'Forms', accueil: 'Champ sans étiquette, données personnelles sans explication.' },
  { id: 'accessibilite', vedette: 'accessibilite/bouton-sans-nom', nom: 'Accessibilité', en: 'Accessibility', accueil: 'Bouton muet, zoom bloqué, titres dans le désordre, cadre sans titre.' },
  { id: 'telephone', vedette: 'telephone/non-cliquable', nom: 'Téléphone', en: 'Phone numbers', accueil: 'Numéro affiché, mais impossible à appeler d’un geste.' },
  { id: 'referencement', vedette: 'referencement/robots-bloque-tout', nom: 'Référencement', en: 'Search engines', accueil: 'Site caché à Google par oubli, plan du site faux, <code>llms.txt</code> avec un lien mort.' },
  { id: 'page', vedette: 'page/description', nom: 'Page', en: 'Page', accueil: 'Titre, description, langue, encodage, affichage sur téléphone.' },
  { id: 'en-ligne', vedette: 'en-ligne/accueil-noindex', nom: 'Serveur et entreprise', en: 'Server and company', accueil: 'Certificat, https, www, page 404, version de PHP, SIRET d’un local fermé.' },
  { id: 'typo', vedette: 'typo/espace-insecable', nom: 'Typographie française', en: 'French typography', accueil: 'Espaces insécables, guillemets « », points de suspension.' },
  { id: 'brouillon', vedette: 'brouillon/texte-oublie', nom: 'Brouillon', en: 'Leftovers', accueil: 'Faux texte, notes de travail, adresses d’exemple.' },
  { id: 'orthographe', vedette: 'orthographe/mot-inconnu', nom: 'Orthographe', en: 'Spelling', accueil: 'Mots absents du dictionnaire, en ligne de commande.' },
];

/** Le sommaire de la page des règles : chaque famille et son nombre de règles. */
export const sommaireFamilles = (regles, langue = 'fr') => `<nav class="index-familles" id="familles" aria-label="${langue === 'fr' ? 'Familles de contrôles' : 'Families of checks'}"><ul>
${FAMILLES.map((f) => `<li data-famille="${f.id}"><a href="#${f.id}">${langue === 'fr' ? f.nom : f.en}</a> <span>${Object.keys(regles).filter((id) => id.startsWith(`${f.id}/`)).length}</span></li>`).join('\n')}
</ul></nav>`;

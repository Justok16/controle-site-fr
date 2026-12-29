// Les familles de règles, dans l'ordre d'affichage : { id, nom, en, accueil: ce qu'on en dit sur la page d'accueil }.
export const FAMILLES = [
  { id: 'liens', nom: 'Liens', en: 'Links', accueil: 'Pages introuvables, ancres mortes, liens sans nom, « cliquez ici ».' },
  { id: 'images', nom: 'Images', en: 'Images', accueil: 'Description absente, photo floue, fichier trop lourd ou manquant.' },
  { id: 'legal', nom: 'Mentions légales', en: 'Legal notice', accueil: 'Hébergeur, directeur de la publication, téléphone, clé du SIRET, article de loi périmé.' },
  { id: 'vie-privee', nom: 'Vie privée', en: 'Privacy', accueil: 'Google Analytics, pixel Meta ou YouTube chargés sans accord.' },
  { id: 'formulaires', nom: 'Formulaires', en: 'Forms', accueil: 'Champ sans étiquette, données personnelles sans explication.' },
  { id: 'accessibilite', nom: 'Accessibilité', en: 'Accessibility', accueil: 'Bouton muet, zoom bloqué, titres dans le désordre, cadre sans titre.' },
  { id: 'telephone', nom: 'Téléphone', en: 'Phone numbers', accueil: 'Numéro affiché, mais impossible à appeler d’un geste.' },
  { id: 'referencement', nom: 'Référencement', en: 'Search engines', accueil: 'Site caché à Google par oubli, plan du site faux, <code>llms.txt</code> avec un lien mort.' },
  { id: 'page', nom: 'Page', en: 'Page', accueil: 'Titre, description, langue, encodage, affichage sur téléphone.' },
  { id: 'en-ligne', nom: 'Serveur et entreprise', en: 'Server and company', accueil: 'Certificat, https, www, page 404, version de PHP, SIRET d’un local fermé.' },
  { id: 'typo', nom: 'Typographie française', en: 'French typography', accueil: 'Espaces insécables, guillemets « », points de suspension.' },
  { id: 'brouillon', nom: 'Brouillon', en: 'Leftovers', accueil: 'Faux texte, notes de travail, adresses d’exemple.' },
  { id: 'orthographe', nom: 'Orthographe', en: 'Spelling', accueil: 'Mots absents du dictionnaire, en ligne de commande.' },
];

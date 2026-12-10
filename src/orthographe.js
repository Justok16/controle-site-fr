// Chargement du correcteur d'orthographe (facultatif : option --orthographe).
// Dictionnaire Hunspell français (paquet dictionary-fr, licence MPL-2.0) lu par nspell (MIT).
// Les deux paquets ne sont pas installés d'office : le dictionnaire pèse lourd et charge en quelques secondes.

export const AIDE_INSTALLATION =
  'La vérification d’orthographe demande deux paquets en plus : npm install --save-dev dictionary-fr nspell\n' +
  'Sans installation : npx -p controle-site-fr -p dictionary-fr -p nspell controle-site-fr <dossier> --orthographe';

/** Charge le dictionnaire français. Renvoie un correcteur à passer dans l'option `orthographe`. */
export async function chargerOrthographe() {
  let dictionnaire;
  let nspell;
  try {
    ({ default: dictionnaire } = await import('dictionary-fr'));
    ({ default: nspell } = await import('nspell'));
  } catch {
    throw new Error(AIDE_INSTALLATION);
  }
  return nspell(dictionnaire);
}

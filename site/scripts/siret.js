// Page verifier-siret.html : la clé de contrôle se calcule ici ; l'entreprise se cherche à la demande dans l'annuaire de l'État.
/* global ControleSiteFr */
import { SERVICE } from '../../src/adresse.js';
import { bouton, el } from './communs/dom.js';
import { grouper, phraseEntreprise } from './communs/entreprise.js';

const champ = document.getElementById('numero');
const verdict = document.getElementById('verdict');
const fiche = document.getElementById('entreprise');
let demande = 0;

const dire = (classe, texte, detail) => {
  verdict.className = `verdict${classe ? ` ${classe}` : ''}`;
  verdict.textContent = texte;
  if (detail) verdict.append(el('small', '', detail));
};
const tva = (siren) => `FR${String((12 + 3 * (Number(siren) % 97)) % 97).padStart(2, '0')}${siren}`;

async function chercher(numero) {
  const ticket = ++demande;
  const montrer = (classe, texte, ...suite) => {
    if (ticket !== demande) return; // le numéro a changé entre-temps
    fiche.replaceChildren(el('p', `verdict${classe ? ` ${classe}` : ''}`, texte, ...suite));
  };
  montrer('', 'Je cherche dans l’annuaire des entreprises…');
  try {
    const reponse = await fetch(`${SERVICE}api/entreprise?numero=${numero}`);
    const e = await reponse.json();
    if (!reponse.ok) return montrer('faux', e.erreur);
    const lien = el('a', '', e.trouvee ? 'Voir la fiche officielle' : 'Chercher sur l’annuaire officiel');
    lien.href = `https://annuaire-entreprises.data.gouv.fr/${e.trouvee ? 'entreprise/' : 'rechercher?terme='}${numero.slice(0, 9)}`;
    return montrer(e.trouvee && e.active && !e.etablissementFerme ? 'bon' : e.trouvee ? 'faux' : '', phraseEntreprise(e), el('small', '', lien));
  } catch {
    return montrer('faux', 'L’annuaire ne répond pas pour le moment. Réessayez dans un instant.');
  }
}

function verifier() {
  const brut = champ.value.trim();
  const chiffres = brut.replace(/[\s.\u00a0\u202f-]/g, '');
  demande++;
  fiche.replaceChildren();
  if (!brut) return dire('', 'Le résultat s’affichera ici.');
  if (/\D/.test(chiffres)) return dire('faux', 'Un SIRET ne contient que des chiffres.');
  const nom = { 14: 'SIRET', 9: 'SIREN' }[chiffres.length];
  if (!nom) return dire('', `${chiffres.length} ${chiffres.length > 1 ? 'chiffres saisis' : 'chiffre saisi'} : il en faut 9 (SIREN) ou 14 (SIRET).`);
  if (!(nom === 'SIRET' ? ControleSiteFr.siretValide : ControleSiteFr.sirenValide)(chiffres)) return dire('faux', `${nom} mal formé : la clé de contrôle ne correspond pas.`, 'Il y a sans doute une faute de frappe. Comparez chiffre par chiffre avec un document officiel.');
  const siren = chiffres.slice(0, 9);
  dire('bon', `${nom} bien formé : la clé de contrôle est juste.`, `${nom === 'SIRET' ? `SIREN de l’entreprise : ${grouper(siren)}. ` : ''}Numéro de TVA intracommunautaire calculé : ${tva(siren)}, si l’entreprise est assujettie à la TVA.`);
  fiche.append(el('p', 'boutons', bouton('Voir l’entreprise', () => chercher(chiffres), 'bouton plein')));
  return undefined;
}
champ.addEventListener('input', verifier);
if (champ.value) verifier();

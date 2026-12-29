// Fabrique une page de mentions légales (article 1-1 de la LCEN). Sans accès à la page : testé avec Node.
const NBSP = '\u00a0';
const lienTel = (t) => { const c = t.replace(/[^\d+]/g, ''); return /^0[1-9]\d{8}$/.test(c) ? `+33${c.slice(1)}` : /^\+\d{8,15}$/.test(c) ? c : ''; };
const grouper = (c) => (c.length === 14 ? `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6, 9)} ${c.slice(9)}` : `${c.slice(0, 3)} ${c.slice(3, 6)} ${c.slice(6)}`).replace(/ /g, NBSP);
const ligneTel = (t) => ({ avant: `Téléphone${NBSP}: `, texte: t, lien: lienTel(t) && `tel:${lienTel(t)}` });

/**
 * champs : { type: 'ei'|'societe'|'particulier', nom, commercial, raison, forme, adresse, telephone, courriel, siret, registre, directeur, hSociete, hAdresse, hTelephone }
 * Rend { parties: [[titre, lignes]], manques }. Une ligne est un texte, ou { avant, texte, lien }.
 */
export function mentions(champs, { siretValide, sirenValide }) {
  const val = (c) => (champs[c] || '').trim().replace(/\s+/g, ' ');
  const manques = [];
  const ou = (c, quoi) => val(c) || (manques.push(quoi), `[${quoi}]`);
  const parties = [];
  if (champs.type === 'particulier') parties.push(['Éditeur du site', ['Ce site est édité à titre non professionnel par une personne qui a choisi de rester anonyme. Son identité a été communiquée à l’hébergeur.']]);
  else {
    const ei = champs.type === 'ei';
    const s = val('siret').replace(/\D/g, '');
    const juste = s.length === 14 ? siretValide(s) : s.length === 9 && sirenValide(s);
    const editeur = [
      ei ? `${ou('nom', 'prénom et nom')}${val('commercial') ? `, ${val('commercial')}` : ''}, entreprise individuelle` : `${ou('raison', 'dénomination sociale')}, ${ou('forme', 'forme juridique et capital')}`,
      `${ei ? 'Adresse' : 'Siège social'}${NBSP}: ${ou('adresse', 'adresse')}`,
      ligneTel(ou('telephone', 'téléphone')),
    ];
    if (val('courriel')) editeur.push({ avant: `E-mail${NBSP}: `, texte: val('courriel'), lien: `mailto:${val('courriel')}` });
    if (s && !juste) manques.push('SIRET valide');
    editeur.push(`${s.length === 9 ? 'SIREN' : 'SIRET'}${NBSP}: ${s ? (juste ? grouper(s) : val('siret')) : ou('siret', 'SIRET')}`);
    editeur.push(`Immatriculation${NBSP}: ${ou('registre', 'registre')}`);
    parties.push(['Éditeur du site', editeur]);
    parties.push(['Directeur de la publication', [ei ? val('directeur') || ou('nom', 'directeur de la publication') : ou('directeur', 'directeur de la publication')]]);
  }
  parties.push(['Hébergeur', [`${ou('hSociete', 'nom de l’hébergeur')}, ${ou('hAdresse', 'adresse de l’hébergeur')}`, ligneTel(ou('hTelephone', 'téléphone de l’hébergeur'))]]);
  return { parties, manques: [...new Set(manques)] };
}

const html = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\u00a0/g, '&nbsp;');
const ligneHtml = (l) => (typeof l === 'string' ? html(l) : `${html(l.avant)}${l.lien ? `<a href="${html(l.lien)}">${html(l.texte)}</a>` : html(l.texte)}`);
export const enHtml = ({ parties }) => `<h1>Mentions légales</h1>\n${parties.map(([titre, lignes]) => `<h2>${html(titre)}</h2>\n<p>${lignes.map(ligneHtml).join('<br>\n')}</p>`).join('\n')}\n`;
export const enTexte = ({ parties }) => `Mentions légales\n\n${parties.map(([titre, lignes]) => `${titre}\n${lignes.map((l) => (typeof l === 'string' ? l : l.avant + l.texte)).join('\n')}`).join('\n\n')}\n`;

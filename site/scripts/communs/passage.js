// Le passage fautif, comme sur une épreuve d'imprimeur : avant, faute, après, puis ce qu'il faut écrire.
// Sans accès à la page : testé avec Node.
const AUTOUR = 46;
const FENETRE = 900; // une balise peut continuer sur les lignes suivantes

const lisser = (t) => t.replace(/[ \t\r\n]+/g, ' ');
const sansInsecables = (t) => t.replace(/[\u00a0\u202f]/g, ' '); // même longueur : les positions restent justes

/** La ligne (la première est la ligne 1), puis la même avec la suite, pour une balise écrite sur plusieurs lignes. */
function autourDe(source, ligne) {
  let debut = 0;
  for (let n = 1; n < ligne; n++) {
    debut = source.indexOf('\n', debut) + 1;
    if (!debut) return [];
  }
  const fin = source.indexOf('\n', debut);
  return [source.slice(debut, fin < 0 ? source.length : fin), source.slice(debut, debut + FENETRE)].map((t) => lisser(t).trim());
}

/** Rend { avant, faute, apres }, ou null si l'extrait n'est pas écrit tel quel dans le code. */
export function passage(source, ligne, extrait) {
  const cherche = sansInsecables(lisser(String(extrait || '').replace(/^…|…$/g, ''))).trim();
  if (!source || !ligne || cherche.length < 2) return null;
  const texte = autourDe(source, ligne).find((t) => sansInsecables(t).includes(cherche));
  if (!texte) return null;
  const i = sansInsecables(texte).indexOf(cherche);
  const suite = i + cherche.length;
  const debut = Math.max(0, i - AUTOUR);
  const fin = Math.min(texte.length, suite + AUTOUR);
  return {
    avant: `${debut ? '…' : ''}${texte.slice(debut, i).trimStart()}`,
    faute: texte.slice(i, suite),
    apres: `${texte.slice(suite, fin).trimEnd()}${fin < texte.length ? '…' : ''}`,
  };
}

/** Compare un texte et sa correction : { ecrit, propose }, chacun coupé en avant, faute, après. Rend null s'ils sont pareils. */
export function comparer(ecrit, propose) {
  if (ecrit === propose) return null;
  const court = Math.min(ecrit.length, propose.length);
  let debut = 0;
  while (debut < court && ecrit[debut] === propose[debut]) debut++;
  let fin = 0;
  while (fin < court - debut && ecrit[ecrit.length - 1 - fin] === propose[propose.length - 1 - fin]) fin++;
  // Un signe oublié n'a pas de largeur : on souligne aussi ses deux voisins.
  if (debut) debut--;
  if (fin) fin--;
  const couper = (t) => ({ avant: t.slice(0, debut), faute: t.slice(debut, t.length - fin), apres: t.slice(t.length - fin) });
  return { ecrit: couper(ecrit), propose: couper(propose) };
}

const NUMERO = /(?:\+33|0033|0)[ .\u00a0\u202f-]?[1-9](?:[ .\u00a0\u202f-]?\d{2}){4}/;

/** Ce qu'il faut écrire à la place, quand l'outil le sait : typographie, numéro de téléphone. */
export function proposition(regle, texte, corrigerTexte) {
  if (regle.startsWith('typo/')) return comparer(texte, corrigerTexte(texte));
  if (regle !== 'telephone/non-cliquable') return null;
  const m = NUMERO.exec(texte);
  if (!m) return null;
  const avant = texte.slice(0, m.index);
  const apres = texte.slice(m.index + m[0].length);
  const chiffres = m[0].replace(/\D/g, '').replace(/^(?:0033|33|0)/, '');
  return { ecrit: { avant, faute: m[0], apres }, propose: { avant, faute: `<a href="tel:+33${chiffres}">${m[0]}</a>`, apres } };
}

/** Le mot où se trouve la faute, dans son extrait : { debut, longueur }. Rend null si tout l'extrait est en cause. */
export function motFautif(regle, texte, corrigerTexte) {
  const vu = proposition(regle, texte, corrigerTexte)?.ecrit;
  if (!vu) return null;
  const debut = vu.faute.startsWith(' ') ? vu.avant.length + 1 : texte.lastIndexOf(' ', vu.avant.length) + 1;
  const suite = texte.indexOf(' ', vu.avant.length + vu.faute.trimEnd().length);
  return { debut, longueur: (suite < 0 ? texte.length : suite) - debut };
}

/** Une adresse très longue se reconnaît à son début et à sa fin. */
export const raccourcir = (texte, max = 72) => (texte.length <= max ? texte : `${texte.slice(0, max - 21)}…${texte.slice(-20)}`);

/** Coupe un texte autour des espaces insécables, qu'on ne verrait pas sans un signe. */
export const insecables = (texte) => texte.split(/([\u00a0\u202f])/).filter(Boolean).map((t) => ({ insecable: t === '\u00a0' || t === '\u202f', texte: t }));

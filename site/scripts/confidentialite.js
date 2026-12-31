// Page generateur-politique-confidentialite.html : tout se passe dans le navigateur, rien n'est envoyé.
import { confidentialite, enHtml, enTexte, ligneTexte, phraseHtml, MESSAGERIES, MESURES, SERVICES } from './communs/confidentialite.js';
import { enToutesLettres } from './communs/dates.js';
import { el } from './communs/dom.js';
import { copierAvec } from './communs/copier.js';

const $ = (id) => document.getElementById(id);
const NBSP = '\u00a0';
const formulaire = $('donnees');
const coches = (nom) => [...formulaire.querySelectorAll(`input[name="${nom}"]:checked`)].map((c) => c.value);

// Venu du générateur de mentions légales : les coordonnées sont dans le « # » de l'adresse, que le navigateur n'envoie pas. On l'efface ensuite.
const recu = new URLSearchParams(location.hash.slice(1));
if (recu.has('nom') || recu.has('courriel')) {
  for (const c of ['nom', 'adresse', 'courriel', 'hebergeur']) if (recu.get(c)) $(c).value = recu.get(c);
  if (recu.get('autre')) $('autre-hebergeur').value = recu.get('autre');
  history.replaceState(null, '', location.pathname);
}

function contenu() {
  const choix = $('hebergeur').selectedOptions[0];
  const autre = $('hebergeur').value === 'autre';
  const enPlus = [...(MESURES[$('mesure').value]?.champs || []), ...(MESSAGERIES[$('messagerie').value]?.champs || [])];
  $('bloc-autre').hidden = !autre;
  $('bloc-transfert').hidden = !autre;
  for (const c of ['outil', 'duree-outil', 'outil-transfert', 'messagerie-nom', 'messagerie-transfert']) $(`bloc-${c}`).hidden = !enPlus.includes(c);
  return confidentialite({
    ...Object.fromEntries(['nom', 'adresse', 'courriel', 'outil', 'duree-outil', 'outil-transfert', 'messagerie', 'messagerie-nom', 'messagerie-transfert'].map((c) => [c, $(c).value])),
    hebergeur: autre ? $('autre-hebergeur').value : choix?.dataset.societe || '', transfert: autre ? $('autre-transfert').value : choix?.dataset.transfert || 'europe', groupe: autre ? '' : choix?.dataset.groupe || '',
    usages: coches('usages'), services: coches('services'), mesure: $('mesure').value, jour: enToutesLettres(new Date()),
  });
}

// Les passages entre crochets sont ce qu'il reste à remplir : ils sortent en rouge.
const enRouge = (texte) => texte.split(/(\[[^\]]+\])/).filter(Boolean).map((m) => (m.startsWith('[') ? el('span', 'manque', m) : m));
const noeuds = (ligne) => (Array.isArray(ligne) ? ligne : [ligne]).flatMap((m) => {
  if (m.texte === undefined) return enRouge(m);
  if (m.fort) return [el('strong', '', m.texte)];
  if (!m.lien) return enRouge(m.texte);
  const a = el('a', '', m.texte);
  a.href = m.lien;
  return [a];
});

function dessiner() {
  const c = contenu();
  $('apercu').replaceChildren(...c.parties.flatMap(([titre, blocs]) => [
    ...(titre ? [el('h3', '', titre)] : []),
    ...blocs.map((b) => (b.h ? el('h4', '', b.h) : b.liste ? el('ul', '', ...b.liste.map((l) => el('li', '', ...noeuds(l)))) : el('p', '', ...noeuds(b.p)))),
  ]));
  const v = $('manques');
  v.className = `verdict${c.manques.length ? '' : ' bon'}`;
  v.textContent = c.manques.length ? `Il reste à remplir${NBSP}: ${c.manques.join(', ')}.` : 'Tout est rempli. Relisez, puis copiez la page.';
  $('sous-vos-formulaires').hidden = !c.phrases.length;
  $('phrases').replaceChildren(...c.phrases.map((p) => {
    const texte = el('p', `phrase${p.cocher ? ' cocher' : ''}`, p.cocher && el('span', 'case'), el('span', '', ...p.ligne.flatMap((m) => (m.lien ? [el('span', 'lien-montre', m.texte)] : enRouge(m)))));
    const [b1, b2] = ['Copier le texte', 'Copier le code'].map((t) => { const b = el('button', 'lien', t); b.type = 'button'; return b; });
    copierAvec(b1, () => ligneTexte(p.ligne));
    copierAvec(b2, () => phraseHtml(p));
    return el('div', '', el('h3', '', p.pour), texte, p.cocher ? el('p', 'aide', 'Une case à cocher, jamais cochée d’avance.') : null, el('p', 'copies', b1, ' ', b2));
  }));
  $('alerte-accord').hidden = !(MESURES[$('mesure').value]?.accord || coches('services').some((s) => SERVICES[s].accord));
  $('alerte-lettre').hidden = !coches('usages').includes('lettre');
  return c;
}

formulaire.addEventListener('input', dessiner);
formulaire.addEventListener('submit', (ev) => ev.preventDefault());
copierAvec($('copier-texte'), () => enTexte(contenu()));
copierAvec($('copier-html'), () => enHtml(contenu()));
dessiner();

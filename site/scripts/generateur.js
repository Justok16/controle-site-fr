// Page generateur-mentions-legales.html : tout se passe dans le navigateur, rien n'est envoyé.
/* global ControleSiteFr */
import { enHtml, enTexte, mentions } from './communs/mentions.js';
import { copierAvec } from './communs/copier.js';

const $ = (id) => document.getElementById(id);
const NBSP = '\u00a0';
const formulaire = $('mentions');
const type = () => formulaire.elements.type.value;
const CHAMPS = { nom: 'nom', commercial: 'commercial', raison: 'raison', forme: 'forme', adresse: 'adresse', telephone: 'telephone', courriel: 'courriel', siret: 'siret', registre: 'registre', tva: 'tva', directeur: 'directeur', hSociete: 'h-societe', hAdresse: 'h-adresse', hTelephone: 'h-telephone' };
const contenu = () => mentions({ type: type(), ...Object.fromEntries(Object.entries(CHAMPS).map(([cle, id]) => [cle, $(id).value])) }, ControleSiteFr);

function dessiner() {
  const t = type();
  for (const d of formulaire.querySelectorAll('[data-pour]')) d.hidden = !d.dataset.pour.split(' ').includes(t);
  $('identite').hidden = t === 'particulier';
  const c = contenu();
  const el = (nom, texte) => { const e = document.createElement(nom); if (texte) e.textContent = texte; return e; };
  // Les passages entre crochets sont ce qu'il reste à remplir : ils sortent en rouge.
  const poser = (parent, texte) => { for (const m of texte.split(/(\[[^\]]+\])/)) { if (/^\[/.test(m)) { const s = el('span', m); s.className = 'manque'; parent.append(s); } else if (m) parent.append(m); } };
  const noeuds = [];
  for (const [titre, lignes] of c.parties) {
    noeuds.push(el('h3', titre));
    const p = el('p');
    lignes.forEach((l, i) => {
      if (i) p.append(el('br'));
      if (typeof l === 'string') poser(p, l);
      else { p.append(l.avant); if (l.lien) { const a = el('a', l.texte); a.href = l.lien; p.append(a); } else poser(p, l.texte); }
    });
    noeuds.push(p);
  }
  $('apercu').replaceChildren(...noeuds);
  const v = $('manques');
  v.className = `verdict${c.manques.length ? '' : ' bon'}`;
  v.textContent = c.manques.length ? `Il reste à remplir${NBSP}: ${c.manques.join(', ')}.` : 'Tout est rempli. Vous pouvez copier la page.';
  // Les mêmes coordonnées pour la politique de confidentialité : après le « # », que le navigateur n'envoie jamais.
  const vers = { nom: $('commercial').value || $(t === 'ei' ? 'nom' : 'raison').value, adresse: $('adresse').value, courriel: $('courriel').value, hebergeur: $('hebergeur').value, autre: $('hebergeur').value === 'autre' ? $('h-societe').value : '' };
  $('vers-confidentialite').href = `generateur-politique-confidentialite#${new URLSearchParams(Object.entries(vers).filter(([, x]) => x.trim()))}`;
  return c;
}

$('hebergeur').addEventListener('change', (ev) => {
  const o = ev.target.selectedOptions[0];
  $('h-societe').value = o.dataset.societe || '';
  $('h-adresse').value = o.dataset.adresse || '';
  $('h-telephone').value = o.dataset.telephone || '';
  dessiner();
});
formulaire.addEventListener('input', dessiner);
formulaire.addEventListener('submit', (ev) => ev.preventDefault());
copierAvec($('copier-texte'), () => enTexte(contenu()));
copierAvec($('copier-html'), () => enHtml(contenu()));
dessiner();

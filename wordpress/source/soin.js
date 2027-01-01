// « Corriger la typographie » : chaque correction est montrée, puis enregistrée par WordPress lui-même. Une révision garde l'ancien texte.
/* global wp */
import { accord, bouton, el } from '../../site/scripts/communs/dom.js';
import { corrigerContenu, corrigerTitre, seVoit } from './contenu.js';

const lire = (c) => wp.apiFetch({ path: `${c.rest}?context=edit&_fields=title,content` });
const ecrire = (c, data) => wp.apiFetch({ path: `${c.rest}?_fields=title,content`, method: 'POST', data, headers: { 'X-Controle-Site-Fr': '1' } }); // l'extension garde d'abord l'ancien texte en révision
const ENSEMBLE = 4;

/** Une espace insécable ne se voit pas : on la dessine. */
const montrer = (t) => t.split('\u00a0').flatMap((m, i) => (i ? [el('span', 'insecable', '\u00a0'), m] : [m]));
// Le mot et son signe restent ensemble, comme ils le seront sur le site.
const visible = (t) => t.split(/( )/).map((m) => (m.includes('\u00a0') ? el('span', 'ensemble', ...montrer(m)) : m));
/** Seulement les mots autour de ce qui change : un paragraphe entier noierait la correction. */
function autour({ avant, apres }) {
  let i = 0;
  while (i < avant.length && avant[i] === apres[i]) i++;
  const debut = Math.max(0, avant.lastIndexOf(' ', Math.max(0, i - 28)) + 1);
  const texte = apres.slice(debut, debut + 90);
  return [debut > 0 && '… ', ...visible(texte), debut + 90 < apres.length && ' …'];
}

async function parLots(liste, travail) {
  const rendus = [];
  for (let i = 0; i < liste.length; i += ENSEMBLE) rendus.push(...await Promise.all(liste.slice(i, i + ENSEMBLE).map(travail)));
  return rendus;
}

const texteDe = ({ title, content }) => ({ title: title.raw, content: content.raw });
const pareils = (a, b) => a.title === b.title && a.content === b.content;
const raisonDe = (e) => String(e?.message || 'WordPress n’a pas répondu').replace(/<[^>]*>/g, '').replace(/[\s.]+$/, '');

/** Ce qui change dans une page : { passages } est vide si rien ne change dans son propre texte. { raison } : WordPress n'a pas donné ce texte. */
async function preparer(contenu) {
  let avant;
  try { avant = texteDe(await lire(contenu)); } catch (e) { return { contenu, passages: [], raison: raisonDe(e) }; }
  const { contenu: corrige, passages } = corrigerContenu(avant.content);
  const titre = corrigerTitre(avant.title);
  const duTitre = titre === avant.title ? [] : [{ avant: avant.title.replace(/&nbsp;/g, '\u00a0'), apres: titre }];
  return { contenu, dansLeTexte: passages, passages: [...duTitre, ...passages], avant, apres: { title: titre, content: corrige } };
}

/** Enregistre « vers » si la page porte encore « depuis » : personne ne l'a modifiée entre-temps. Rend { texte } : ce que WordPress a gardé, ou { raison } : pourquoi rien n'a changé. */
async function enregistrer(contenu, depuis, vers) {
  const data = { ...(vers.content !== depuis.content && { content: vers.content }), ...(vers.title !== depuis.title && { title: vers.title }) };
  try {
    if (!pareils(texteDe(await lire(contenu)), depuis)) return { raison: 'modifiée entre-temps, laissée telle quelle' };
  } catch (e) { return { raison: raisonDe(e) }; }
  try { return { texte: texteDe(await ecrire(contenu, data)) }; } catch (e) {
    // La réponse s'est perdue, mais l'enregistrement a pu se faire : on regarde au lieu de le nier.
    const garde = await lire(contenu).then(texteDe, () => null);
    return garde && !pareils(garde, depuis) ? { texte: garde } : { raison: raisonDe(e) };
  }
}

/** L'ancien texte est-il vraiment gardé par WordPress ? Certains sites n'ont pas de révisions : on regarde au lieu de promettre. */
async function gardeLAncien({ contenu, avant }) {
  try {
    const revisions = await wp.apiFetch({ path: `${contenu.rest}/revisions?context=edit&per_page=10&_fields=content` });
    return revisions.some((r) => r.content.raw === avant.content);
  } catch { return false; }
}

/** Rend le bloc à poser dans le rapport, ou null s'il n'y a pas de faute de typographie dans une page que l'on peut modifier. voir(contenu) : le HTML de la page, tel qu'affiché. */
export function soigner({ problemes, contenuDe, nommer, recommencer, apparence, voir }) {
  const typo = problemes.filter((p) => p.regle.startsWith('typo/'));
  const pages = [...new Map(typo.flatMap((p) => p.endroits || [p]).map((e) => contenuDe(e.fichier)).filter((c) => c?.rest && c.modifier).map((c) => [c.id, c])).values()];
  if (!pages.length) return null;
  const mot = el('p', '', `Espaces insécables, guillemets\u00a0: ${accord(typo.length, 'remarque', 'remarques')}. Vous voyez chaque changement avant de l’enregistrer.`);
  const suite = el('div', 'soin-suite');
  const etat = el('p', 'soin-etat');
  etat.setAttribute('role', 'status');
  const bloc = el('section', 'soin', el('h3', '', 'La typographie, corrigée à votre place'), mot, etat, suite);
  bloc.setAttribute('aria-label', 'Corriger la typographie');

  const ou = () => {
    const a = el('a', '', 'Apparence');
    a.href = apparence;
    a.target = '_blank';
    return apparence ? [' Cherchez du côté du menu et du pied de page, dans ', a, '.'] : ['.'];
  };

  const commencer = bouton('Préparer les corrections', async (b) => {
    b.disabled = true;
    mot.remove();
    etat.textContent = `Je lis le texte de ${accord(pages.length, 'page')}…`;
    const lus = await parLots(pages, preparer);
    const prets = lus.filter((p) => p.passages.length);
    const fermes = lus.filter((p) => p.raison);
    etat.textContent = fermes.length ? `WordPress n’a pas donné le texte de ${accord(fermes.length, 'page')}\u00a0: ${fermes[0].raison}. Une extension de sécurité ferme peut-être cet accès (REST API).` : '';
    if (!prets.length && fermes.length) { suite.replaceChildren(); return; }
    if (!prets.length) { suite.replaceChildren(el('p', '', 'Ces fautes ne sont pas dans le texte de vos pages\u00a0: elles viennent du thème, du menu ou d’un constructeur de pages.', ...ou())); return; }
    proposer(prets);
  }, 'bouton plein');
  suite.append(commencer);

  function proposer(prets) {
    const lignes = prets.map((p) => {
      const c = el('input');
      c.type = 'checkbox';
      c.checked = true;
      const nom = nommer(p.contenu.url);
      c.setAttribute('aria-label', `Corriger ${nom}`);
      const liste = el('ul', '', ...p.passages.slice(0, 40).map((x) => el('li', '', ...autour(x))), p.passages.length > 40 && el('li', '', `Et ${p.passages.length - 40} autres.`));
      const pli = el('details', '', el('summary', '', el('b', '', nom), ` ${accord(p.passages.length, 'passage')}`), liste);
      return { ...p, c, nom, noeud: el('li', '', c, pli) };
    });
    lignes[0].noeud.querySelector('details').open = true;
    const valider = bouton('', async (b) => {
      const choisies = lignes.filter((l) => l.c.checked);
      b.disabled = true;
      for (const l of lignes) l.c.disabled = true;
      etat.textContent = 'J’enregistre…';
      const rendus = [];
      for (const l of choisies) rendus.push({ ...l, ...await enregistrer(l.contenu, l.avant, l.apres) });
      const faites = rendus.filter((r) => r.texte);
      etat.textContent = 'Je relis les pages corrigées…';
      await parLots(faites, async (r) => { r.visible = await voir(r.contenu).then((html) => seVoit(r.dansLeTexte, html), () => true); });
      conclure(rendus, faites.length > 0 && (await parLots(faites, gardeLAncien)).every(Boolean));
    }, 'bouton plein');
    const nommerLeBouton = () => {
      const n = lignes.filter((l) => l.c.checked).length;
      valider.textContent = n ? `Enregistrer les corrections de ${accord(n, 'page')}` : 'Choisissez au moins une page';
      valider.disabled = !n;
    };
    for (const l of lignes) l.c.addEventListener('change', nommerLeBouton);
    nommerLeBouton();
    suite.replaceChildren(el('ul', 'soin-pages', ...lignes.map((l) => l.noeud)), el('p', 'soin-gestes', valider));
    valider.focus({ preventScroll: true });
  }

  function conclure(rendus, gardes) {
    const faites = rendus.filter((r) => r.texte);
    const remarques = rendus.flatMap((r) => {
      if (!r.texte) return [[r, r.raison]];
      if (!r.visible) return [[r, 'enregistrée, mais la page affichée n’a pas changé. Son texte vient d’un constructeur de pages, ou un cache montre encore l’ancienne']];
      return r.texte.content === r.apres.content ? [] : [[r, 'enregistrée, et WordPress a aussi retouché son code']];
    });
    etat.textContent = faites.length ? `C’est enregistré\u00a0: ${accord(faites.reduce((n, r) => n + r.passages.length, 0), 'passage corrigé', 'passages corrigés')} sur ${accord(faites.length, 'page')}. ${gardes ? 'L’ancien texte reste dans les révisions de WordPress.' : 'WordPress ne garde pas l’ancien texte sur ce site\u00a0: pour revenir en arrière, utilisez «\u00a0Annuler\u00a0» avant de quitter cet écran.'}` : 'Rien n’a été enregistré.';
    const annuler = bouton('Annuler ces corrections', async (b) => {
      b.disabled = true;
      etat.textContent = 'Je remets l’ancien texte…';
      const retours = [];
      for (const r of faites) retours.push(await enregistrer(r.contenu, r.texte, r.avant));
      const restees = retours.filter((x) => !x.texte).length;
      etat.textContent = restees ? `${accord(restees, 'page n’a pas pu être remise', 'pages n’ont pas pu être remises')} en place\u00a0: ouvrez les révisions dans WordPress.` : 'Annulé\u00a0: vos pages ont retrouvé leur texte d’avant.';
      b.remove();
    }, 'bouton');
    suite.replaceChildren(...[
      remarques.length > 0 && el('ul', 'soin-ratees', ...remarques.map(([r, mot]) => el('li', '', `${r.nom}\u00a0: ${mot}.`))),
      el('p', 'soin-gestes', bouton('Relire à nouveau', recommencer, 'bouton plein'), faites.length > 0 && annuler),
    ].filter(Boolean));
    etat.scrollIntoView({ block: 'nearest' });
  }
  return bloc;
}

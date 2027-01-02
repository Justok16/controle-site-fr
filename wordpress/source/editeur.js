// Dans l'éditeur de WordPress : le texte est relu pendant qu'il s'écrit. Un volet, ouvert par l'icône en haut, et le même juste avant de publier.
// Tout se passe dans le navigateur. Rien n'est ajouté à la page publiée.
/* global wp */
import { accord } from '../../site/scripts/communs/dom.js';
import { ANNOTATIONS } from '../../site/scripts/communs/annotations.js';
import { appliquer, blocA, CONSIGNES, liensDuTexte, relireTexte, situer } from './texte.js';
import { facteur } from './facteur.js';
import { demanderA, verifierLien } from './liens.js';

const { createElement: h, Fragment, useEffect, useMemo, useRef, useState } = wp.element;
const { useSelect, select, dispatch } = wp.data;
const { Button, PanelBody } = wp.components;
const donnees = window.controleSiteFrEditeur;
// Les volets ont changé de paquet avec WordPress 6.6.
const { PluginPrePublishPanel, PluginSidebar, PluginSidebarMoreMenuItem } = wp.editor?.PluginSidebar ? wp.editor : wp.editPost;

const PAUSE = 500; // on relit quand la personne s'arrête d'écrire
const MOTS = { ...ANNOTATIONS, 'images/sans-description': 'Sans description ?' };
const VUS = 4; // corrections montrées avant « et 3 autres »

const enCode = (s) => (s('core/editor').getEditorMode || s('core/edit-post').getEditorMode)() === 'text';
const serialiser = (bloc) => wp.blocks.serialize(bloc);

/** Le titre et les blocs tels qu'ils sont à l'écran. code : le texte, quand la personne écrit dans l'éditeur de code. */
function useTexte() {
  const lu = useSelect((s) => ({
    titre: s('core/editor').getEditedPostAttribute('title') || '',
    blocs: s('core/editor').getEditorBlocks(),
    code: enCode(s) ? s('core/editor').getEditedPostContent() : null,
  }), []);
  const [pose, poser] = useState(lu);
  useEffect(() => {
    const fin = setTimeout(() => poser(lu), PAUSE);
    return () => clearTimeout(fin);
  }, [lu.titre, lu.blocs, lu.code]);
  return [pose, pose.titre === lu.titre && pose.blocs === lu.blocs && pose.code === lu.code];
}

/** Montre un bloc : WordPress l'affiche parfois dans un cadre, et parfois à l'intérieur du modèle de la page. */
function montrerBloc(chemin) {
  const s = select('core/block-editor');
  const corps = s.getBlocksByName?.('core/post-content')[0];
  let liste = corps ? s.getBlocks(corps) : s.getBlocks();
  let id = null;
  for (const i of chemin) { if (!liste[i]) break; id = liste[i].clientId; liste = liste[i].innerBlocks; }
  if (!id) return;
  dispatch('core/block-editor').selectBlock(id, null);
  const cadre = document.querySelector('iframe[name="editor-canvas"]')?.contentDocument;
  (cadre?.getElementById(`block-${id}`) || document.getElementById(`block-${id}`))?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function montrerTitre() {
  const ou = [document.querySelector('iframe[name="editor-canvas"]')?.contentDocument, document].filter(Boolean);
  for (const d of ou) { const titre = d.querySelector('.wp-block-post-title, .editor-post-title__input'); if (titre) { titre.scrollIntoView({ block: 'center' }); titre.focus(); return; } }
}

/** Une espace insécable ne se voit pas : on la dessine. */
const dessiner = (t) => t.split('\u00a0').flatMap((m, i) => (i ? [h('span', { key: i, className: 'csf-insecable' }, '\u00a0'), m] : [m]));
function autour({ avant, apres }) {
  let i = 0;
  while (i < avant.length && avant[i] === apres[i]) i++;
  const debut = Math.max(0, avant.lastIndexOf(' ', Math.max(0, i - 14)) + 1);
  return [debut > 0 && '… ', ...dessiner(apres.slice(debut, debut + 44)), debut + 44 < apres.length && ' …'];
}

// Sur un téléphone, le volet couvre le texte : on lit d'abord la consigne, puis on va au passage.
const etroit = () => matchMedia('(max-width: 781px)').matches;
function Point({ mot, niveau, extrait, consigne, aller }) {
  const [ouvert, ouvrir] = useState(false);
  const yAller = () => { dispatch('core/edit-post').closeGeneralSidebar(); aller(); };
  return h('li', { className: `csf-point csf-${niveau}` },
    h('button', { type: 'button', 'aria-expanded': ouvert, onClick: () => { ouvrir(!ouvert); if (!ouvert && aller && !etroit()) aller(); } },
      h('span', { className: 'csf-mot' }, mot), extrait && h('span', { className: 'csf-extrait' }, extrait)),
    ouvert && h('div', null, h('p', null, consigne), aller && etroit() && h(Button, { variant: 'secondary', onClick: yAller }, 'Voir le passage')));
}

function Typographie({ passages, corriger }) {
  return h('div', { className: 'csf-typo' },
    h('p', { className: 'csf-titre' }, `Typographie : ${accord(passages.length, 'passage', 'passages')}`),
    h('ul', null, ...passages.slice(0, VUS).map((p) => h('li', null, ...autour(p)))),
    passages.length > VUS && h('p', { className: 'csf-note' }, `Et ${accord(passages.length - VUS, 'autre', 'autres')}.`),
    h(Button, { variant: 'secondary', onClick: corriger }, 'Corriger la typographie'));
}

function Fait({ texte }) {
  const annuler = useRef(null);
  useEffect(() => annuler.current?.focus(), []); // le bouton que la personne vient de presser a disparu
  return h('div', { className: 'csf-fait' }, h('p', { role: 'status' }, texte), h(Button, { variant: 'tertiary', ref: annuler, onClick: () => dispatch('core/editor').undo() }, 'Annuler'));
}

function Liens({ contenu, aller }) {
  const adresse = useSelect((s) => s('core/editor').getPermalink() || donnees.accueil, []);
  const liens = useMemo(() => liensDuTexte(contenu, adresse), [contenu, adresse]);
  const cle = liens.map((l) => l.adresse).join(' ');
  const [etat, dire] = useState(null); // { cle, faits, casses, muets, fini }
  const arret = useRef(null);
  useEffect(() => () => arret.current?.abort(), []);
  if (!liens.length) return null;
  const verifier = async () => {
    arret.current?.abort();
    const { signal } = arret.current = new AbortController();
    const outils = facteur({ base: donnees.accueil, avecConnexion: () => false, demanderA });
    const bilan = { cle, faits: 0, casses: [], muets: [], fini: false };
    dire({ ...bilan });
    const file = [...liens];
    const suivre = async () => {
      for (let l = file.shift(); l && !signal.aborted; l = file.shift()) {
        const { casse, muet } = await verifierLien(l.adresse, outils, signal);
        if (casse) bilan.casses.push({ ...l, casse });
        if (muet) bilan.muets.push(l);
        bilan.faits++;
        if (!signal.aborted) dire({ ...bilan });
      }
    };
    await Promise.all([suivre(), suivre(), suivre(), suivre()]);
    if (!signal.aborted) dire({ ...bilan, fini: true });
  };
  const vu = etat?.cle === cle ? etat : null; // un lien a changé : le bilan d'avant ne vaut plus
  const bons = vu && vu.faits - vu.casses.length - vu.muets.length;
  return h('div', { className: 'csf-liens' },
    h('p', { className: 'csf-titre' }, accord(liens.length, 'lien dans ce texte', 'liens dans ce texte')),
    vu && h('p', { role: 'status', className: 'csf-note' }, !vu.fini ? `Je vérifie… ${vu.faits} sur ${liens.length}.` : vu.casses.length ? `${accord(vu.casses.length, 'lien cassé', 'liens cassés')}.` : vu.muets.length ? `${accord(bons, 'lien répond', 'liens répondent')}.` : liens.length > 1 ? 'Ils répondent tous.' : 'Il répond.'),
    vu?.casses.length > 0 && h('ul', { className: 'csf-points' }, ...vu.casses.map((l) => h(Point, { key: l.adresse, niveau: 'alerte', mot: 'Lien cassé', extrait: l.texte || l.adresse, consigne: `${l.adresse} : ${l.casse}`, aller: aller && (() => aller(l.position)) }))),
    vu?.fini && vu.muets.length > 0 && h('p', { className: 'csf-note' }, `Sans réponse, à essayer vous-même : ${vu.muets.map((l) => l.adresse).join(', ')}`),
    (!vu || vu.fini) && h(Button, { variant: vu ? 'tertiary' : 'secondary', onClick: verifier }, vu ? 'Vérifier à nouveau' : liens.length > 1 ? 'Vérifier les liens' : 'Vérifier ce lien'));
}

const MONTRES = 30; // au-delà, la liste ne se lit plus, et l'éditeur ralentit
function Relecture() {
  const [{ titre, blocs, code }, aJour] = useTexte();
  const contenu = useMemo(() => code ?? wp.blocks.serialize(blocs), [blocs, code]);
  const lu = useMemo(() => relireTexte({ titre, contenu }), [titre, contenu]);
  const [message, dire] = useState(null); // ce qui vient d'être corrigé : { texte, titre, contenu }
  // L'éditeur de code n'a pas de blocs à montrer.
  const aller = code === null && ((position) => {
    if (position < 0) { montrerTitre(); return; }
    const chemin = blocA(situer(blocs, contenu, serialiser), position);
    if (chemin) montrerBloc(chemin);
  });
  const corriger = () => {
    const edits = lu.titre === titre ? {} : { title: lu.titre };
    if (code !== null) edits.content = lu.contenu;
    else if (lu.contenu !== contenu) {
      // Comme resetEditorBlocks, mais avec le titre dans le même geste : tout s'annule en une fois.
      edits.blocks = appliquer(blocs, wp.blocks.parse(contenu), wp.blocks.parse(lu.contenu)) || wp.blocks.parse(lu.contenu);
      edits.content = ({ blocks = [] }) => (wp.blocks.__unstableSerializeAndClean || wp.blocks.serialize)(blocks);
    }
    dispatch('core/editor').editPost(edits);
    dire({ texte: `${accord(lu.passages.length, 'passage corrigé', 'passages corrigés')}.`, titre: lu.titre, contenu: lu.contenu });
  };
  const vide = !titre.trim() && !contenu.replace(/<!--[\s\S]*?-->|<[^>]*>|\s/g, '');
  if (vide) return h('p', { className: 'csf-note' }, 'Écrivez, je relis au fur et à mesure.');
  const graves = lu.points.filter((p) => p.niveau !== 'info').length;
  const n = lu.points.length;
  return h('div', { className: `csf-volet${aJour ? '' : ' csf-attend'}` },
    h('p', { className: `csf-verdict ${n ? (graves ? 'csf-rouge' : 'csf-bleu') : 'csf-vert'}`, role: 'status' }, n ? accord(n, 'point à revoir', 'points à revoir') : lu.passages.length ? 'Presque prêt' : 'Rien à corriger'),
    n > 0 && h('ul', { className: 'csf-points' }, ...lu.points.slice(0, MONTRES).map((p, i) => h(Point, { key: `${p.regle}${p.extrait}${i}`, niveau: p.niveau, mot: MOTS[p.regle], extrait: p.extrait, consigne: CONSIGNES[p.regle], aller: aller && (() => aller(p.position)) }))),
    n > MONTRES && h('p', { className: 'csf-note' }, `Et ${n - MONTRES} autres, une fois ceux-ci corrigés.`),
    lu.passages.length > 0 && h(Typographie, { passages: lu.passages, corriger }),
    message?.contenu === contenu && message.titre === titre && h(Fait, { texte: message.texte }), // dès que la personne écrit autre chose, annuler déferait son travail à elle
    h(Liens, { contenu, aller }),
    donnees.ecran && h('p', { className: 'csf-pied' }, h('a', { href: donnees.ecran, target: '_blank' }, 'Relire tout le site')));
}

const TITRE = 'Contrôle du texte';
// Deux lignes de texte, et la vague du crayon.
const ICONE = h('svg', { viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': true }, h('path', { d: 'M5 6.5h14M5 11h9M4.5 17.5c1.2-2.4 2.6-2.4 3.8 0s2.6 2.4 3.8 0 2.6-2.4 3.8 0 2.4 2.2 3.6.3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }));
wp.plugins.registerPlugin('controle-site-fr', {
  icon: ICONE,
  render: () => h(Fragment, null,
    h(PluginSidebarMoreMenuItem, { target: 'texte', icon: ICONE }, TITRE),
    h(PluginSidebar, { name: 'texte', title: TITRE, icon: ICONE }, h(PanelBody, null, h(Relecture))),
    h(PluginPrePublishPanel, { title: TITRE, initialOpen: true, icon: ICONE }, h(Relecture))),
});

// La vraie page du site relu, affichée dans une feuille sans script, puis corrigée au crayon rouge.
// La feuille (/feuille) a sa propre politique de sécurité : aucun script, aucun formulaire, seulement des images et des styles.
import { REPERE, reperer } from './reperer.js';

const ATTENTE = 5000; // au-delà, on montre la page telle qu'elle est
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
const NS = 'http://www.w3.org/2000/svg';
/** À la place d'une image que le dossier n'a pas. */
const ABSENTE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" viewBox="0 0 80 60" width="640" height="480"><path fill="none" stroke="#8fa0c0" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" d="M28 20h24v20H28zM28 36l7-7 6 6 4-4 7 6M24 44l32-28"/></svg>`)}`;
const lisse = (t) => t.replace(/[\u00a0\u202f]/g, ' ');

/** Les fichiers d'un dossier choisi sur l'ordinateur deviennent des adresses que la feuille peut lire. Rien n'est envoyé. */
export function fichiersLocaux(octets) {
  const adresses = new Map();
  const TYPES = { css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf' };
  const joindre = (page, adresse) => {
    if (!adresse || /^(?:[a-z]+:|\/\/|#)/i.test(adresse)) return null;
    let chemin;
    try { chemin = decodeURI(new URL(adresse, `https://dossier.invalid/${page}`).pathname.slice(1)); } catch { return null; }
    return octets(chemin) ? chemin : '';
  };
  const adresseDe = (chemin) => {
    if (adresses.has(chemin)) return adresses.get(chemin);
    adresses.set(chemin, ''); // un style qui s'appelle lui-même ne tourne pas en rond
    const contenu = octets(chemin);
    const debut = new TextDecoder().decode(contenu.slice(0, 200));
    const type = /<svg/i.test(debut) ? TYPES.svg : TYPES[chemin.split('.').pop().toLowerCase()] || 'application/octet-stream';
    const corps = type === TYPES.css ? styleLocal(new TextDecoder().decode(contenu), chemin) : contenu;
    adresses.set(chemin, URL.createObjectURL(new Blob([corps], { type })));
    return adresses.get(chemin);
  };
  /** Rend une adresse, '' si le fichier manque, ou null s'il n'est pas dans le dossier. */
  const resoudre = (page, adresse) => { const chemin = joindre(page, adresse); return chemin ? adresseDe(chemin) : chemin; };
  const styleLocal = (css, page) => css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (tout, _, a) => { const r = resoudre(page, a); return r === null ? tout : `url("${r}")`; });
  return { resoudre, styleLocal };
}

/** Ce que la page montre sans ses scripts : images différées, blocs qui attendaient d'apparaître. Rien d'actif ne reste. */
function preparer(html, url, local, sesPolices) {
  // La base du site relu est posée plus tard, dans la feuille : notre page à nous l'interdit.
  const [, declaree = ''] = /<base\b[^>]*?\bhref\s*=\s*["']?([^"'\s>]+)/i.exec(html) || [];
  const page = new DOMParser().parseFromString(html.replace(/<base\b[^>]*>/gi, ''), 'text/html');
  // Un style chargé en différé l'est ici tout de suite. Le reste de <noscript> ne se voit pas chez les visiteurs.
  for (const l of page.querySelectorAll('link[rel="preload" i][as="style" i]')) l.rel = 'stylesheet';
  for (const n of page.querySelectorAll('noscript')) n.replaceWith(...n.querySelectorAll('link[rel~="stylesheet" i], style'));
  for (const e of page.querySelectorAll('script, object, embed, template, meta[http-equiv], link:not([rel~="stylesheet" i]), audio, dialog')) e.remove();
  let base = local ? 'https://dossier.invalid/' : url;
  try { base = new URL(declaree, base).href; } catch { /* adresse illisible : celle de la page */ }
  for (const l of page.querySelectorAll('link')) {
    // Les polices de Google sont prises chez Bunny Fonts, en Europe et sans suivi : l'outil n'envoie personne chez Google.
    const demandee = l.getAttribute('href') || '';
    const href = sesPolices ? demandee : demandee.replace(/^(?:https?:)?\/\/fonts\.googleapis\.com\//i, 'https://fonts.bunny.net/');
    l.setAttribute('href', local?.resoudre(url, href) ?? href);
    if (l.media === 'print' && l.hasAttribute('onload')) l.media = 'all';
    if (!l.getAttribute('href')) l.remove();
  }
  if (local) for (const s of page.querySelectorAll('style')) s.textContent = local.styleLocal(s.textContent, url);
  for (const f of page.querySelectorAll('iframe, video:not([poster])')) {
    const d = page.createElement('div');
    for (const a of ['class', 'style', REPERE]) if (f.hasAttribute(a)) d.setAttribute(a, f.getAttribute(a));
    const [l, h] = ['width', 'height'].map((n) => f.getAttribute(n));
    d.style.cssText += `;background:#dbe1ee;max-width:100%;width:${/^\d+$/.test(l) ? `${l}px` : l || '300px'};height:${/^\d+$/.test(h) ? `${h}px` : h || '150px'}`;
    f.replaceWith(d);
  }
  for (const v of page.querySelectorAll('video')) { v.removeAttribute('src'); v.removeAttribute('autoplay'); v.replaceChildren(); }
  for (const i of page.querySelectorAll('img, source')) {
    const { src, lazySrc, original, srcset, lazySrcset } = i.dataset;
    if (src || lazySrc || original) i.setAttribute('src', src || lazySrc || original);
    if (srcset || lazySrcset) i.setAttribute('srcset', srcset || lazySrcset);
    i.removeAttribute('loading');
    i.setAttribute('referrerpolicy', 'no-referrer');
    if (i.tagName !== 'IMG') { if (local) i.remove(); continue; }
    // Un pixel de mesure n'est pas une image : il n'est pas appelé.
    if (/[?&/](?:tr|pixel|collect|beacon)\b/i.test(i.getAttribute('src') || '') || (i.getAttribute('width') === '1' && i.getAttribute('height') === '1')) { i.remove(); continue; }
    if (!local) continue;
    i.removeAttribute('srcset');
    const adresse = local.resoudre(url, i.getAttribute('src'));
    if (adresse) i.setAttribute('src', adresse);
    else if (adresse === '') { i.setAttribute('src', ABSENTE); i.style.cssText += ';background:#dbe1ee;object-fit:contain'; }
  }
  for (const e of page.querySelectorAll('[autofocus]')) e.removeAttribute('autofocus');
  const s = page.createElement('style');
  s.textContent = `*,*::before,*::after{animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important}
[data-aos],.wow,.elementor-invisible,.lazyload,.lazy,.lazyloading,[data-lazy-src],.rocket-lazyload{opacity:1!important;visibility:visible!important;transform:none!important}
html,body{scroll-behavior:auto!important;scroll-snap-type:none!important;overflow-x:hidden!important;overflow-y:visible!important}html{scrollbar-width:none!important}`;
  page.head.append(s);
  page.body.setAttribute('inert', '');
  return { page, base };
}

/** En ligne, une image introuvable laisse un cadre vide : le même dessin que pour un dossier, à la taille du cadre. Trop petite, elle reste comme la voit le visiteur. */
function remplacerAbsente(i) {
  if (i?.tagName !== 'IMG' || !i.complete || i.naturalWidth) return;
  const { width, height } = i.getBoundingClientRect();
  if (width < 60 || height < 45) return;
  i.style.cssText += `;width:${width}px;height:${height}px;background:#dbe1ee;object-fit:contain`;
  i.removeAttribute('srcset');
  i.src = ABSENTE;
}

/** Remet à leur place les blocs qui comptaient sur un script : texte transparent, écran d'attente, bandeau collé à la fenêtre. */
function apaiser(doc) {
  const vue = doc.defaultView;
  const ecran = vue.innerWidth * vue.innerHeight;
  const poser = (e, regles) => { for (const [nom, valeur] of Object.entries(regles)) e.style.setProperty(nom, valeur, 'important'); };
  for (const e of doc.body.querySelectorAll('*')) {
    const s = vue.getComputedStyle(e);
    if (s.position === 'sticky') poser(e, { position: 'relative', top: 'auto', bottom: 'auto' });
    else if (s.position === 'fixed') {
      const r = e.getBoundingClientRect();
      poser(e, r.width * r.height > ecran * 0.6 && Number(s.zIndex) > 0 ? { display: 'none' } : { position: 'absolute' });
    } else if (s.opacity === '0' && s.visibility === 'visible' && (s.position === 'static' || s.position === 'relative') && !e.matches('input, select, textarea')) poser(e, { opacity: '1', transform: 'none' });
  }
}

/** Les rectangles du passage écrit, un par ligne de texte, ou rien s'il ne se retrouve pas dans la balise. */
function lignesDe(doc, e, texte, precis) {
  const marcheur = doc.createTreeWalker(e, NodeFilter.SHOW_TEXT);
  const passage = texte.replace(/[ \t\r\n]+/g, ' ').trim();
  const cherche = lisse(passage);
  const { debut, longueur } = precis?.(passage) || { debut: 0, longueur: cherche.length };
  for (let n = marcheur.nextNode(); n; n = marcheur.nextNode()) {
    const i = lisse(n.data).indexOf(cherche);
    if (i < 0) continue;
    const plage = doc.createRange();
    plage.setStart(n, i + debut);
    plage.setEnd(n, i + debut + longueur);
    return [...plage.getClientRects()].filter((r) => r.width > 2 && r.height > 3).slice(0, 5);
  }
  return [];
}

/** Où la faute se voit dans la page : { x, y, l, h, lignes }. Rien si elle ne se voit pas. */
function placeDe(doc, { numero, texte }, precis) {
  const e = doc.querySelector(`[${REPERE}="${numero}"]`);
  if (!e) return null;
  const vue = doc.defaultView;
  for (let p = e; p && p !== doc.body; p = p.parentElement) { const s = vue.getComputedStyle(p); if (s.visibility === 'hidden' || s.opacity === '0' || s.display === 'none') return null; }
  const utile = (r) => r && r.width > 3 && r.height > 3 && r.right > 4 && r.left < vue.innerWidth - 4 && r.bottom + vue.scrollY > 0;
  const lignes = (texte ? lignesDe(doc, e, texte, precis) : []).filter(utile);
  let r = lignes[0];
  if (!r) r = [e, ...e.querySelectorAll('*')].map((x) => x.getBoundingClientRect()).find(utile); // un lien sans taille : son contenu en a une
  if (!r) return null;
  // Rogné par un bloc plus petit que lui : une image d'un carrousel, un menu replié.
  for (let p = e.parentElement; p && p !== doc.body; p = p.parentElement) {
    if (vue.getComputedStyle(p).overflow === 'visible') continue;
    const c = p.getBoundingClientRect();
    if (r.left >= c.right - 3 || r.right <= c.left + 3 || r.top >= c.bottom - 3 || r.bottom <= c.top + 3) return null;
  }
  const situer = (q) => { const x = Math.max(4, q.left); return { x, y: q.top + vue.scrollY, l: Math.min(q.right, vue.innerWidth - 4) - x, h: q.height }; };
  return { ...situer(r), numero, lignes: lignes.map(situer) };
}

/** Un trait de crayon autour d'un rectangle : un peu de travers, il dépasse un peu, jamais deux fois le même. */
export function cerner(l, h, graine = 1) {
  const d = (n) => (((graine * 37 + n * 53) % 11) - 5) * 0.5;
  const [x0, y0, x1, y1] = [-7 + d(1), -6 + d(2), l + 7 + d(3), h + 6 + d(4)];
  const c = Math.min(24, (y1 - y0) / 2.1, (x1 - x0) / 2.1);
  const w = x1 - x0;
  const pt = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${pt(x0 + c * 1.4, y0 + d(5))}C${pt(x0 + w * 0.4, y0 - 3 + d(6))} ${pt(x0 + w * 0.7, y0 + 3 + d(7))} ${pt(x1 - c, y0 + d(8))}Q${pt(x1 + 1, y0)} ${pt(x1 + d(9), y0 + c)}L${pt(x1 + d(1), y1 - c)}Q${pt(x1, y1 + 1)} ${pt(x1 - c, y1 + d(2))}C${pt(x0 + w * 0.6, y1 + 4 + d(3))} ${pt(x0 + w * 0.3, y1 - 3 + d(4))} ${pt(x0 + c, y1 + d(5))}Q${pt(x0 - 1, y1)} ${pt(x0 + d(6), y1 - c)}L${pt(x0 + d(7), y0 + c)}Q${pt(x0, y0 - 2)} ${pt(x0 + c * 1.9, y0 - 4 + d(8))}`;
}

/** Une vague sous un passage de texte, comme sur une copie. */
export function souligner(l, h, pas = 5.5) {
  return `M0 ${(h + pas / 2).toFixed(1)}${Array.from({ length: Math.max(2, Math.round(l / pas / 2)) }, (_, i) => `q${pas / 2} ${i % 2 ? pas * 0.7 : -pas * 0.7} ${pas} 0t${pas} 0`).join('')}`;
}

const CRAYON = `svg{position:absolute;overflow:visible;pointer-events:none}
path{fill:none;stroke:currentcolor;stroke-linecap:round;stroke-linejoin:round}.halo{stroke:#fff;opacity:.8}
.alerte{color:#d01f3a}.avertissement{color:#a86400}.info{color:#1b45a0}
circle{fill:currentcolor;stroke:#fff}text{font-family:system-ui,sans-serif;font-weight:700;fill:#fff;text-anchor:middle}
.actif{z-index:2}.pastille{z-index:3}.actif path{stroke-dasharray:1;animation:tracer .45s cubic-bezier(.5,0,.3,1) backwards}
svg,circle{transition:opacity .25s,transform .25s}circle,text{transform-box:fill-box;transform-origin:center}.pastille.actif{z-index:4}.pastille.actif circle{transform:scale(1.22)}.retrait{opacity:.38}
.fort path{stroke-width:var(--fort)}.fort .halo{stroke-width:var(--fort-halo)}
@keyframes tracer{from{stroke-dashoffset:1}}@media (prefers-reduced-motion:reduce){.actif path{animation:none}svg,circle{transition:none}}`;

/**
 * Affiche la page dans cadre (une iframe ouverte sur /feuille). fautes : [{ ligne, extrait, precis }], precis(texte) dit quel mot souligner.
 * Rend null si la page ne ressemble à rien sans ses scripts ou ses styles, sinon { places, hauteur, tracer, montrer } :
 * places() mesure où chaque faute se voit (null si elle ne se voit pas) ; tracer(marques, echelle) les dessine et rend le centre de chaque numéro.
 */
export async function ouvrirLaPage(cadre, { html, url, fautes, local, sesPolices, signal, bouge }) {
  const { html: annote, reperes } = reperer(html, fautes);
  const { page, base } = preparer(annote, url, local, sesPolices);
  const doc = cadre.contentDocument;
  const suivre = (e) => new Promise((ok) => { e.addEventListener('load', () => ok(true), { once: true }); e.addEventListener('error', () => ok(false), { once: true }); });
  const styles = [...page.querySelectorAll('link')].filter((l) => !l.disabled && cadre.contentWindow.matchMedia(l.media || 'all').matches).map(suivre);
  const images = [...page.images].filter((i) => i.getAttribute('src') || i.getAttribute('srcset')).map(suivre);
  const racine = doc.adoptNode(page.documentElement);
  const b = doc.createElement('base');
  b.href = base;
  racine.querySelector('head').prepend(b);
  doc.replaceChild(racine, doc.documentElement);
  const charges = await Promise.race([Promise.all(styles), pause(ATTENTE).then(() => null)]);
  if (signal?.aborted) return null;
  // Les styles ne sont pas venus : la page serait méconnaissable.
  if (styles.length && (charges || []).every((x) => !x) && !doc.querySelector('style')) return null;
  await Promise.race([Promise.all(images), pause(ATTENTE / 2)]);
  if (signal?.aborted) return null;
  reperes.forEach((r, i) => r && fautes[i].regle === 'images/fichier-absent' && remplacerAbsente(doc.querySelector(`[${REPERE}="${r.numero}"]`)));
  if ((doc.body.innerText || '').trim().length < 60) return null;
  apaiser(doc);
  Promise.all(images).then(() => !signal?.aborted && bouge?.()); // une image lente a pu pousser le texte

  const hote = doc.createElement('div');
  hote.style.cssText = 'all:initial!important;position:absolute!important;left:0!important;top:0!important;width:0!important;height:0!important;z-index:2147483647!important';
  const ombre = hote.attachShadow({ mode: 'open' });
  doc.documentElement.append(hote);
  let traits = [];
  let numeros = [];
  const creer = (nom, attributs) => { const e = doc.createElementNS(NS, nom); for (const [a, v] of Object.entries(attributs)) e.setAttribute(a, v); return e; };
  /** Le trait, sur un liseré blanc : le crayon se voit aussi sur une photo ou un fond sombre. */
  const passer = (s, trace, large) => s.append(creer('path', { ...trace, class: 'halo', pathLength: 1, 'stroke-width': large * 2.2 }), creer('path', { ...trace, pathLength: 1, 'stroke-width': large }));
  return {
    places: () => reperes.map((r, i) => r && placeDe(doc, r, fautes[i].precis)),
    hauteur: () => Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight),
    aller: (y) => cadre.contentWindow.scrollTo(0, y),
    /** marques : [{ place, niveau, numero }]. echelle : la page est montrée réduite, le crayon garde sa taille. Rend [{ x, y, r }], les centres des numéros. */
    tracer(marques, echelle) {
      const style = doc.createElement('style');
      style.textContent = CRAYON;
      const u = 1 / echelle;
      numeros = [];
      const centres = [];
      traits = marques.map(({ place: p, niveau, numero }, i) => {
        const [s, pastille] = ['', ' pastille'].map((sorte) => {
          const e = creer('svg', { class: niveau + sorte, width: p.l, height: p.h });
          e.style.left = `${p.x}px`;
          e.style.top = `${p.y}px`;
          return e;
        });
        const texte = p.lignes.length > 0;
        // Deux fautes au même endroit : un seul trait, et les numéros côte à côte.
        const avant = marques.slice(0, i).filter((m) => m.place.x === p.x && m.place.y === p.y && m.place.l === p.l).length;
        if (avant) s.setAttribute('data-suite', avant);
        else if (texte) for (const q of p.lignes) passer(s, { d: souligner(q.l, q.h, 5 * u), transform: `translate(${q.x - p.x} ${q.y - p.y})` }, 2.2 * u);
        else passer(s, { d: cerner(p.l, p.h, i + 1) }, 2.6 * u);
        const r = 11 * u;
        const cx = Math.min(p.l + (texte ? r * 0.9 : 6 * u), doc.defaultView.innerWidth - p.x - r - 2 * u) - avant * r * 2.25;
        const cy = Math.max((texte ? -7 : -3) * u, r + 2 * u - p.y); // au-dessus de la ligne : le mot suivant reste lisible
        pastille.append(creer('circle', { cx, cy, r, 'stroke-width': 2 * u }));
        const chiffre = creer('text', { x: cx, y: cy + 4.7 * u, 'font-size': 13 * u });
        chiffre.textContent = numero;
        pastille.append(chiffre);
        numeros.push(pastille);
        centres.push({ x: p.x + cx, y: p.y + cy, r });
        s.style.setProperty('--fort', `${3.6 * u}px`);
        s.style.setProperty('--fort-halo', `${7 * u}px`);
        return s;
      });
      ombre.replaceChildren(style, ...traits, ...numeros);
      return centres;
    },
    /** isoler : les autres traits s'effacent un peu, celui-ci s'appuie. */
    montrer(i, isoler) {
      // Un numéro posé à côté d'un autre n'a pas son propre trait : c'est celui du premier qui se redessine.
      const suite = Number(traits[i].getAttribute('data-suite') || 0);
      const sien = (j) => j === i || j === i - suite;
      traits.forEach((t, j) => { t.classList.toggle('actif', sien(j)); t.classList.toggle('fort', isoler && sien(j)); t.classList.toggle('retrait', isoler && !sien(j)); });
      numeros.forEach((n, j) => { n.classList.toggle('actif', isoler && j === i); n.classList.toggle('retrait', isoler && j !== i); });
    },
  };
}

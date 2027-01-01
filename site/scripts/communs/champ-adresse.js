// Le champ « adresse du site », commun à tous les outils : une adresse illisible est signalée sous le champ, sans rien charger ni faire défiler.
import { el } from './dom.js';
import { selon } from './langue.js';

const EXEMPLE = () => document.getElementById('url').placeholder;

/** Pourquoi cette adresse ne peut pas être lue, ou '' si elle se tient. */
export function fauteDAdresse(texte, exemple) {
  if (!texte) return selon(`Écrivez d’abord l’adresse du site, par exemple ${exemple}`, `Enter the address of the site first, for example ${exemple}`, `Escriba primero la dirección de la tienda, por ejemplo ${exemple}`, `Geben Sie zuerst die Adresse des Shops ein, zum Beispiel ${exemple}`);
  if (/^[^\s/@]+@[^\s/@]+$/.test(texte)) return selon(`C’est une adresse e-mail. Celle d’un site ressemble à ${exemple}`, `This is an e-mail address. A site address looks like ${exemple}`, `Es una dirección de correo. La de una tienda se parece a ${exemple}`, `Das ist eine E-Mail-Adresse. Die Adresse eines Shops sieht so aus: ${exemple}`);
  const adresse = /^[a-z][a-z0-9+.-]*:\/\//i.test(texte) ? texte : `https://${texte}`;
  const hote = /\s/.test(texte) || !URL.canParse(adresse) ? '' : new URL(adresse).hostname;
  return /^(?:[^.]+\.)+(?:xn--[a-z0-9-]+|[a-z]{2,})$/i.test(hote) ? '' : selon(`Cette adresse est incomplète. Elle ressemble à ${exemple}`, `This address is incomplete. It should look like ${exemple}`, `Esta dirección está incompleta. Debe parecerse a ${exemple}`, `Diese Adresse ist unvollständig. Sie sieht so aus: ${exemple}`);
}

/**
 * lancer(adresse) : ce que fait le bouton. Un lien partagé (?url=…) lance la lecture tout de suite, sauf si partage est faux.
 * Rend { signaler(message, conseil) }, pour dire au même endroit pourquoi un site n'a pas pu être lu.
 */
export function brancherAdresse(lancer, { partage = true } = {}) {
  const formulaire = document.getElementById('formulaire');
  const champ = document.getElementById('url');
  const rang = champ.closest('.rang');
  const mot = el('p', 'champ-erreur');
  mot.id = 'url-erreur';
  mot.hidden = true;
  mot.setAttribute('role', 'alert');
  rang.after(mot);

  const taire = () => {
    mot.hidden = true;
    mot.replaceChildren();
    rang.classList.remove('fautif');
    champ.removeAttribute('aria-invalid');
    champ.removeAttribute('aria-describedby');
  };
  const signaler = (message, conseil) => {
    mot.replaceChildren(message, conseil ? el('span', '', conseil) : '');
    mot.hidden = false;
    rang.classList.add('fautif');
    champ.setAttribute('aria-invalid', 'true');
    champ.setAttribute('aria-describedby', mot.id);
    champ.focus({ preventScroll: true });
    const { top, bottom } = rang.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) rang.scrollIntoView({ block: 'center' });
  };
  champ.addEventListener('input', taire);
  formulaire.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const adresse = champ.value.trim();
    const faute = fauteDAdresse(adresse, EXEMPLE());
    if (faute) { signaler(faute); return; }
    taire();
    lancer(adresse);
  });
  const partagee = partage && new URLSearchParams(location.search).get('url');
  if (partagee) { champ.value = partagee.slice(0, 2000); queueMicrotask(() => formulaire.dispatchEvent(new Event('submit', { cancelable: true }))); }
  return { signaler };
}

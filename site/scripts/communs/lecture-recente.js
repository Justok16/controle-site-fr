// Une même adresse demandée par plusieurs personnes n'est lue qu'une fois par le serveur (serveur/partage.js).
// Celui qui vient de corriger son site, lui, veut une lecture neuve : la deuxième demande d'une même page la réclame toujours.
import { SERVICE } from '../../../src/adresse.js';
import { accord, bouton, el, lireAuFilDeLEau } from './dom.js';
import { selon } from './langue.js';

const dejaLues = new Set();

/** Lit un site, un évènement à la fois. mode : ce que le serveur lit, voir api/site.js. */
export function lireLeSite(adresse, mode, recevoir, signal) {
  const cle = `${mode} ${adresse.trim().toLowerCase()}`;
  const demande = `${SERVICE}api/site?url=${encodeURIComponent(adresse)}${mode && `&mode=${mode}`}${dejaLues.has(cle) ? '&frais=1' : ''}`;
  return lireAuFilDeLEau(demande, (e) => {
    if (e.type === 'depart') dejaLues.add(cle);
    return recevoir(e);
  }, signal);
}

/** Dit qu'un rapport vient d'une lecture déjà faite, et propose d'en faire une neuve. Rien si elle vient d'avoir lieu. */
export function lectureRecente(age, relire) {
  if (!age) return '';
  const minutes = Math.round(age / 60);
  const quand = minutes < 1
    ? selon('il y a moins d’une minute', 'less than a minute ago', 'hace menos de un minuto', 'vor weniger als einer Minute')
    : selon(`il y a ${accord(minutes, 'minute', 'minutes')}`, `${accord(minutes, 'minute', 'minutes')} ago`, `hace ${accord(minutes, 'minuto', 'minutos')}`, `vor ${accord(minutes, 'Minute', 'Minuten')}`);
  return el('p', 'recente', selon(`Site lu ${quand}. Vous l’avez corrigé depuis ? `, `Read ${quand}. Changed something since? `, `Leída ${quand}. ¿Ha cambiado algo desde entonces? `, `Gelesen ${quand}. Seitdem etwas geändert? `), bouton(selon('Relire maintenant', 'Read it again now', 'Leer de nuevo ahora', 'Jetzt neu lesen'), relire, 'lien'));
}

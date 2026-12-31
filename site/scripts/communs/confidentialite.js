// Fabrique une politique de confidentialité (article 13 du RGPD) et la phrase à mettre sous chaque formulaire.
// Sans accès à la page : testé avec Node. Sources, lues le 31 décembre 2026 : exemples de mentions et référentiels de la CNIL
// (gestion commerciale, durées de conservation RH d'avril 2026), Service Public Entreprendre F24270 et F10029, aide de Google Analytics,
// avenant « responsables conjoints » de Meta, liste officielle du cadre UE - États-Unis (dataprivacyframework.gov/list).
const NBSP = '\u00a0';
const DERNIER = 'trois ans au plus après votre dernier contact';

/** Ce que fait le site. formulaire : le nom de son formulaire. droits : ce que la base légale ajoute au droit d'accès (opposition, portabilité, retrait du consentement). */
export const USAGES = {
  contact: { nom: 'Formulaire de contact ou de devis', formulaire: 'Contact ou devis', titre: 'Répondre à vos messages et à vos demandes de devis', donnees: 'nom, coordonnées et contenu du message', base: 'notre intérêt légitime à répondre aux personnes qui nous écrivent et, pour un devis, les démarches faites à votre demande avant un contrat', duree: `le temps de traiter votre demande, puis ${DERNIER}, pour la retrouver si vous revenez vers nous`, droits: ['opposition', 'portabilite'], phrase: (n) => `${n} utilise ces informations pour répondre à votre demande.` },
  rendezvous: { nom: 'Prise de rendez-vous', formulaire: 'Rendez-vous', titre: 'Organiser vos rendez-vous', donnees: 'nom, coordonnées, date et motif du rendez-vous', base: 'le contrat, ou les démarches faites à votre demande avant un contrat. Ensuite, notre intérêt légitime à vous retrouver si vous revenez vers nous', duree: `jusqu’au rendez-vous, puis ${DERNIER}`, droits: ['opposition', 'portabilite'], phrase: (n) => `${n} utilise ces informations pour organiser votre rendez-vous.` },
  clients: { nom: 'Clients, commandes et factures', formulaire: 'Commande', titre: 'Suivre nos clients, les commandes et les factures', donnees: 'identité, coordonnées, commandes, factures et paiements', base: 'l’exécution du contrat et, pour les documents que nous devons garder, une obligation légale', duree: `le temps de la relation commerciale. La loi nous demande ensuite de garder les contrats et les échanges commerciaux cinq ans, les factures dix ans, et les contrats en ligne de 120${NBSP}€ ou plus dix ans`, droits: ['portabilite'], garder: true, phrase: (n) => `${n} utilise ces informations pour traiter votre commande.` },
  compte: { nom: 'Compte client en ligne', formulaire: 'Création de compte', titre: 'Gérer votre compte en ligne', donnees: 'identifiant, adresse e-mail et historique des commandes', base: 'l’exécution du contrat', duree: 'jusqu’à la suppression de votre compte, ou après deux ans sans connexion', droits: ['portabilite'], phrase: (n) => `${n} utilise ces informations pour créer et gérer votre compte.` },
  lettre: { nom: 'Lettre d’information', formulaire: 'Lettre d’information', titre: 'Envoyer notre lettre d’information', donnees: 'adresse e-mail', base: 'votre consentement. Vous pouvez le retirer à tout moment, avec le lien de désinscription présent dans chaque envoi', duree: `jusqu’à votre désinscription, ou ${DERNIER}`, droits: ['portabilite', 'retrait'], cocher: true, phrase: (n) => `J’accepte de recevoir la lettre d’information de ${n}. Je peux me désinscrire à tout moment avec le lien présent dans chaque envoi.` },
  candidatures: { nom: 'Candidatures', formulaire: 'Candidature', titre: 'Étudier les candidatures', donnees: 'CV, lettre et coordonnées', base: 'les démarches faites à votre demande avant un contrat, et notre intérêt légitime à recruter', duree: `le temps du recrutement. Si votre profil nous intéresse, nous le gardons deux ans au plus après notre dernier contact${NBSP}: un simple message suffit pour refuser, sans vous justifier. Pour pouvoir nous défendre en cas de plainte pour discrimination, les éléments utiles sont archivés cinq ans au plus après la fin du recrutement`, droits: ['opposition', 'portabilite'], phrase: (n) => `${n} utilise ces informations pour étudier votre candidature. Sauf refus de votre part, nous pouvons la garder deux ans pour un autre poste.` },
};

/** La mesure de fréquentation : dispensée de consentement selon les conditions de la CNIL, ou soumise à l'accord du visiteur. champs : ce qu'il faut demander en plus. */
export const MESURES = {
  dispensee: { nom: 'Oui, outil dispensé d’accord', donnees: 'pages vues, provenance et type d’appareil', base: 'notre intérêt légitime à connaître la fréquentation du site. Nous n’en tirons que des statistiques anonymes, pour notre seul usage', duree: 'treize mois au plus pour les cookies, vingt-cinq mois au plus pour les données', droits: ['opposition'], champs: ['outil', 'outil-transfert'] },
  google: { nom: 'Oui, avec Google Analytics', donnees: 'pages vues, provenance, type d’appareil et identifiant enregistré dans un cookie', base: 'votre consentement, demandé avant toute mesure', duree: 'après votre dernière visite, deux ans au plus pour les cookies et quatorze mois au plus pour les données liées à votre navigateur', droits: ['retrait', 'portabilite'], accord: 'Google Analytics' },
  accord: { nom: 'Oui, autre outil avec accord', donnees: 'pages vues, provenance, type d’appareil et identifiant enregistré dans un cookie', base: 'votre consentement, demandé avant toute mesure', droits: ['retrait', 'portabilite'], accord: 'la mesure d’audience', champs: ['outil', 'duree-outil', 'outil-transfert'] },
};

/** Les services tiers. usa : inscrit au cadre UE - États-Unis (liste officielle, lue le 31 décembre 2026 ; Mailchimp y figure sous Intuit). contenu : ce que le service affiche ou fait dans la page. usage : ce qu'il faut avoir coché aussi, pour dire à quoi il sert. garanties : ce qui autorise un envoi hors de l'Union, quand ce n'est pas ce cadre. */
export const SERVICES = {
  maps: { nom: 'Google Maps', societe: 'Google', role: 'pour afficher une carte', contenu: 'afficher une carte', cookies: 'google', accord: 'Google Maps', usa: true },
  youtube: { nom: 'YouTube', societe: 'Google', role: 'pour afficher des vidéos YouTube', contenu: 'afficher des vidéos', cookies: 'google', accord: 'YouTube', usa: true },
  recaptcha: { nom: 'reCAPTCHA', societe: 'Google', role: 'pour bloquer les robots', contenu: 'bloquer les robots', cookies: 'google', accord: 'reCAPTCHA', usa: true },
  meta: { nom: 'Pixel Facebook', societe: 'Meta', role: 'pour mesurer nos publicités', accord: 'Meta', usa: true },
  stripe: { nom: 'Stripe', societe: 'Stripe', role: 'pour le paiement. C’est Stripe qui reçoit le numéro de votre carte bancaire, pas nous', usa: true, usage: 'clients' },
  paypal: { nom: 'PayPal', societe: 'PayPal', role: 'pour le paiement. PayPal traite vos données sous sa propre responsabilité', usage: 'clients' },
  calendly: { nom: 'Calendly, par un lien', societe: 'Calendly', role: 'pour la prise de rendez-vous', usa: true, usage: 'rendezvous' },
  agenda: { nom: 'Calendly, dans la page', societe: 'Calendly', role: 'pour la prise de rendez-vous', contenu: 'afficher l’agenda des rendez-vous', cookies: 'calendly', accord: 'Calendly', usa: true, usage: 'rendezvous' },
  brevo: { nom: 'Brevo', societe: 'Brevo', role: 'pour l’envoi de notre lettre d’information', usage: 'lettre', garanties: 'Brevo peut faire traiter des données aux États-Unis et en Inde, par ses prestataires ou une société de son groupe, selon le cadre UE - États-Unis ou les clauses types de la Commission européenne.' },
  mailchimp: { nom: 'Mailchimp', societe: 'Mailchimp', role: 'pour l’envoi de notre lettre d’information', usa: true, usage: 'lettre' },
  comptable: { nom: 'Expert-comptable', societe: 'Notre expert-comptable', role: 'pour les factures', usage: 'clients' },
};
const COOKIES = {
  google: { texte: 'policies.google.com/technologies/cookies', lien: 'https://policies.google.com/technologies/cookies?hl=fr' },
  calendly: { texte: 'calendly.com/legal/privacy-notice', lien: 'https://calendly.com/legal/privacy-notice' },
};
const COOKIES_META = { texte: 'facebook.com/privacy/policies/cookies', lien: 'https://www.facebook.com/privacy/policies/cookies/' };
const VIE_PRIVEE_META = { texte: 'facebook.com/about/privacy', lien: 'https://www.facebook.com/about/privacy' };

/** Où arrivent les e-mails du site. Google et Microsoft sont inscrits au cadre UE - États-Unis (liste officielle, lue le 31 décembre 2026). */
export const MESSAGERIES = {
  google: { nom: 'Gmail ou Google Workspace', societe: 'Google', usa: true },
  microsoft: { nom: 'Outlook ou Microsoft 365', societe: 'Microsoft', usa: true },
  europe: { nom: 'Autre service européen' },
  autre: { nom: 'Autre, hors d’Europe', champs: ['messagerie-nom', 'messagerie-transfert'] },
};

/** Où une société traite les données, quand l'outil ne la connaît pas. « europe » n'a rien à dire de plus. */
export const LIEUX = {
  europe: 'Dans l’Union européenne',
  reconnu: 'Suisse ou pays reconnu',
  cadre: 'États-Unis, selon le cadre',
  clauses: 'Avec les clauses types',
};

/** Ce qui autorise une société à traiter des données hors de l'Union européenne : le champ « transfert » de hebergeurs.json, ou une clé de LIEUX. */
const SUFFISANTE = 'la Commission européenne reconnaît la protection des données comme suffisante';
export const TRANSFERTS = {
  suisse: (qui) => `${qui} est établi en Suisse, pays dont ${SUFFISANTE}.`,
  israel: (qui) => `${qui} est établi en Israël, pays dont ${SUFFISANTE}.`,
  reconnu: (qui) => `${qui} peut traiter des données dans un pays dont ${SUFFISANTE}.`,
  // Shopify, avenant du 7 juillet 2026 : règles internes (« BCR ») entre ses sociétés, clauses types pour le reste.
  internes: (qui) => `${qui} peut traiter des données au Canada, aux États-Unis et dans d’autres pays, selon ses règles internes approuvées par les autorités européennes de protection des données et, pour ses prestataires, selon les clauses types de la Commission européenne.`,
  clauses: (qui) => `${qui} peut traiter des données hors de l’Union européenne, selon les clauses types de la Commission européenne.`,
};
/** Ces garanties-là sont des contrats : la personne peut en demander une copie (article 13, paragraphe 1, f). */
const COPIABLES = ['internes', 'clauses'];
const CLAUSES = { texte: 'eur-lex.europa.eu/eli/dec_impl/2021/914/oj/fra', lien: 'https://eur-lex.europa.eu/eli/dec_impl/2021/914/oj/fra' };
const dit = (quoi, ...texte) => [{ texte: quoi, fort: true }, `${NBSP}: `, ...texte, '.'];
const enumerer = (mots, et = 'et') => (mots.length > 1 ? `${mots.slice(0, -1).join(', ')} ${et} ${mots.at(-1)}` : mots[0] || '');
const majuscule = (t) => t[0].toUpperCase() + t.slice(1);

/**
 * champs : { nom, adresse, courriel, telephone, page, hebergeur, transfert, groupe, usages: [], mesure: '' | clé de MESURES, outil, 'duree-outil', 'outil-transfert', messagerie: clé de MESSAGERIES, 'messagerie-nom', 'messagerie-transfert', services: [], jour }
 * transfert : 'europe', 'cadre' (inscrit au cadre UE - États-Unis), 'israel cadre', ou une clé de TRANSFERTS ; vide : la question reste posée. groupe : le nom à donner, s'il diffère de la société.
 * Rend { parties: [[titre, blocs]], phrases, manques }. Un bloc : { p: ligne }, { h: sous-titre } ou { liste: [ligne] } ; une ligne : un texte, ou un tableau de textes et de { texte, lien, fort }.
 */
export function confidentialite(champs) {
  const val = (c) => (champs[c] || '').trim().replace(/\s+/g, ' ');
  const manques = [];
  const ou = (c, quoi) => val(c) || (manques.push(quoi), `[${quoi}]`);
  const nom = ou('nom', 'nom de l’entreprise');
  const usages = Object.keys(USAGES).filter((u) => champs.usages?.includes(u)).map((u) => USAGES[u]);
  const services = Object.keys(SERVICES).filter((s) => champs.services?.includes(s)).map((s) => SERVICES[s]);
  const mesure = MESURES[champs.mesure];
  const courriel = ou('courriel', 'e-mail');
  const ecrire = { texte: courriel, lien: val('courriel') && `mailto:${val('courriel')}` };
  const messagerie = MESSAGERIES[champs.messagerie];
  const meta = services.includes(SERVICES.meta);
  const parties = [];

  parties.push(['', [{ p: `Cette page explique quelles données ${nom} recueille sur ce site, pourquoi, combien de temps elles sont gardées et comment exercer vos droits.` }]]);
  parties.push(['Qui est responsable de vos données', [{ p: `${nom}, ${ou('adresse', 'adresse')}.` }, { p: ['Pour toute question sur vos données', `${NBSP}: `, ecrire, val('telephone') ? `, ${val('telephone')}.` : '.'] }]]);

  const faire = usages.length ? [{ p: 'Dans nos formulaires, les champs obligatoires sont signalés. Sans eux, nous ne pouvons pas traiter votre demande.' }] : [];
  faire.push(...usages.flatMap((u) => [{ h: u.titre }, { liste: [dit('Données', u.donnees), dit('Base légale', u.base), dit('Durée', u.duree)] }]));
  if (mesure) {
    faire.push({ h: 'Mesurer la fréquentation du site' }, { liste: [
      ...(mesure.champs ? [dit('Outil', ou('outil', 'nom de l’outil de mesure'))] : []),
      dit('Données', mesure.donnees), dit('Base légale', mesure.base), dit('Durée', mesure.duree || ou('duree-outil', 'durée des cookies et des données')),
    ] });
  }
  for (const [cle, page] of Object.entries(COOKIES)) {
    const montres = services.filter((s) => s.cookies === cle);
    if (montres.length) faire.push({ h: majuscule(enumerer(montres.map((s) => s.contenu))) }, { liste: [dit('Données', 'adresse IP, pages vues et identifiants de cookies'), dit('Base légale', 'votre consentement, demandé avant tout chargement'), dit('Durée', `nous ne gardons pas ces données. ${montres[0].societe} explique ses cookies sur `, page)] });
  }
  if (meta) {
    faire.push({ h: 'Mesurer nos publicités' }, { liste: [dit('Données', 'pages vues, actions sur le site, adresse IP et identifiants de cookies'), dit('Base légale', 'votre consentement, demandé avant toute mesure'), dit('Durée', 'Meta fixe la durée de ses cookies, sur ', COOKIES_META)] },
      { p: ['Meta Platforms Ireland est responsable avec nous de la collecte de ces données et de leur envoi à Meta. Nous avons réparti nos rôles dans un accord', `${NBSP}: nous vous informons, et Meta répond aux demandes sur les données qu’elle garde. Ses coordonnées, ses bases légales et la façon d’exercer vos droits auprès d’elle sont sur `, VIE_PRIVEE_META, '.'] });
  }
  if (!faire.length) { manques.push('ce que fait votre site'); faire.push({ p: '[ce que fait votre site]' }); }
  parties.push(['Ce que nous faisons de vos données', faire]);

  // Un service sans l'usage qui va avec : la page dirait qui reçoit les données, sans dire pourquoi.
  for (const cle of new Set(services.map((s) => s.usage).filter((u) => u && !usages.includes(USAGES[u])))) manques.push(`l’usage «${NBSP}${USAGES[cle].nom}${NBSP}», qui va avec ${enumerer([...new Set(services.filter((s) => s.usage === cle).map((s) => s.nom.split(',')[0]))])}`);
  if (usages.length && !messagerie) manques.push('où arrivent vos e-mails');

  // Deux services de la même société font une seule ligne : « Google, pour afficher une carte et pour afficher des vidéos YouTube ».
  const parSociete = new Map();
  if (champs.mesure === 'google') parSociete.set('Google', ['pour mesurer la fréquentation du site']);
  const parLeCourrier = messagerie && (messagerie.societe || (messagerie.champs && ou('messagerie-nom', 'nom du service de messagerie')));
  if (parLeCourrier) parSociete.set(parLeCourrier, [...(parSociete.get(parLeCourrier) || []), 'pour nos e-mails']);
  for (const s of services) parSociete.set(s.societe, [...new Set([...(parSociete.get(s.societe) || []), s.role])]);
  const hebergeur = ou('hebergeur', 'hébergeur');
  parties.push(['Qui reçoit vos données', [
    { p: `Vos données sont destinées à ${nom}. Les autres destinataires sont${NBSP}:` },
    { liste: [`${hebergeur}, qui héberge le site.`, `Les prestataires qui s’occupent de notre site${parLeCourrier ? '' : ' et de notre messagerie'}.`, ...(mesure?.champs ? [`${val('outil') || 'Notre outil de mesure'}, pour mesurer la fréquentation du site.`] : []), ...[...parSociete].map(([societe, roles]) => `${societe}, ${enumerer(roles)}.`)] },
  ]]);

  // Hors de l'Union européenne : chaque société, et ce qui l'autorise. L'inscription au cadre UE - États-Unis se dit une fois pour toutes.
  const usa = new Set();
  const dehors = [];
  let copiable = false;
  const situer = (qui, lieu) => {
    for (const r of lieu.split(' ')) {
      if (r === 'cadre') usa.add(qui);
      else if (TRANSFERTS[r]) dehors.push({ p: TRANSFERTS[r](qui) });
      if (COPIABLES.includes(r)) copiable = true;
    }
  };
  if (val('hebergeur')) situer(val('groupe') || hebergeur, ou('transfert', 'où votre hébergeur traite les données'));
  if (mesure?.champs) situer(val('outil') || 'Notre outil de mesure', ou('outil-transfert', 'où votre outil de mesure traite les données'));
  if (champs.mesure === 'google') usa.add('Google');
  if (messagerie?.champs) situer(parLeCourrier, ou('messagerie-transfert', 'où votre messagerie traite les données'));
  if (messagerie?.usa) usa.add(messagerie.societe);
  for (const s of services) {
    if (s.usa) usa.add(s.societe);
    if (s.garanties) { dehors.push({ p: s.garanties }); copiable = true; }
  }
  if (usa.size) dehors.push({ p: `${enumerer([...usa])} ${usa.size > 1 ? 'peuvent' : 'peut'} traiter des données aux États-Unis. ${usa.size > 1 ? 'Ces entreprises sont inscrites' : 'Cette entreprise est inscrite'} au cadre de protection des données UE - États-Unis, que la Commission européenne reconnaît comme suffisant depuis le 10${NBSP}juillet 2023.` });
  if (copiable) dehors.push({ p: ['Vous pouvez nous demander une copie de ces garanties. Le modèle des clauses types est sur ', CLAUSES, '.'] });
  if (dehors.length) parties.push(['Données traitées hors de l’Union européenne', dehors]);

  const accords = [...new Set([...(mesure?.accord ? [mesure.accord] : []), ...services.flatMap((s) => (s.accord ? [s.accord] : []))])];
  if (accords.length) parties.push(['Cookies', [{ p: `Ces services ne sont chargés qu’avec votre accord, cookies compris${NBSP}: ${enumerer(accords)}. Vous pouvez refuser aussi simplement qu’accepter, et changer d’avis à tout moment avec le lien «${NBSP}Gérer les cookies${NBSP}» en bas de page.` }]]);

  const droits = new Set([...usages, ...(mesure ? [mesure] : []), ...(accords.length ? [{ droits: ['retrait', 'portabilite'] }] : [])].flatMap((u) => u.droits));
  const liste = ['consulter les données que nous avons sur vous', `les faire corriger ou effacer${usages.some((u) => u.garder) ? ', sauf celles que la loi nous oblige à garder' : ''}`, 'limiter leur utilisation'];
  if (droits.has('portabilite')) liste.push('récupérer celles que vous nous avez données, dans un format réutilisable');
  if (droits.has('retrait')) liste.push('retirer votre consentement à tout moment');
  parties.push(['Vos droits', [
    { p: `Vous pouvez${NBSP}:` }, { liste: liste.map((l, i) => `${l}${i === liste.length - 1 ? '.' : `${NBSP};`}`) },
    // Article 21, paragraphe 4 : l'opposition se présente à part, clairement.
    ...(droits.has('opposition') ? [{ p: [{ texte: 'Vous pouvez aussi vous opposer', fort: true }, ', à tout moment, à l’utilisation de vos données quand elle repose sur notre intérêt légitime, pour une raison liée à votre situation.'] }] : []),
    { p: ['Écrivez-nous à ', ecrire, '. Nous répondons dans un délai d’un mois.'] },
    { p: ['Si vous estimez, après nous avoir contactés, que vos droits ne sont pas respectés, vous pouvez adresser une réclamation à la CNIL', `${NBSP}: `, { texte: 'cnil.fr/fr/plaintes', lien: 'https://www.cnil.fr/fr/plaintes' }, ', ou par courrier au 3 place de Fontenoy, 75007 Paris.'] },
    ...(val('jour') ? [{ p: `Page mise à jour le ${val('jour')}.` }] : []),
  ]]);

  return { parties, phrases: phrases({ nom, usages: champs.usages, page: champs.page }), manques: [...new Set(manques)] };
}

/** Le premier niveau d'information, sous le formulaire : qui, pourquoi, et où sont les droits (exemple n° 2 de la CNIL). */
export function phrases({ nom, usages = [], page = '' }) {
  const lien = { texte: 'politique de confidentialité', lien: page.trim() || '/politique-de-confidentialite' };
  return Object.entries(USAGES).filter(([cle]) => usages.includes(cle)).map(([cle, u]) => ({
    cle, pour: u.formulaire, cocher: Boolean(u.cocher),
    ligne: u.cocher ? [`${u.phrase(nom)} En savoir plus${NBSP}: `, lien, '.'] : [`${u.phrase(nom)} Pour en savoir plus et exercer vos droits${NBSP}: `, lien, '.'],
  }));
}

const html = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\u00a0/g, '&nbsp;');
const morceaux = (ligne) => (Array.isArray(ligne) ? ligne : [ligne]);
export const ligneTexte = (ligne) => morceaux(ligne).map((m) => m.texte ?? m).join('');
export const ligneHtml = (ligne) => morceaux(ligne).map((m) => (m.texte === undefined ? html(m) : m.fort ? `<strong>${html(m.texte)}</strong>` : m.lien ? `<a href="${html(m.lien)}">${html(m.texte)}</a>` : html(m.texte))).join('');
export const phraseHtml = (p) => (p.cocher ? `<label><input type="checkbox" name="${p.cle}"> ${ligneHtml(p.ligne)}</label>\n` : `<p>${ligneHtml(p.ligne)}</p>\n`);
export const enHtml = ({ parties }) => `<h1>Politique de confidentialité</h1>\n${parties.map(([titre, blocs]) => `${titre ? `<h2>${html(titre)}</h2>\n` : ''}${blocs.map((b) => (b.h ? `<h3>${html(b.h)}</h3>` : b.liste ? `<ul>\n${b.liste.map((l) => `  <li>${ligneHtml(l)}</li>`).join('\n')}\n</ul>` : `<p>${ligneHtml(b.p)}</p>`)).join('\n')}`).join('\n')}\n`;
export const enTexte = ({ parties }) => `Politique de confidentialité\n\n${parties.map(([titre, blocs]) => `${titre ? `${titre}\n` : ''}${blocs.map((b, i) => (b.h ? `${i ? '\n' : ''}${b.h}` : b.liste ? b.liste.map((l) => `- ${ligneTexte(l)}`).join('\n') : ligneTexte(b.p))).join('\n')}`).join('\n\n')}\n`;

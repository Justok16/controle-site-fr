// Relit une page déjà en ligne : la page, le robots.txt du site, puis la page de mentions légales.
// Commun au navigateur (accueil.js) et au serveur MCP (serveur/mcp.js) : les deux rendent le même rapport.

/** Ce qui a été vérifié, et ce qui ne peut pas l'être avec une seule adresse. */
function resume(liens) {
  if (liens && !liens.trouvees) return '';
  if (!liens?.verifiees) return 'Les liens de la page n’ont pas pu être vérifiés.';
  const reste = liens.trouvees > liens.verifiees ? ` sur ${liens.trouvees}` : '';
  return `${liens.verifiees} ${liens.verifiees > 1 ? 'liens et fichiers vérifiés' : 'lien ou fichier vérifié'}${reste}.`;
}

/**
 * lirePage : (adresse) => Promise<{ url, html, robots }>
 * moteur : { controlerTexte, controlerMentions, lienMentions, parleDeMentions, robotsBloqueTout }
 * verifierLiens : (page) => Promise<{ problemes, verifiees, trouvees }>
 * Rend { url, titre, problemes, total, note, sources }, où sources associe chaque fichier relu à son texte.
 */
export async function relirePageEnLigne(adresse, lirePage, moteur, verifierLiens) {
  const page = await lirePage(adresse);
  // Pendant ce temps, le reste avance ; un échec ici n'empêche jamais le rapport.
  const liens = verifierLiens(page).catch(() => null);
  const problemes = moteur.controlerTexte(page.html, { fichier: page.url }).problemes.map((p) => ({ ...p, fichier: page.url }));
  const sources = { [page.url]: page.html };

  const ligne = page.robots ? moteur.robotsBloqueTout(page.robots) : 0;
  if (ligne) {
    sources['robots.txt'] = page.robots;
    problemes.push({ fichier: 'robots.txt', regle: 'referencement/robots-bloque-tout', niveau: 'alerte', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /' });
  }

  let note = 'Une seule page relue.';
  const mentions = moteur.lienMentions(page.html, page.url);
  const memePage = mentions && mentions.split('#')[0] === page.url.split('#')[0];
  if (!mentions) {
    problemes.push(...moteur.controlerMentions(page.html, null).filter((p) => p.regle === 'legal/mentions-legales').map((p) => ({ ...p, fichier: page.url, message: 'Aucun lien « Mentions légales » dans le code de cette page. Un menu ajouté par un script peut échapper à l’outil.' })));
  } else if (memePage) {
    problemes.push(...moteur.controlerMentions(page.html, page.html).map((p) => ({ ...p, fichier: page.url })));
  } else {
    try {
      const legale = await lirePage(mentions);
      if (moteur.parleDeMentions(legale.html, legale.url)) {
        sources[legale.url] = legale.html;
        problemes.push(...moteur.controlerMentions(page.html, legale.html).map((p) => ({ ...p, fichier: legale.url })));
        note = `Mentions légales relues aussi. ${note}`;
      } else note = `Le lien « Mentions légales » mène à une page qui n’y ressemble pas : ${legale.url.replace(/^https?:\/\//, '')}. ${note}`;
    } catch (e) {
      note = `La page de mentions légales n’a pas pu être lue (${e.message.replace(/\.$/, '').toLowerCase()}). ${note}`;
    }
  }

  const vus = await liens;
  if (vus) problemes.push(...vus.problemes.map((p) => ({ ...p, fichier: page.url })));
  note = `${resume(vus)} ${note}`.trim();

  const total = { alerte: 0, avertissement: 0, info: 0 };
  for (const p of problemes) total[p.niveau]++;
  return { url: page.url, titre: page.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), problemes, total, note, sources };
}

/** À gravité égale, ce qui coupe le site de ses visiteurs, puis ce qu'un client voit ou compose, passe avant le reste. */
const URGENTES = ['referencement/robots-bloque-tout', 'en-ligne/https-absent', 'page/telephone', 'brouillon/texte-oublie', 'liens/telephone', 'liens/courriel', 'legal/numero-invalide', 'liens/page-introuvable'];
const urgence = (regle) => (URGENTES.indexOf(regle) + 1 || URGENTES.length + 1);

/** Regroupe les problèmes par règle : les plus graves d'abord, puis les plus urgents, puis les plus fréquents. */
export function regrouper(problemes) {
  const groupes = new Map();
  for (const p of problemes) {
    if (!groupes.has(p.regle)) groupes.set(p.regle, { regle: p.regle, niveau: p.niveau, liste: [] });
    groupes.get(p.regle).liste.push(p);
  }
  const rang = { alerte: 0, avertissement: 1, info: 2 };
  return [...groupes.values()].sort((a, b) => rang[a.niveau] - rang[b.niveau] || urgence(a.regle) - urgence(b.regle) || b.liste.length - a.liste.length);
}

const accord = (n, un, plusieurs) => `${n}\u00a0${n > 1 ? plusieurs : un}`;
/** La phrase du haut du rapport. Un site déjà en ligne ne se corrige pas « avant la mise en ligne ». */
export function verdict(total, enLigne = false, quoi = 'ce site') {
  if (total.alerte) return `${accord(total.alerte, 'alerte à corriger', 'alertes à corriger')} ${enLigne ? `sur ${quoi}` : 'avant la mise en ligne'}`;
  if (total.avertissement) return `Aucune alerte, ${accord(total.avertissement, 'point', 'points')} à vérifier`;
  return enLigne ? `Aucune alerte sur ${quoi}` : 'Aucune alerte : le site peut être mis en ligne';
}

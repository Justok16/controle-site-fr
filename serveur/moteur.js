// Le moteur de contrôle côté serveur, avec les mêmes fonctions que la version du navigateur (site/scripts/entree.js).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { controlerDossier, controlerHtml, compter } from '../src/index.js';
import { robotsBloqueTout } from '../src/regles/referencement.js';
import { lienMentions, parleDeMentions, seulementLegal } from '../site/scripts/communs/lien-mentions.js';
import { resumer } from '../site/scripts/communs/resumer.js';
import { sansRetractation } from '../site/scripts/communs/retractation.js';

function controlerTexte(html, options = {}) {
  const problemes = controlerHtml(html, options);
  return { pages: ['page.html'], problemes, total: compter(problemes) };
}

/** Les règles légales comparent deux pages : elles sont posées dans un dossier temporaire, effacé aussitôt. */
function controlerMentions(accueil, html) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'csf-'));
  try {
    fs.writeFileSync(path.join(dossier, 'index.html'), accueil);
    if (html !== null) fs.writeFileSync(path.join(dossier, 'mentions-legales.html'), html);
    return seulementLegal(controlerDossier(dossier).problemes, html === null);
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}

export const moteur = { controlerTexte, controlerMentions, lienMentions, parleDeMentions, robotsBloqueTout, resumer, sansRetractation };

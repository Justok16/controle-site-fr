import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { controlerDossier, controlerLiensExternes, listerLiensExternes, rapportSarif } from '../src/index.js';
import { lirePage } from '../src/page.js';

const ici = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(ici, '..', 'bin', 'controle-site-fr.js');
const page = (corps) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Titre</title><meta name="description" content="Description."></head><body><h1>Titre</h1>${corps}</body></html>`;

function site(fichiers) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'controle-ext-'));
  for (const [nom, contenu] of Object.entries(fichiers)) fs.writeFileSync(path.join(dossier, nom), contenu);
  return dossier;
}

/** Petit serveur local : /ok → 200, /disparu → 404, /panne → 503, /sans-head → 405 en HEAD et 200 en GET, /lent → jamais de réponse. */
function serveur() {
  const requetes = [];
  const srv = http.createServer((req, res) => {
    requetes.push(`${req.method} ${req.url}`);
    if (req.url === '/lent') return;
    const codes = { '/ok': 200, '/disparu': 404, '/panne': 503, '/protege': 403 };
    if (req.url === '/sans-head') res.writeHead(req.method === 'HEAD' ? 405 : 200);
    else res.writeHead(codes[req.url] ?? 404);
    res.end('x');
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve({ srv, base: `http://127.0.0.1:${srv.address().port}`, requetes })));
}

test('externes : liste des adresses http(s), sans doublon ni ancre', () => {
  const p = lirePage(page('<a href="https://exemple.fr/a#x">a</a><a href="https://exemple.fr/a">a</a><a href="/local">l</a><a href="mailto:a@b.fr">m</a><img src="//cdn.exemple.fr/i.png" alt="i">'), 'index.html');
  const liens = listerLiensExternes([p]);
  assert.deepEqual([...liens.keys()], ['https://exemple.fr/a', 'https://cdn.exemple.fr/i.png']);
  assert.equal(liens.get('https://exemple.fr/a').length, 2);
});

test('externes : 404 en alerte, 503 en avertissement, 403 et HEAD refusé acceptés, délai dépassé signalé', async () => {
  const { srv, base, requetes } = await serveur();
  try {
    const dossier = site({
      'index.html': page(`<a href="${base}/ok">a</a><a href="${base}/disparu">b</a><a href="${base}/panne">c</a><a href="${base}/sans-head">d</a><a href="${base}/protege">e</a><a href="${base}/lent">f</a><a href="${base}/ok">g</a>`),
    });
    const resultat = await controlerLiensExternes(controlerDossier(dossier, { ignorer: ['legal', 'referencement', 'liens/http'] }), { delai: 500 });
    const vus = resultat.problemes.map((p) => `${p.regle} ${p.niveau} ${p.extrait.replace(base, '')}`);
    assert.deepEqual(vus.sort(), [
      'liens/externe-erreur avertissement /panne',
      'liens/externe-injoignable avertissement /lent',
      'liens/externe-introuvable alerte /disparu',
    ]);
    assert.equal(resultat.total.alerte, 1);
    assert.deepEqual(resultat.externes, { adresses: 6, cassees: 3 });
    assert.equal(requetes.filter((r) => r === 'HEAD /ok').length, 1, 'chaque adresse n’est testée qu’une fois');
    assert.ok(requetes.includes('GET /sans-head'), 'GET après un HEAD refusé');
  } finally {
    srv.closeAllConnections?.();
    srv.close();
  }
});

test('externes : règles ignorées et domaines exclus', async () => {
  const appels = [];
  const verifier = async (adresse) => {
    appels.push(adresse);
    return { code: 404 };
  };
  const dossier = site({ 'index.html': page('<a href="https://www.linkedin.com/in/x">a</a><a href="https://atelier-durand.fr/x">b</a>') });
  const base = controlerDossier(dossier, { ignorer: ['legal', 'referencement'] });
  const r1 = await controlerLiensExternes(base, { verifier, externesIgnores: ['linkedin.com'] });
  assert.deepEqual(appels, ['https://atelier-durand.fr/x']);
  assert.equal(r1.total.alerte, 1);
  const r2 = await controlerLiensExternes(base, { verifier, ignorer: ['liens/externe-introuvable'] });
  assert.equal(r2.total.alerte, 0);
});

test('SARIF 2.1.0 : règles, niveaux et emplacements', () => {
  const dossier = site({ 'index.html': page('<p>Lorem ipsum</p><a href="absente.html">x</a>') });
  const sarif = rapportSarif(controlerDossier(dossier), { dossier: 'public/', version: '9.9.9' });
  assert.equal(sarif.version, '2.1.0');
  const run = sarif.runs[0];
  assert.equal(run.tool.driver.name, 'controle-site-fr');
  assert.equal(run.tool.driver.version, '9.9.9');
  const casse = run.results.find((r) => r.ruleId === 'liens/page-introuvable');
  assert.equal(casse.level, 'error');
  assert.equal(casse.locations[0].physicalLocation.artifactLocation.uri, 'public/index.html');
  assert.equal(run.tool.driver.rules[casse.ruleIndex].id, 'liens/page-introuvable');
});

test('ligne de commande : --sarif produit du JSON valide, --json et --sarif ensemble refusés', async () => {
  const dossier = site({ 'index.html': page('<p>Bonjour.</p>') });
  const lancer = (args) =>
    new Promise((resolve) => {
      const enfant = spawn(process.execPath, [cli, ...args], { env: { ...process.env, GITHUB_ACTIONS: '' } });
      let sortie = '';
      enfant.stdout.on('data', (d) => (sortie += d));
      enfant.on('close', (code) => resolve({ code, sortie }));
    });
  const sarif = await lancer([dossier, '--sarif']);
  assert.equal(JSON.parse(sarif.sortie).version, '2.1.0');
  assert.equal((await lancer([dossier, '--sarif', '--json'])).code, 2);
});

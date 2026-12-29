// Le serveur MCP, appelé par le client officiel, sans réseau : ancienne poignée de main et norme du 28/07/2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const [majeure] = process.versions.node.split('.').map(Number);
const skip = majeure < 20 && 'le SDK officiel demande Node 20 (le site tourne sur une version plus récente)';
const ADRESSE = 'https://controle-site-fr.vercel.app/mcp';
const MENTIONS = '<!doctype html><html lang="fr"><head><title>Mentions légales</title></head><body><h1>Mentions légales</h1><p>Menuiserie Durand, SIRET 732 829 320 00075</p></body></html>';
const PAGES = {
  'https://www.menuiserie-durand.fr/': { html: fs.readFileSync(new URL('../exemples/site-avec-erreurs/index.html', import.meta.url), 'utf8') + '<a href="/mentions-legales">Mentions légales</a>', robots: 'User-agent: *\nDisallow: /\n' },
  'https://www.menuiserie-durand.fr/mentions-legales': { html: MENTIONS, robots: null },
};
async function lirePage(adresse) {
  const url = new URL(/^https?:/.test(adresse) ? adresse : `https://${adresse}`).href;
  if (!PAGES[url]) throw new Error('Site introuvable : vérifiez l’adresse.');
  return { url, ...PAGES[url] };
}

const liens = async () => ({ problemes: [{ regle: 'liens/page-introuvable', niveau: 'alerte', ligne: 14, message: 'Lien cassé (erreur 404).', extrait: 'tarifs.html' }], verifiees: 3, trouvees: 9 });

const lireSite = async (adresse) => {
  if (!/durand/.test(adresse)) throw new Error('Site introuvable : vérifiez l’adresse.');
  const url = 'https://www.menuiserie-durand.fr/';
  const p = { regle: 'liens/page-introuvable', niveau: 'alerte', message: 'Lien cassé (erreur 404).', extrait: 'tarifs.html', fichier: url, ligne: 1, endroits: [{ fichier: url, ligne: 1 }, { fichier: `${url}contact`, ligne: 1 }] };
  const s = { regle: 'en-ligne/php-perime', niveau: 'avertissement', message: 'Le site tourne avec PHP 7.4.', fichier: url, ligne: null };
  return { url, total: { alerte: 1, avertissement: 1, info: 0 }, problemes: [p, s], note: '2 pages relues.', vus: ['Certificat valable'], sources: { [url]: '<a href="tarifs.html">Tarifs</a>' } };
};
const chercher = async (numero) => ({ numero, trouvee: true, nom: 'DURAND', active: true, adresse: '1 RUE X', siege: null, etablissementFerme: null });

async function connecter(mode) {
  const { creerGestionnaire } = await import('../serveur/mcp.js');
  const { Client, StreamableHTTPClientTransport } = await import('@modelcontextprotocol/client');
  const repondre = creerGestionnaire({ lirePage, liens, lireSite, chercher });
  const client = new Client({ name: 'test', version: '1.0.0' }, { versionNegotiation: { mode } });
  await client.connect(new StreamableHTTPClientTransport(new URL(ADRESSE), { fetch: (url, init) => repondre(new Request(url, init)) }));
  return { client, repondre };
}

for (const mode of ['legacy', 'auto']) {
  test(`mcp (${mode}) : sept outils en lecture seule, décrits et bornés`, { skip }, async () => {
    const { client } = await connecter(mode);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ['adresse_hebergeur', 'controler_html', 'controler_page', 'controler_site', 'corriger_typographie', 'modele_mentions_legales', 'verifier_siret']);
    for (const t of tools) {
      assert.equal(t.annotations.readOnlyHint, true, t.name);
      assert.match(t.description, /^Use this/, t.name);
      assert.ok(t.title && t.outputSchema && t.inputSchema.type === 'object', t.name);
      for (const [nom, champ] of Object.entries(t.inputSchema.properties)) assert.ok(champ.enum || champ.maxLength, `${t.name}.${nom} n’a pas de taille maximale`);
    }
    await client.close();
  });

  test(`mcp (${mode}) : une page en ligne, son robots.txt et ses mentions légales`, { skip }, async () => {
    const { client } = await connecter(mode);
    const { structuredContent: r, content, isError } = await client.callTool({ name: 'controler_page', arguments: { adresse: 'www.menuiserie-durand.fr' } });
    assert.ok(!isError);
    assert.equal(r.adresse, 'https://www.menuiserie-durand.fr/');
    const regles = new Map(r.problemes.map((p) => [p.regle, p]));
    assert.equal(regles.get('referencement/robots-bloque-tout').exemples[0].page, 'robots.txt');
    assert.ok(regles.get('legal/numero-invalide').exemples.some((e) => /mentions-legales$/.test(e.page)));
    assert.equal(regles.get('liens/page-introuvable').nombre, 1);
    assert.match(r.note, /^3 liens et fichiers vérifiés sur 9\. Mentions légales relues aussi\./);
    assert.equal(r.total.alertes, r.problemes.filter((p) => p.niveau === 'alerte').reduce((n, p) => n + p.nombre, 0));
    assert.ok(r.problemes.every((p) => p.exemples.length <= 5 && p.pourquoi && p.corriger));
    assert.match(content[0].text, /Rapport complet à partager : https:\/\/controle-site-fr\.vercel\.app\/\?url=/);
    const absente = await client.callTool({ name: 'controler_page', arguments: { adresse: 'www.absent.fr' } });
    assert.equal(absente.isError, true);
    assert.match(absente.content[0].text, /Site introuvable/);
    await client.close();
  });
}

test('mcp : un site entier, une faute répétée comptée une fois, ce qui est en ordre', { skip }, async () => {
  const { client } = await connecter('auto');
  const { structuredContent: r, content } = await client.callTool({ name: 'controler_site', arguments: { adresse: 'www.menuiserie-durand.fr' } });
  assert.deepEqual(r.total, { alertes: 1, a_verifier: 1, conseils: 0 });
  assert.equal(r.problemes[0].exemples[0].pages, 2);
  assert.match(r.problemes[1].detail, /regles\.html#en-lignephp-perime$/);
  assert.deepEqual(r.en_ordre, ['Certificat valable']);
  assert.match(content[0].text, /sur 2 pages.*\n[\s\S]*## En ordre\n- Certificat valable/);
  assert.ok(!/page=1/.test(r.rapport));
  assert.equal((await client.callTool({ name: 'controler_site', arguments: { adresse: 'www.absent.fr' } })).isError, true);
  await client.close();
});

test('mcp : code HTML, SIRET, typographie, hébergeurs, modèle de mentions', { skip }, async () => {
  const { client } = await connecter('auto');
  const appeler = async (name, args) => (await client.callTool({ name, arguments: args })).structuredContent;
  const code = await appeler('controler_html', { html: '<p>Lorem ipsum dolor sit amet</p>\n<img src="a.jpg">' });
  assert.equal(code.problemes.find((p) => p.regle === 'images/alt-absent').exemples[0].code, '<img src="a.jpg">');
  assert.equal(code.rapport, undefined);

  const siret = await appeler('verifier_siret', { numero: '732 829 320 00074' });
  assert.equal(siret.valide, true);
  assert.deepEqual(siret.entreprise, { trouvee: true, nom: 'DURAND', active: true, adresse: '1 RUE X' });
  assert.match(siret.explication, /DURAND : entreprise en activité/);
  assert.equal((await appeler('verifier_siret', { numero: '732 829 320 00075' })).valide, false);
  assert.equal((await appeler('verifier_siret', { numero: '123' })).type, 'inconnu');

  assert.deepEqual(await appeler('corriger_typographie', { texte: 'Devis gratuit !' }), { corrige: 'Devis gratuit\u00a0!', change: true });
  assert.match((await appeler('corriger_typographie', { texte: '<p>Oui !</p><code>a !</code>', format: 'html' })).corrige, /<code>a !<\/code>/);

  assert.equal((await appeler('adresse_hebergeur', { nom: 'OVH' })).hebergeurs[0].nom, 'OVHcloud');
  assert.equal((await appeler('adresse_hebergeur', { nom: 'o2 Switch' })).hebergeurs.length, 1);
  assert.ok((await appeler('adresse_hebergeur', {})).hebergeurs.length >= 20);
  assert.deepEqual((await appeler('adresse_hebergeur', { nom: 'zzz' })).hebergeurs, []);

  const modele = await appeler('modele_mentions_legales', { type: 'ei', hebergeur: 'ovh' });
  assert.match(modele.texte, /\[SIRET\]/);
  assert.match(modele.texte, /OVH SAS/);
  assert.ok(modele.a_completer.includes('SIRET') && !modele.a_completer.some((c) => /hébergeur/.test(c)));
  await client.close();
});

test('mcp : navigateur, autres sites, demandes mal faites', { skip }, async () => {
  const { creerGestionnaire } = await import('../serveur/mcp.js');
  const repondre = creerGestionnaire({ lirePage, liens });
  const navigateur = await repondre(new Request(ADRESSE, { headers: { accept: 'text/html,*/*' } }));
  assert.equal(navigateur.status, 303);
  assert.match(navigateur.headers.get('location'), /assistants-ia\.html$/);
  assert.equal((await repondre(new Request(ADRESSE))).status, 405);
  const avant = await repondre(new Request(ADRESSE, { method: 'OPTIONS', headers: { origin: 'https://exemple.fr' } }));
  assert.equal(avant.status, 204);
  assert.equal(avant.headers.get('access-control-allow-origin'), '*');
  assert.equal((await repondre(new Request(ADRESSE, { method: 'POST', headers: { origin: 'pas une adresse' }, body: '{}' }))).status, 403);
  const entetes = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  assert.ok([400, 415].includes((await repondre(new Request(ADRESSE, { method: 'POST', headers: entetes, body: '{' }))).status));
  assert.equal((await repondre(new Request(ADRESSE, { method: 'POST', headers: entetes, body: ' '.repeat(3 * 1024 * 1024) }))).status, 413);
});

test('server.json : la fiche de l’annuaire officiel suit la version et les adresses du projet', () => {
  const fiche = JSON.parse(fs.readFileSync(new URL('../server.json', import.meta.url), 'utf8'));
  const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(fiche.version, version);
  assert.ok(fiche.description.length <= 100);
  assert.match(fiche.name, /^io\.github\.Justok16\/[\w.-]+$/);
  assert.deepEqual(fiche.remotes, [{ type: 'streamable-http', url: 'https://controle-site-fr.vercel.app/mcp' }]);
});

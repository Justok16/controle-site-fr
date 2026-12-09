// Script de la page index.html (fichier séparé : la politique de sécurité du site interdit les scripts dans le HTML).
(() => {
  const NOMS = { alerte: 'Alerte', avertissement: 'Attention', info: 'Conseil' };
  const IGNORES = /(^|\/)(node_modules|\.git|\.github|\.vscode)\//;
  const UTILES = /\.(html?|xml|txt|json|png|jpe?g|gif|webp|svg|avif|ico|pdf|css|js)$/i;
  const $ = (id) => document.getElementById(id);
  const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte !== undefined && texte !== null) e.textContent = texte; return e; };
  const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

  function afficher(resultat) {
    const { total, problemes, pages } = resultat;
    const bilan = $('bilan');
    bilan.className = total.alerte ? 'bloquant' : '';
    bilan.textContent = `${pluriel(pages.length, 'page')} ${pages.length > 1 ? 'contrôlées' : 'contrôlée'} : ${pluriel(total.alerte, 'alerte')}, ${pluriel(total.avertissement, 'avertissement')}, ${pluriel(total.info, 'conseil')}. ` + (total.alerte ? 'À corriger avant la mise en ligne.' : 'Rien de bloquant : le site peut être mis en ligne.');
    const liste = $('liste');
    liste.textContent = '';
    const parFichier = new Map();
    for (const p of problemes) { if (!parFichier.has(p.fichier)) parFichier.set(p.fichier, []); parFichier.get(p.fichier).push(p); }
    for (const [fichier, groupe] of parFichier) {
      liste.append(el('h3', '', fichier));
      const ul = el('ul', 'problemes');
      for (const p of groupe) {
        const li = el('li', p.niveau);
        li.append(el('span', 'niveau', NOMS[p.niveau]), el('span', 'ligne', p.ligne ? `ligne ${p.ligne} ` : ''), document.createTextNode(p.message + ' '), el('span', 'regle', p.regle));
        if (p.extrait) li.append(el('span', 'extrait', p.extrait));
        if (p.aide) li.append(el('p', 'aide', p.aide));
        const fiche = ControleSiteFr.CATALOGUE[p.regle];
        if (fiche) {
          const ref = el('p', 'reference');
          if (fiche.ref) ref.append(document.createTextNode(`Référence : ${fiche.ref}. `));
          const lien = el('a', '', 'En savoir plus sur cette règle');
          lien.href = `${ControleSiteFr.URL_DOC}#${ControleSiteFr.ancre(p.regle)}`;
          ref.append(lien);
          li.append(ref);
        }
        ul.append(li);
      }
      liste.append(ul);
    }
    $('note').hidden = !resultat.note;
    $('note').textContent = resultat.note || '';
    $('resultat').hidden = false;
    $('resultat').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function erreur(message) {
    $('bilan').className = 'bloquant';
    $('bilan').textContent = message;
    $('liste').textContent = '';
    $('note').hidden = true;
    $('resultat').hidden = false;
  }

  // Retire le dossier commun (« mon-site/index.html » → « index.html »).
  function sansRacine(fichiers) {
    const premiers = new Set(fichiers.map((f) => f.chemin.split('/')[0]));
    if (premiers.size === 1 && fichiers.every((f) => f.chemin.includes('/'))) for (const f of fichiers) f.chemin = f.chemin.slice(f.chemin.indexOf('/') + 1);
    return fichiers;
  }

  async function controler(entrees) {
    try {
      const gardes = entrees.filter((e) => !IGNORES.test(`/${e.chemin}`) && UTILES.test(e.chemin));
      if (!gardes.some((e) => /\.html?$/i.test(e.chemin))) return erreur('Aucune page HTML dans ce dossier. Choisissez le dossier qui contient index.html.');
      const fichiers = sansRacine(await Promise.all(gardes.map(async (e) => ({ chemin: e.chemin, octets: new Uint8Array(await e.fichier.arrayBuffer()) }))));
      afficher(ControleSiteFr.controlerFichiers(fichiers));
    } catch (e) {
      erreur(`Le contrôle a échoué : ${e.message}`);
    }
  }

  // Une page déjà en ligne : le serveur va la lire, le contrôle se fait ici.
  $('formulaire').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const adresse = $('url').value.trim();
    if (!adresse) return erreur('Écrivez d’abord l’adresse de la page, par exemple www.mon-site.fr');
    const bouton = $('lancer');
    bouton.disabled = true;
    bouton.textContent = 'Lecture de la page…';
    try {
      const reponse = await fetch('/api/page?url=' + encodeURIComponent(adresse));
      const donnees = await reponse.json();
      if (!reponse.ok) return erreur(donnees.erreur || 'Impossible de lire cette page.');
      const resultat = ControleSiteFr.controlerTexte(donnees.html, { fichier: donnees.url });
      for (const p of resultat.problemes) p.fichier = donnees.url;
      const ligne = donnees.robots ? ControleSiteFr.robotsBloqueTout(donnees.robots) : 0;
      if (ligne) {
        resultat.problemes.push({ fichier: 'robots.txt', regle: 'referencement/robots-bloque-tout', niveau: 'alerte', ligne, message: 'Le fichier robots.txt interdit tout le site aux moteurs de recherche.', extrait: 'Disallow: /', aide: 'Utile pendant la construction, à retirer avant la mise en ligne : sinon Google n’affichera pas le site.' });
        resultat.total.alerte++;
      }
      resultat.pages = [donnees.url];
      resultat.note = 'Une seule page a été contrôlée. Les liens cassés, les images et la page de mentions légales se vérifient avec le dossier complet du site.';
      afficher(resultat);
    } catch {
      erreur('Impossible de lire cette page pour le moment. Réessayez dans un instant.');
    } finally {
      bouton.disabled = false;
      bouton.textContent = 'Contrôler cette page';
    }
  });

  $('choisir').addEventListener('click', () => $('dossier').click());
  $('dossier').addEventListener('change', (ev) => {
    controler([...ev.target.files].map((f) => ({ chemin: f.webkitRelativePath || f.name, fichier: f })));
    ev.target.value = '';
  });

  // Glisser-déposer d'un dossier.
  const zone = $('zone');
  const lire = (entree, chemin, sortie) => new Promise((ok) => {
    if (entree.isFile) entree.file((f) => { sortie.push({ chemin: chemin + entree.name, fichier: f }); ok(); }, ok);
    else if (entree.isDirectory) {
      const lecteur = entree.createReader();
      const suite = () => lecteur.readEntries(async (lot) => {
        if (!lot.length) return ok();
        await Promise.all(lot.map((e) => lire(e, `${chemin}${entree.name}/`, sortie)));
        suite();
      }, ok);
      suite();
    } else ok();
  });
  for (const nom of ['dragenter', 'dragover']) zone.addEventListener(nom, (ev) => { ev.preventDefault(); zone.classList.add('survol'); });
  for (const nom of ['dragleave', 'drop']) zone.addEventListener(nom, (ev) => { ev.preventDefault(); zone.classList.remove('survol'); });
  zone.addEventListener('drop', async (ev) => {
    const entrees = [...ev.dataTransfer.items].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    const sortie = [];
    await Promise.all(entrees.map((e) => lire(e, '', sortie)));
    controler(sortie);
  });

  $('coller').addEventListener('click', () => {
    const html = $('html').value;
    if (!html.trim()) return erreur('Collez d’abord le code HTML de la page.');
    try { afficher(ControleSiteFr.controlerTexte(html)); } catch (e) { erreur(`Le contrôle a échoué : ${e.message}`); }
  });

  // Correction automatique des espaces insécables, guillemets et points de suspension.
  $('corriger').addEventListener('click', () => {
    const zone = $('html');
    if (!zone.value.trim()) return erreur('Collez d’abord le code HTML de la page.');
    const { html, corrections } = ControleSiteFr.corrigerHtml(zone.value);
    zone.value = html;
    const note = $('corrige');
    note.hidden = false;
    note.textContent = corrections ? `${pluriel(corrections, 'texte')} ${corrections > 1 ? 'corrigés' : 'corrigé'}. Le code corrigé a remplacé l’ancien : copiez-le dans votre fichier.` : 'Rien à corriger (ou la page n’est pas en français).';
    $('copier').hidden = !corrections;
  });
  $('copier').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('html').value); $('copier').textContent = 'Copié'; }
    catch { $('html').select(); $('copier').textContent = 'Sélectionné : faites Ctrl+C'; }
    setTimeout(() => { $('copier').textContent = 'Copier le code corrigé'; }, 2500);
  });

  const EXEMPLE = {
    'index.html': '<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<title>Boulangerie Martin</title>\n</head>\n<body>\n<h1>Boulangerie Martin</h1>\n<p>Ouvert tous les jours ! Appelez-nous au 05 45 00 00 00.</p>\n<p>Lorem ipsum dolor sit amet.</p>\n<img src="images/pain.jpg">\n<a href="tarifs.html">Nos tarifs</a>\n<p>SIRET : 123 456 789 00011</p>\n</body>\n</html>\n',
    'robots.txt': 'User-agent: *\nDisallow: /\n',
  };
  $('exemple').addEventListener('click', () => {
    const encodeur = new TextEncoder();
    afficher(ControleSiteFr.controlerFichiers(Object.entries(EXEMPLE).map(([chemin, texte]) => ({ chemin, octets: encodeur.encode(texte) }))));
  });
})();

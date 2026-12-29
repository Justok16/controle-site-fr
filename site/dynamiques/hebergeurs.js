import fs from 'node:fs';
import { avecSommaire, sommaire, echapper, enClair } from '../gabarit.js';

export const HEBERGEURS = JSON.parse(fs.readFileSync(new URL('../hebergeurs.json', import.meta.url), 'utf8'));

export default () => {
  const { liste, verifie } = HEBERGEURS;
  const tries = [...liste].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  const avec = liste.filter((h) => h.telephone).length;
  const { html, titres } = avecSommaire(`<div class="reponse"><p>La loi demande le <strong>nom, l’adresse et le numéro de téléphone</strong> de votre hébergeur dans vos mentions légales (<a href="https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049568614">article 1-1 de la LCEN</a>). Voici ceux de ${liste.length} hébergeurs, relevés sur leurs propres pages le ${enClair(verifie)}.</p></div>

<h2>Adresses et téléphones, à copier</h2>
${tries.map((h) => {
    const texte = `${h.societe}, ${h.adresse}${h.telephone ? `, téléphone : ${h.telephone}` : ''}`;
    return `<section class="hebergeur" id="${h.id}">
<h3>${h.nom}</h3>
<p>${echapper(h.societe)}<br>${echapper(h.adresse)}<br>${h.telephone ? `Téléphone : <a href="tel:${h.telephone.startsWith('+') ? h.telephone.replace(/\s/g, '') : `+33${h.telephone.replace(/\s/g, '').slice(1)}`}">${h.telephone}</a>` : 'Téléphone : non publié sur les pages consultées'}</p>
<p class="discret"><button type="button" class="lien" data-copier="${echapper(texte)}">Copier</button> <a href="${h.source}">Source officielle de ${h.nom.replace(/ \(.*/, '')}</a>${h.sourceTelephone ? `, <a href="${h.sourceTelephone}">source du téléphone</a>` : ''}</p>
</section>`;
  }).join('\n')}

<h2>Votre hébergeur ne publie pas de téléphone ?</h2>
<p>C’est le cas de ${liste.length - avec} des ${liste.length} hébergeurs ci-dessus, surtout étrangers. La loi demande pourtant ce numéro. Cherchez-le dans votre espace client ou sur votre facture, sinon demandez-le au service client. En attendant, indiquez le nom, l’adresse et le lien vers la page de contact de l’hébergeur.</p>

<h2>Comment savoir qui héberge mon site ?</h2>
<ul>
<li><strong>Regardez votre facture</strong> : la société qui vous facture l’hébergement est le plus souvent votre hébergeur.</li>
<li><strong>Site créé par une agence</strong> : demandez-lui. L’agence revend souvent l’hébergement d’une autre société, et c’est cette société qu’il faut citer si c’est elle qui stocke le site.</li>
<li><strong>Créateur de site en ligne</strong> (Wix, Jimdo, Shopify, Squarespace, Webflow) : c’est lui, l’hébergeur.</li>
<li><strong>Le nom de domaine ne compte pas</strong> : on peut acheter son nom chez Gandi et héberger son site ailleurs.</li>
</ul>

<h2>Et le reste des mentions légales ?</h2>
<p>Le <a href="generateur-mentions-legales.html">générateur gratuit</a> remplit l’hébergeur tout seul et produit la page complète. La <a href="mentions-legales-obligatoires.html">liste des mentions obligatoires</a> explique chaque ligne.</p>
<p class="discret">Une adresse a changé ? <a href="https://github.com/Justok16/controle-site-fr/issues">Signalez-la</a>. Un contrôle automatique relit chaque source tous les mois.</p>`);
  return {
    chemin: 'adresse-hebergeur-mentions-legales.html', langue: 'fr', type: 'Article', publie: '2026-12-29', modifie: verifie, nomCourt: 'Adresse de l’hébergeur', scripts: [],
    titre: 'Adresse de votre hébergeur pour les mentions légales',
    description: `OVH, IONOS, o2switch, Hostinger, Wix, LWS, Gandi… Nom, adresse et téléphone de ${liste.length} hébergeurs à copier dans vos mentions légales, avec la source.`,
    h1: 'L’adresse de votre hébergeur, pour vos mentions légales',
    chapo: 'OVH, IONOS, o2switch, Hostinger, Wix, LWS, Gandi, Infomaniak : le bon nom de société, la bonne adresse, et le téléphone quand il est publié.',
    corps: `<div class="cadre feuille article">
${sommaire(titres)}
<article class="article-corps">
<p class="dates">Vérifié le ${enClair(verifie)}, par <a href="https://dig16.fr/">DIG16</a>.</p>
${html}
</article>
</div>`,
  };
};

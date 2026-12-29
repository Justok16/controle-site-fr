// Vie privée : traceurs (mesure d'audience, publicité, réseaux sociaux) chargés sans outil de consentement.
// Loi Informatique et Libertés, art. 82 ; lignes directrices de la CNIL du 17 septembre 2020.

/** Traceurs connus qui demandent le consentement préalable : [nom, motif sur l'adresse ou le code]. */
export const TRACEURS = [
  ['Google Analytics / Google Tag Manager', /googletagmanager\.com|google-analytics\.com/i],
  ['Google Ads', /googleadservices\.com|doubleclick\.net|googlesyndication\.com/i],
  ['Meta (Facebook) Pixel', /connect\.facebook\.net|facebook\.com\/tr\b|\bfbq\s*\(\s*['"]init/i],
  ['Hotjar', /static\.hotjar\.com|\b_hjSettings\b/i],
  ['Microsoft Clarity', /\bclarity\.ms\b/i],
  ['Microsoft Ads', /bat\.bing\.com/i],
  ['LinkedIn Insight', /snap\.licdn\.com|px\.ads\.linkedin\.com/i],
  ['TikTok Pixel', /analytics\.tiktok\.com/i],
  ['X (Twitter) Ads', /static\.ads-twitter\.com|analytics\.twitter\.com/i],
  ['Pinterest Tag', /s\.pinimg\.com\/ct\/|ct\.pinterest\.com/i],
  ['Snapchat Pixel', /sc-static\.net\/scevent/i],
];

/** Outils de gestion du consentement (CMP) courants, ou mode consentement de Google. */
export const CONSENTEMENT = /tarteaucitron|axeptio|didomi|cookiebot|cookielaw\.org|onetrust|usercentrics|iubenda|klaro|cookieconsent|cookie-consent|complianz|quantcast|consensu\.org|sirdata|termly|cookieyes|cookie-script\.com|borlabs|osano|consentmanager|fundingchoicesmessages|trustcommander|commandersact|cookiefirst|gdprcookie|['"]consent['"]\s*,\s*['"]default['"]/i;

/**
 * Bandeau repéré dans le code de la page : extensions WordPress (CookieYes, Cookie Notice, Complianz, Moove GDPR, WP GDPR Compliance),
 * Drupal, Contao, Joomla, PrestaShop, Jimdo, Tilda, ou bandeau fait maison (classe « cookie-banner », « rgpd-banner »…).
 */
export const BANDEAU =
  /cookie[-_]?law|\bcky-|cookieyes|axeptio|\bcmplz\b|moove[-_]gdpr|mfn-gdpr|wpgdprc|cookiesdirective|cookiesck|cookies-(?:not-)?set\b|tildastatcookiegdpr|data-cookie-?(?:days|category|consent|settings|requires)|gestion[-_]cookies|\/cookies?(?:\.min)?\.js|(?:cookies?|consent|consentement|gdpr|rgpd)[-_]?(?:banner|bandeau|bar\b|notice|popup|modal|control|compliance|manager|choices?modal|paramsmodal|accept|actions|options)|(?:banner|bandeau|accept|refuse|allow)[-_]?(?:all[-_]?)?(?:cookies?|rgpd|gdpr)\b/i;

/** Types de <script> qui ne sont pas exécutés (bloqués jusqu'au consentement par un outil comme tarteaucitron). */
const SCRIPT_EXECUTE = /^(?:|text\/javascript|application\/javascript|module|text\/ecmascript)$/i;

export default {
  nom: 'vie-privee',
  page(page, signaler) {
    const scripts = page.tous('script');
    const tout = scripts.map((s) => `${s.getAttribute('src') || ''} ${s.rawText}`).join('\n');
    const attributsConsentement = scripts.some((s) => s.hasAttribute('data-cookieconsent') || s.hasAttribute('data-cookiecategory') || s.hasAttribute('data-category'));
    if (CONSENTEMENT.test(tout) || attributsConsentement || BANDEAU.test(page.html)) return;

    const vus = new Set();
    const verifier = (noeud, texte) => {
      for (const [nom, motif] of TRACEURS) {
        if (vus.has(nom) || !motif.test(texte)) continue;
        vus.add(nom);
        signaler({
          regle: 'vie-privee/traceur-sans-consentement',
          niveau: 'avertissement',
          ligne: page.ligne(noeud),
          message: `Traceur ${nom} chargé sans outil de consentement aux cookies repéré sur la page.`,
          aide: 'Les cookies de mesure d’audience, de publicité et des réseaux sociaux ne peuvent être déposés qu’après l’accord du visiteur (loi Informatique et Libertés, art. 82 ; voir cnil.fr). Ajoutez un bandeau de consentement (par exemple tarteaucitron.js, libre et gratuit) ou un outil de mesure exempté. Si votre bandeau est chargé par Google Tag Manager, l’outil ne peut pas le voir : vérifiez-le dans un navigateur.',
          extrait: nom,
        });
      }
    };
    for (const s of scripts) {
      if (!SCRIPT_EXECUTE.test((s.getAttribute('type') || '').trim())) continue;
      verifier(s, `${s.getAttribute('src') || ''}\n${s.rawText}`);
    }
    for (const n of page.tous('img[src], iframe[src], noscript')) {
      verifier(n, n.rawTagName?.toLowerCase() === 'noscript' ? n.rawText : n.getAttribute('src'));
    }
    for (const cadre of page.tous('iframe[src]')) {
      const src = cadre.getAttribute('src') || '';
      if (!vus.has('YouTube') && /(?:^|\/\/)(?:www\.)?youtube\.com\/embed\//i.test(src)) {
        vus.add('YouTube');
        signaler({
          regle: 'vie-privee/traceur-sans-consentement',
          niveau: 'avertissement',
          ligne: page.ligne(cadre),
          message: 'Vidéo YouTube intégrée sans outil de consentement : YouTube dépose des cookies dès l’affichage.',
          aide: 'Remplacez youtube.com/embed par youtube-nocookie.com/embed, ou demandez l’accord du visiteur avant de charger la vidéo (loi Informatique et Libertés, art. 82).',
          extrait: src.slice(0, 80),
        });
      }
    }
  },
};

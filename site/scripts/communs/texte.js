// Découpe un texte en morceaux : ce qui est du code (<h1>, alt="", tel:, robots.txt…) et ce qui est de la prose.
// Le code ne passe jamais au correcteur typographique : « Disallow: / » doit rester « Disallow: / ».
const CODE = /(`[^`]+`|<\/?[a-z][a-z0-9]*(?:\s[^<>]*)?>|\{\{[^}]*\}\}|[a-z-]+="[^"]*"|\b(?:tel|mailto|javascript):(?!\/)|\bhttps?:\/\/(?!\S)|\bhttps?:\/\/(?=…)|Disallow: \/|--[a-z][a-z-]+|\b(?:robots|llms)\.txt\b|\bsitemap\.xml\b|user-scalable=no|maximum-scale|aria-label|\bsrcset\b|\bnoindex\b|\bmotsAcceptes\b|IMG_2034\.jpg|\b[Pp]hoto\.(?:JPG|jpg)\b|#…|\.\.\.(?! ou)|"…"|\bhreflang\b|\bviewport\b|\bcharset\b|<lastmod>|\ben_GB\b|\ben-GB\b|\bpt-BR\b)/;

export function morceaux(texte) {
  return texte.split(CODE).map((t, i) => ({ code: i % 2 === 1, texte: i % 2 && t.startsWith('`') ? t.slice(1, -1) : t })).filter((m) => m.texte);
}

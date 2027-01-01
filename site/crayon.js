// Le trait de crayon de la feuille d'accueil : un contour plein, plus large là où la main appuie. Calculé à la fabrication, toujours le même.

/** Un hasard qui se répète : la même graine donne le même tracé. */
const hasard = (graine) => { let s = graine; return () => { s = (s * 16807) % 2147483647; return s / 2147483647 - 0.5; }; };
const arrondi = (n) => Number(n.toFixed(1));
const tracer = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${arrondi(x)} ${arrondi(y)}`).join('');

/** Une courbe lente plutôt qu'un tremblement : trois ondes, tirées une fois. */
function onde(graine, force) {
  const h = hasard(graine);
  const ondes = [1, 2, 3].map((n) => [n, (h() * 2 * force) / n, h() * 6.3]);
  return (t) => ondes.reduce((s, [n, a, p]) => s + a * Math.sin(n * 3.1 * t + p), 0);
}

/** Le tour d'une image, d'un seul geste : il part du haut à gauche, fait le tour, et dépasse son point de départ. */
function boucle(l, h, graine) {
  const [dx, dy] = [onde(graine, l * 0.012), onde(graine + 7, h * 0.03)];
  const [debut, fin] = [-2.35, 4.35];
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const a = debut + (fin - debut) * t;
    const arrondir = (v) => Math.sign(v) * Math.abs(v) ** 0.52;
    const ecart = (t - 0.5) * 7; // la fin ne repasse pas sur le début
    return [l / 2 + (l / 2 + ecart * 0.5) * arrondir(Math.cos(a)) + dx(t * 2), h / 2 + (h / 2 + ecart) * arrondir(Math.sin(a)) + dy(t * 2)];
  });
}

/** Un trait de la gauche vers la droite. */
function ligne(l, h, graine, pente = 0) {
  const d = onde(graine, h * 0.4);
  return Array.from({ length: 25 }, (_, i) => [(l * i) / 24, h / 2 + d(i / 12) + pente * (i / 24 - 0.5)]);
}

/** Le signe du relecteur : ici, il manque une espace. */
const chevron = (l, h) => [...Array.from({ length: 9 }, (_, i) => [(l / 2) * (i / 8) ** 1.1, h - h * (i / 8) ** 0.85]), ...Array.from({ length: 8 }, (_, i) => [l / 2 + (l / 2) * ((i + 1) / 8) ** 0.95, h * ((i + 1) / 8) ** 1.15])];

/** L'encre : plus fine au départ et à l'arrivée, avec une pression qui varie. */
function encre(points, large, graine) {
  const pression = onde(graine + 3, 0.22);
  const bords = points.map(([x, y], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(points.length - 1, i + 1)]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = i / (points.length - 1);
    const w = (large / 2) * (0.3 + 0.7 * Math.sin(Math.PI * (0.06 + 0.88 * t)) ** 0.45) * (1 + pression(t * 2));
    return [[x - ((b[1] - a[1]) / d) * w, y + ((b[0] - a[0]) / d) * w], [x + ((b[1] - a[1]) / d) * w, y - ((b[0] - a[0]) / d) * w]];
  });
  return `${tracer([...bords.map((b) => b[0]), ...bords.map((b) => b[1]).reverse()])}z`;
}

const FORMES = { boucle, ligne, chevron };

/** Un trait prêt à poser : { nom, forme, l, h, graine, large }. Le masque le découvre dans le sens de la main. */
export function crayon({ nom, forme, l, h, graine = 5, large = 3.2, pente }) {
  const points = FORMES[forme](l, h, graine, pente);
  return `<svg class="crayon c-${nom}" viewBox="0 0 ${l} ${h}" preserveAspectRatio="none" aria-hidden="true"><mask id="t-${nom}" maskUnits="userSpaceOnUse" x="-40" y="-40" width="${l + 80}" height="${h + 80}"><path class="geste" pathLength="1" stroke-width="${large * 4}" d="${tracer(points)}"/></mask><path mask="url(#t-${nom})" d="${encre(points, large, graine)}"/></svg>`;
}

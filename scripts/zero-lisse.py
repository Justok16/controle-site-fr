"""Le zéro de la police du texte, sans sa barre.

Atkinson Hyperlegible Next barre le zéro pour le distinguer de la lettre O. C'est utile dans un code,
mais « 29 décembre 2026 » se lit alors comme un écran de programmeur. La police est sous licence OFL,
qui autorise la modification : on retire la barre, on referme le contour intérieur, et la graisse variable suit.
La police du code (mono.woff2) garde son zéro barré.

    python3 -I scripts/zero-lisse.py site/public/polices/atkinson-lisse.woff2
"""
import sys

from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphCoordinates
from fontTools.ttLib.tables.ttProgram import Program

chemin = sys.argv[1]
police = TTFont(chemin)
glyf, gvar = police["glyf"], police["gvar"]
zero = glyf["zero"]
if zero.numberOfContours != 3:
    sys.exit("Le zéro n’a pas de barre : rien à faire.")
points, fins, drapeaux = zero.getCoordinates(glyf)

EXTERIEUR = list(range(0, 16))
# L'intérieur est coupé en deux par la barre. On suit la courbe de la moitié basse, puis celle de la moitié haute.
BAS_DROITE, HAUT_DROITE, HAUT_GAUCHE, BAS_GAUCHE = 19, 28, 27, 20
INTERIEUR = [16, 17, 18, 19, "droite", *range(28, 39), 27, "gauche", *range(20, 27)]


def croisement(a, avant_a, b, apres_b):
    """Où se croisent les deux tangentes : le point qui prolonge la courbe d'un bord à l'autre de la barre."""
    ux, uy = a[0] - avant_a[0], a[1] - avant_a[1]
    vx, vy = b[0] - apres_b[0], b[1] - apres_b[1]
    det = ux * -vy + vx * uy
    t = ((b[0] - a[0]) * -vy + vx * (b[1] - a[1])) / det
    return a[0] + t * ux, a[1] + t * uy


def refaire(pts):
    droite = croisement(pts[BAS_DROITE], pts[18], pts[HAUT_DROITE], pts[29])
    gauche = croisement(pts[HAUT_GAUCHE], pts[38], pts[BAS_GAUCHE], pts[21])
    nouveaux = {"droite": droite, "gauche": gauche}
    return [nouveaux.get(i) or pts[i] for i in EXTERIEUR + INTERIEUR] + list(pts[len(points):])


# Chaque graisse est reconstruite entière, puis redevient un écart avec la graisse normale.
fantomes = [(0, 0), (police["hmtx"]["zero"][0], 0), (0, 0), (0, 0)]
normale = [tuple(p) for p in points] + fantomes
lissee = refaire(normale)
for variation in gvar.variations["zero"]:
    complet = [(p[0] + d[0], p[1] + d[1]) for p, d in zip(normale, variation.coordinates)]
    variation.coordinates = [(round(n[0] - v[0]), round(n[1] - v[1])) for n, v in zip(refaire(complet), lissee)]

glyphe = Glyph()
glyphe.numberOfContours = 2
glyphe.coordinates = GlyphCoordinates([(round(x), round(y)) for x, y in lissee[:-4]])
glyphe.flags = bytearray([drapeaux[i] if isinstance(i, int) else 0 for i in EXTERIEUR + INTERIEUR])
glyphe.endPtsOfContours = [len(EXTERIEUR) - 1, len(EXTERIEUR) + len(INTERIEUR) - 1]
glyphe.program = Program()
glyphe.program.fromBytecode(b"")
glyf["zero"] = glyphe
glyphe.recalcBounds(glyf)
police.flavor = "woff2"
police.save(chemin)
print(f"Zéro lissé dans {chemin}")

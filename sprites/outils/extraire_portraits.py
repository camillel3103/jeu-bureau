"""Extrait une rangée de portraits (expressions) d'une image de référence et écrit le module
Python du personnage : palette commune + un bloc de texte par expression.

Usage :
  python3 -I extraire_portraits.py <image.png> <sortie.py> <nom1,nom2,...> [largeur=64] [bleus=peur,pleurs] [couleurs=32] [fond=normal]
  (bleus : expressions où les pixels bleutés du visage sont des larmes / de la sueur ;
   couleurs : taille du k-means, à augmenter pour un vêtement à motifs fins, 58 au plus ;
   fond=strict : vêtement blanc qui touche le fond blanc sans contour -> fond détecté en pleine
   résolution sur le blanc pur seulement, puis réduit à la majorité)

L'image de référence n'est pas versionnée ; le module produit l'est et devient la source
(on le retouche en texte, puis on relance `python3 <module>.py` pour régénérer les PNG).

Méthode : ces portraits n'ont pas de grille de pixels régulière (pixels de ~1,4 px de taille
variable). On les ramène par moyenne de zone (BOX) à la largeur native visée, on supprime le fond
blanc et son liseré, puis on quantifie TOUS les portraits sur une palette commune (k-means), complétée
de tons fixes (bleus des larmes / gouttes de sueur, trop rares pour sortir du k-means).
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

K = 32                       # couleurs issues du k-means
FIXES = [(96, 150, 205), (160, 205, 238), (222, 240, 252)]   # bleus larmes / sueur
SYMBOLES = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"


def boites(img):
    g = np.asarray(img.convert("L")).astype(float)
    m = g < 220      # exclut aussi les filets clairs de bord de cadre
    col = m.sum(0)
    runs, s = [], None
    for x, v in enumerate(list(col) + [0]):
        if v and s is None:
            s = x
        if not v and s is not None:
            runs.append((s, x - 1)); s = None
    runs = [r for r in runs if r[1] - r[0] > 10]
    med = sorted(b - a for a, b in runs)[len(runs) // 2]
    petits = [r for r in runs if r[1] - r[0] < med / 2]
    if petits:   # ex. « zZ » d'un portrait endormi : ignoré, redessiné par script si besoin
        print(f"éléments étroits ignorés : {petits}", file=sys.stderr)
    runs = [r for r in runs if r not in petits]
    boites.ignores = petits
    cols = np.zeros(m.shape[1], bool)
    for a, b in runs:
        cols[a:b + 1] = True
    ys = np.where(m[:, cols].sum(1) > 0)[0]
    return runs, ys.min(), ys.max()


def fond(a):
    h, w, _ = a.shape
    lum, sat = a.mean(2), a.max(2) - a.min(2)
    f = np.zeros((h, w), bool)
    q = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(0, x) for x in range(w)])
    while q:
        y, x = q.popleft()
        if f[y, x] or lum[y, x] < 225:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    for _ in range(2):   # liseré : pixel de bord clair ou gris peu saturé (bord d'image = fond)
        fp = np.pad(f, 1, constant_values=True)
        b = fp[:-2, 1:-1] | fp[2:, 1:-1] | fp[1:-1, :-2] | fp[1:-1, 2:]
        f |= b & ~f & ((lum > 190) | ((sat < 25) & (lum > 110)))
    return f


def fond_strict(crop, tw, th, seuil=250):
    """Fond = blanc pur (lum >= seuil) relié aux bords haut / gauche / droit, calculé en pleine
    résolution puis réduit (un pixel réduit est du fond si plus de la moitié de sa zone l'est)."""
    a = np.asarray(crop).astype(float)
    h, w, _ = a.shape
    lum = a.mean(2)
    f = np.zeros((h, w), bool)
    q = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(0, x) for x in range(w)])
    while q:
        y, x = q.popleft()
        if f[y, x] or lum[y, x] < seuil:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    m = np.asarray(Image.fromarray((f * 255).astype(np.uint8)).resize((tw, th), Image.BOX)) > 127
    return m


def kmeans(pts, k, rng):
    C = [pts[rng.integers(len(pts))]]
    for _ in range(k - 1):
        d = np.min(((pts[:, None] - np.array(C)[None]) ** 2).sum(2), 1)
        C.append(pts[rng.choice(len(pts), p=d / d.sum())])
    C = np.array(C)
    for _ in range(40):
        lab = ((pts[:, None] - C[None]) ** 2).sum(2).argmin(1)
        C = np.array([pts[lab == j].mean(0) if (lab == j).any() else C[j] for j in range(k)])
    return C


def main():
    src = Image.open(sys.argv[1]).convert("RGB")
    noms = sys.argv[3].split(",")
    tw = int(sys.argv[4]) if len(sys.argv) > 4 else 64
    bleus = set((sys.argv[5] if len(sys.argv) > 5 else "peur,pleurs").split(","))
    k = int(sys.argv[6]) if len(sys.argv) > 6 else K
    strict = len(sys.argv) > 7 and sys.argv[7] == "strict"
    runs, y0, y1 = boites(src)
    if boites.ignores:   # efface les éléments ignorés pour qu'ils ne débordent pas dans un cadrage
        src = src.copy()
        for a, b in boites.ignores:
            src.paste((255, 255, 255), (a, 0, b + 1, src.height))
    assert len(runs) == len(noms), f"{len(runs)} portraits trouvés, {len(noms)} noms donnés"
    larg = max(b - a + 1 for a, b in runs)
    th = round(tw * (y1 - y0 + 1) / larg)
    arrs = [np.asarray(src.crop((a, y0, a + larg, y1 + 1)).resize((tw, th), Image.BOX)).astype(float)
            for a, _ in runs]
    if strict:
        fonds = [fond_strict(src.crop((a, y0, a + larg, y1 + 1)), tw, th) for a, _ in runs]
    else:
        fonds = [fond(a) for a in arrs]
    pts = np.concatenate([a[~f] for a, f in zip(arrs, fonds)])
    C = kmeans(pts, k, np.random.default_rng(1))
    C = np.vstack([C, np.array(FIXES, float)])
    C = C[np.argsort(C.sum(1))]
    pal = {SYMBOLES[i]: tuple(int(v) for v in c.round()) for i, c in enumerate(C)}
    lignes = [
        '"""Portraits de dialogue (généré par outils/extraire_portraits.py, puis retouchable).',
        "Une lettre = une couleur de PAL ; '.' = transparent. Relancer ce fichier pour régénérer les PNG.",
        '"""',
        "from pathlib import Path",
        "from portraits import planche",
        "",
        "PAL = {",
    ]
    lignes += [f'    "{k}": {v},' for k, v in pal.items()]
    lignes += ["}", "", "EXPRESSIONS = {"]
    ifixes = [int(np.argmin(((C - np.array(c)) ** 2).sum(1))) for c in FIXES]
    for nom, a, f in zip(noms, arrs, fonds):
        lab = ((a[:, :, None] - C[None, None]) ** 2).sum(3).argmin(2)
        # larmes / sueur : pixels « froids » (bleutés) à l'intérieur du visage -> tons bleus fixes.
        # Le moyennage les a grisés, le plus proche voisin les classerait en gris.
        R, B, lum = a[..., 0], a[..., 2], a.mean(2)
        h, w = f.shape
        for y in range(16 if nom in bleus else h, h):
            for x in range(1, w - 1):
                if (B[y, x] - R[y, x] >= -8 and 100 < lum[y, x] < 240
                        and not f[y - 1:y + 2, x - 1:x + 2].any()):
                    lab[y, x] = min(ifixes, key=lambda j: ((C[j] - a[y, x]) ** 2).sum())
        rows = ["".join("." if f[y, x] else SYMBOLES[lab[y, x]] for x in range(tw)) for y in range(th)]
        lignes.append(f'    "{nom}": """')
        lignes += rows
        lignes.append('""".split(),')
    lignes += ["}", "", 'if __name__ == "__main__":',
               "    planche(PAL, EXPRESSIONS, Path(__file__).stem)", '    print("OK")', ""]
    Path = __import__("pathlib").Path
    Path(sys.argv[2]).write_text("\n".join(lignes))
    print(f"{len(noms)} portraits {tw}x{th}, {len(pal)} couleurs -> {sys.argv[2]}", file=sys.stderr)


if __name__ == "__main__":
    main()

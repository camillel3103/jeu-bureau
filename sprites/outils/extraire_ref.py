"""Extrait d'une image de référence (pixel art redimensionné/compressé) les vues d'un personnage
sous forme de texte (une lettre = une couleur de la palette par matière).

Usage : python3 -I extraire_ref.py <image_ref.png> <sortie.txt>

L'image de référence n'est PAS versionnée (règle du projet) : seul le texte produit l'est, recopié
dans le script du personnage, qui devient la source. Étapes :
  1. période et phase de la grille de pixels (transformée de Fourier de l'énergie des contours,
     séparément en x et en y : l'image peut avoir été étirée de façon non uniforme) ;
  2. ré-échantillonnage au centre de chaque cellule ;
  3. fond : remplissage depuis le bord sur les pixels clairs ; halo gris d'anticrénelage pelé ;
  4. matière de chaque pixel selon sa couleur et sa zone (tête / buste / jambes) ;
  5. ton dans la rampe de la matière selon la luminance.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

# rampes par matière : lettres du plus sombre au plus clair, couleur de référence (mesurée)
RAMPES = {
    "cheveux": ("hHiI", [(26, 21, 22), (42, 35, 36), (62, 51, 49), (88, 75, 72)]),
    "peau": ("kZzsSL", [(108, 70, 58), (132, 94, 80), (156, 116, 98), (188, 138, 116),
                        (216, 168, 142), (240, 196, 168)]),
    "blanc_oeil": ("w", [(236, 232, 230)]),
    "haut": ("abBcC", [(100, 97, 106), (140, 137, 146), (178, 178, 188), (208, 210, 218),
                       (234, 237, 242)]),
    "pantalon": ("qQR", [(30, 30, 37), (48, 49, 58), (66, 66, 76)]),
    "chaussure": ("oOP", [(58, 40, 36), (88, 63, 54), (124, 90, 72)]),
}


def periode(g, axe):
    d = np.abs(np.diff(g, axis=axe)).sum(1 - axe)
    d = d - d.mean()
    n = np.arange(len(d))
    ps = np.arange(1.5, 4.0, 0.002)
    amp = [abs(np.sum(d * np.exp(-2j * np.pi * n / p))) for p in ps]
    p = ps[int(np.argmax(amp))]
    ph = np.angle(np.sum(d * np.exp(-2j * np.pi * n / p)))
    return p, (-ph / (2 * np.pi)) * p % p + 0.5   # +0.5 : la différence i est entre i et i+1


def centres(o, p, n):
    c = o + p / 2
    while c - p >= 0:
        c -= p
    out = []
    while c < n - 0.5:
        out.append(c)
        c += p
    return np.array(out)


def bilin(im, y, x):
    x0, y0 = int(np.floor(x)), int(np.floor(y))
    fx, fy = x - x0, y - y0
    x1, y1 = min(x0 + 1, im.shape[1] - 1), min(y0 + 1, im.shape[0] - 1)
    return (im[y0, x0] * (1 - fx) * (1 - fy) + im[y0, x1] * fx * (1 - fy)
            + im[y1, x0] * (1 - fx) * fy + im[y1, x1] * fx * fy)


def natif(path):
    im = np.asarray(Image.open(path).convert("RGB")).astype(float)
    g = im.mean(2)
    px, ox = periode(g, 1)
    py, oy = periode(g, 0)
    print(f"grille : {px:.3f} x {py:.3f} px, phase ({ox:.2f}, {oy:.2f})", file=sys.stderr)
    cx, cy = centres(ox, px, im.shape[1]), centres(oy, py, im.shape[0])
    a = np.zeros((len(cy), len(cx), 3))
    for j, y in enumerate(cy):
        for i, x in enumerate(cx):
            a[j, i] = bilin(im, max(y - 0.5, 0), max(x - 0.5, 0))
    return a


def fond(a, seuil=215):
    h, w, _ = a.shape
    lum = a.mean(2)
    f = np.zeros((h, w), bool)
    q = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)])
    while q:
        y, x = q.popleft()
        if f[y, x] or lum[y, x] < seuil:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    # halo : pixel de bord, clair et peu saturé -> fond (deux passes)
    sat = a.max(2) - a.min(2)
    for _ in range(2):
        bord = np.zeros_like(f)
        bord[1:] |= f[:-1]; bord[:-1] |= f[1:]; bord[:, 1:] |= f[:, :-1]; bord[:, :-1] |= f[:, 1:]
        f |= bord & ~f & (lum > 105) & (sat < 30)
    return f


def figures(f):
    cols = (~f).any(0)
    runs, s = [], None
    for x, v in enumerate(list(cols) + [False]):
        if v and s is None:
            s = x
        if not v and s is not None:
            runs.append((s, x - 1)); s = None
    return [r for r in runs if r[1] - r[0] > 8]


def proche(c, rampe):
    lettres, cols = RAMPES[rampe]
    d = [sum((c[i] - k[i]) ** 2 for i in range(3)) for k in cols]
    return lettres[int(np.argmin(d))]


def classer(a, f, x0, x1):
    ys = np.where((~f[:, x0:x1 + 1]).any(1))[0]
    y0, y1 = ys.min(), ys.max()
    sous = a[y0:y1 + 1, x0:x1 + 1]
    fo = f[y0:y1 + 1, x0:x1 + 1]
    lum, sat = sous.mean(2), sous.max(2) - sous.min(2)
    R, G, B = sous[..., 0], sous[..., 1], sous[..., 2]
    # limites de zones : haut du vêtement = 1re ligne avec >= 6 pixels clairs peu saturés
    clair = (lum > 150) & (sat < 30) & ~fo
    lignes = np.where(clair.sum(1) >= 6)[0]
    col_haut, col_bas = lignes.min(), lignes.max()
    rows = []
    for y in range(sous.shape[0]):
        r = ""
        for x in range(sous.shape[1]):
            if fo[y, x]:
                r += "."
                continue
            c = sous[y, x]
            chaud = R[y, x] - B[y, x] > 22
            if y < col_haut:                       # tête
                if chaud and lum[y, x] > 85:
                    m = "peau"
                elif lum[y, x] > 175 and sat[y, x] < 40:
                    m = "blanc_oeil"
                else:
                    m = "cheveux"
            elif y <= col_bas:                     # buste
                if chaud and lum[y, x] > 95:
                    m = "peau"
                elif sat[y, x] < 30 and lum[y, x] > 85:
                    m = "haut"
                elif chaud:
                    m = "chaussure"                # ceinture : même rampe brune
                else:
                    m = "haut" if lum[y, x] > 60 else "cheveux"
            else:                                  # jambes
                if chaud and lum[y, x] > 95:
                    m = "peau"
                elif R[y, x] - B[y, x] > 8:
                    m = "chaussure"
                else:
                    m = "pantalon"
            r += proche(c, m)
        rows.append(r)
    return rows, (col_haut, col_bas)


def main():
    a = natif(sys.argv[1])
    f = fond(a)
    with open(sys.argv[2], "w") as out:
        for i, (x0, x1) in enumerate(figures(f)):
            rows, z = classer(a, f, x0, x1)
            out.write(f"# vue {i} : {len(rows[0])}x{len(rows)}, vêtement lignes {z[0]}-{z[1]}\n")
            out.write("\n".join(rows) + "\n\n")


if __name__ == "__main__":
    main()

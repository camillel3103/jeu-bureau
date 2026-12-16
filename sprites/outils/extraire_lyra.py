"""Extrait les 4 vues de Lyra (chienne de Chrystelle, niveau 3) d'une planche de référence
(face, dos, profil gauche, profil droit, sur fond blanc) et les écrit en texte pour sprites/lyra.py.

Usage : python3 -I extraire_lyra.py <planche.png> <sortie.txt>

L'image de référence n'est pas versionnée ; le texte produit est recopié dans lyra.py, qui devient
la source (retouches en texte). Méthode, comme outils/extraire_portraits.py : réduction par moyenne
de zone (BOX) à la taille visée, fond blanc retiré (remplissage depuis le bord + liseré), puis
quantification de toutes les vues sur une palette commune (k-means), triée du sombre au clair.
Le contour est reposé au rendu par lyra.py.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

K = 12
SYMBOLES = "0123456789abcdefghijklmnopqrstuvwxyz"
# hauteur visée de chaque vue (px) : profils ~24 px (garrot ~16 px, tête plus haute),
# face et dos un peu plus hauts (dos et queue vus d'en haut)
HAUTEURS = [27, 26, 24, 24]
NOMS = ["face", "dos", "profil_gauche", "profil_droit"]


def boites(g):
    m = g < 235
    col = m.any(0)
    runs, s = [], None
    for x, v in enumerate(list(col) + [False]):
        if v and s is None:
            s = x
        if not v and s is not None:
            runs.append((s, x - 1)); s = None
    out = []
    for a, b in (r for r in runs if r[1] - r[0] > 10):
        ys = np.where(m[:, a:b + 1].any(1))[0]
        out.append((a, ys.min(), b + 1, ys.max() + 1))
    return out


def fond(a):
    h, w, _ = a.shape
    lum, sat = a.mean(2), a.max(2) - a.min(2)
    f = np.zeros((h, w), bool)
    q = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)])
    while q:
        y, x = q.popleft()
        if f[y, x] or lum[y, x] < 232:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    for _ in range(1):   # liseré clair peu saturé au bord
        fp = np.pad(f, 1, constant_values=True)
        b = fp[:-2, 1:-1] | fp[2:, 1:-1] | fp[1:-1, :-2] | fp[1:-1, 2:]
        f |= b & ~f & (lum > 200) & (sat < 25)
    return f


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
    g = np.asarray(src.convert("L")).astype(float)
    bs = boites(g)
    assert len(bs) == 4, f"{len(bs)} vues trouvées"
    arrs, fonds = [], []
    for (x0, y0, x1, y1), th in zip(bs, HAUTEURS):
        tw = round(th * (x1 - x0) / (y1 - y0))
        crop = src.crop((x0 - 4, y0 - 4, x1 + 4, y1 + 4))
        a = np.asarray(crop.resize((tw + 1, th + 1), Image.BOX)).astype(float)
        arrs.append(a); fonds.append(fond(a))
    pts = np.concatenate([a[~f] for a, f in zip(arrs, fonds)])
    C = kmeans(pts, K, np.random.default_rng(3))
    C = C[np.argsort(C.sum(1))]
    with open(sys.argv[2], "w") as out:
        out.write("PAL = {\n" + "".join(f'    "{SYMBOLES[i]}": {tuple(int(v) for v in c.round())},\n'
                                        for i, c in enumerate(C)) + "}\n\n")
        for nom, a, f in zip(NOMS, arrs, fonds):
            lab = ((a[:, :, None] - C[None, None]) ** 2).sum(3).argmin(2)
            rows = ["".join("." if f[y, x] else SYMBOLES[lab[y, x]] for x in range(a.shape[1]))
                    for y in range(a.shape[0])]
            out.write(f'# {nom} : {a.shape[1]}x{a.shape[0]}\n' + "\n".join(rows) + "\n\n")


if __name__ == "__main__":
    main()

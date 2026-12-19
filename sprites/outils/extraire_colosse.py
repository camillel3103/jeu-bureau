"""Extrait les vues d'Adelson en colosse (niveau 10) d'une planche de référence (face, dos, profil
debout regard à gauche, profil en marche regard à droite, endormi ; fond blanc) et les écrit en texte
pour sprites/colosse03.py.

Usage : python3 -I extraire_colosse.py <planche.png> <sortie.txt>

L'image de référence n'est pas versionnée ; le texte produit est recopié dans colosse03.py, qui devient
la source (retouches en texte). Méthode, comme outils/extraire_lyra.py : réduction par moyenne de zone
(BOX) à la taille d'un collègue (figure de 60 px de haut, même échelle pour toutes les vues), fond blanc
retiré (remplissage depuis le bord + liseré), puis quantification de toutes les vues sur une palette
commune (k-means), triée du sombre au clair. Le colosse est ensuite agrandi x2 au rendu (décision de
Camille du 2026-12-19) ; le contour est reposé par colosse03.py.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

K = 22
SYMBOLES = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
HAUT = 60                                   # hauteur de la figure (px), comme un collègue 48x64
NOMS = ["face", "dos", "profil_gauche", "marche_droite", "endormi"]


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
    for a, b in (r for r in runs if r[1] - r[0] > 60):        # le « zZ » de la vue endormie est ignoré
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
        if f[y, x] or lum[y, x] < 225:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    fp = np.pad(f, 1, constant_values=True)
    b = fp[:-2, 1:-1] | fp[2:, 1:-1] | fp[1:-1, :-2] | fp[1:-1, 2:]
    f |= b & ~f & (lum > 190) & (sat < 30)                   # liseré clair d'anticrénelage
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
    assert len(bs) == len(NOMS), f"{len(bs)} vues trouvées"
    hmax = max(y1 - y0 for _, y0, _, y1 in bs)
    f = HAUT / hmax
    arrs, fonds = [], []
    for (x0, y0, x1, y1) in bs:
        bx0, by0 = x0 - 3 / f, y0 - 2 / f                    # 3 px de marge à gauche, 2 en haut
        tw, th = round((x1 - x0) * f) + 6, round((y1 - y0) * f) + 4
        crop = src.crop((round(bx0), round(by0), round(bx0 + tw / f), round(by0 + th / f)))
        a = np.asarray(crop.resize((tw, th), Image.BOX)).astype(float)
        arrs.append(a); fonds.append(fond(a))
    pts = np.concatenate([a[~m] for a, m in zip(arrs, fonds)])
    C = kmeans(pts, K, np.random.default_rng(5))
    C = C[np.argsort(C.sum(1))]
    with open(sys.argv[2], "w") as out:
        out.write("PAL = {\n" + "".join(f'    "{SYMBOLES[i]}": {tuple(int(v) for v in c.round())},\n'
                                        for i, c in enumerate(C)) + "}\n\n")
        for nom, a, m in zip(NOMS, arrs, fonds):
            lab = ((a[:, :, None] - C[None, None]) ** 2).sum(3).argmin(2)
            rows = ["".join("." if m[y, x] else SYMBOLES[lab[y, x]] for x in range(a.shape[1]))
                    for y in range(a.shape[0])]
            out.write(f'# {nom} : {a.shape[1]}x{a.shape[0]}\n' + "\n".join(rows) + "\n\n")


if __name__ == "__main__":
    main()

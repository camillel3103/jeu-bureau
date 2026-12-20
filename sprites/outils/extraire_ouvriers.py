"""Extrait les vues des ouvriers du niveau 11 (ou du boss intérimaire CRD) d'une planche de référence :
une ligne par personnage, 4 vues par ligne (face, dos, profil en marche regard à gauche, profil en marche
regard à droite), fond blanc. Écrit le texte (palette + vues) pour sprites/ouvriers.py ou sprites/boss_crd.py.

Usage : python3 -I extraire_ouvriers.py <planche.jpg> <sortie.txt> [K]

L'image de référence (fournie par Camille) n'est pas versionnée ; le texte produit est recopié dans le module
du sprite, qui devient la source (retouches en texte). Méthode, comme outils/extraire_colosse.py : réduction
par moyenne de zone (BOX) à la taille d'un collègue (figure de 60 px de haut, même échelle pour toutes les vues
d'une planche), fond blanc retiré (remplissage depuis le bord + liseré), puis quantification de chaque ligne
(un personnage) sur sa propre palette (k-means), triée du sombre au clair.
"""
import sys
from collections import deque
import numpy as np
from PIL import Image

SYMBOLES = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
HAUT = 60
NOMS = ["face", "dos", "profil_gauche", "profil_droite"]


def runs(v, mini):
    out, s = [], None
    for i, x in enumerate(list(v) + [False]):
        if x and s is None:
            s = i
        if not x and s is not None:
            if i - s > mini:
                out.append((s, i - 1))
            s = None
    return out


def boites(g):
    """Lignes de personnages, puis 4 vues par ligne : (ligne, x0, y0, x1, y1)."""
    m = g < 225
    out = []
    for (y0, y1) in runs(m.any(1), 40):
        bande = m[y0:y1 + 1]
        for (a, b) in runs(bande.any(0), 30):
            ys = np.where(bande[:, a:b + 1].any(1))[0]
            out.append((y0 + ys.min(), a, y0 + ys.max() + 1, b + 1))
    return out


def fond(a):
    h, w, _ = a.shape
    lum, sat = a.mean(2), a.max(2) - a.min(2)
    f = np.zeros((h, w), bool)
    q = deque([(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)])
    while q:
        y, x = q.popleft()
        if f[y, x] or lum[y, x] < 222 or sat[y, x] > 40:
            continue
        f[y, x] = True
        q.extend((y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= y + dy < h and 0 <= x + dx < w)
    fp = np.pad(f, 1, constant_values=True)
    b = fp[:-2, 1:-1] | fp[2:, 1:-1] | fp[1:-1, :-2] | fp[1:-1, 2:]
    f |= b & ~f & (lum > 185) & (sat < 30)                   # liseré clair d'anticrénelage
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
    K = int(sys.argv[3]) if len(sys.argv) > 3 else 20
    g = np.asarray(src.convert("L")).astype(float)
    bs = boites(g)
    assert len(bs) % 4 == 0, f"{len(bs)} vues trouvées"
    hmax = max(y1 - y0 for y0, _, y1, _ in bs)
    f = HAUT / hmax
    with open(sys.argv[2], "w") as out:
        for n in range(len(bs) // 4):
            arrs, fonds = [], []
            for (y0, x0, y1, x1) in bs[4 * n:4 * n + 4]:
                bx0, by0 = x0 - 2 / f, y0 - 1 / f
                tw, th = round((x1 - x0) * f) + 4, round((y1 - y0) * f) + 2
                crop = src.crop((round(bx0), round(by0), round(bx0 + tw / f), round(by0 + th / f)))
                a = np.asarray(crop.resize((tw, th), Image.BOX)).astype(float)
                arrs.append(a); fonds.append(fond(a))
            pts = np.concatenate([a[~m] for a, m in zip(arrs, fonds)])
            C = kmeans(pts, K, np.random.default_rng(5 + n))
            C = C[np.argsort(C.sum(1))]
            out.write(f"# ===== personnage {n + 1}\nPAL = {{\n" + "".join(
                f'    "{SYMBOLES[i]}": {tuple(int(v) for v in c.round())},\n' for i, c in enumerate(C)) + "}\n\n")
            for nom, a, m in zip(NOMS, arrs, fonds):
                lab = ((a[:, :, None] - C[None, None]) ** 2).sum(3).argmin(2)
                rows = ["".join("." if m[y, x] else SYMBOLES[lab[y, x]] for x in range(a.shape[1]))
                        for y in range(a.shape[0])]
                out.write(f'# {nom} : {a.shape[1]}x{a.shape[0]}\n' + "\n".join(rows) + "\n\n")


if __name__ == "__main__":
    main()

"""Photo -> souvenir en gros pixels (défilé de fin du niveau 5), sous forme de texte.

Usage :
  python3 -I pixeliser_photo.py <photo.png> <nom> <x0,y0,x1,y1> [pancarte=x0,y0,x1,y1] [largeur=128] [couleurs=24]
Écrit sur la sortie standard une entrée du dictionnaire SOUVENIRS de `souvenirs.py` (palette propre
à la photo + une lettre par pixel), à recopier dans ce module, qui devient la source.

La photo n'est JAMAIS versionnée (règle du projet : pas de photo des collègues dans le dépôt) ;
seul le texte produit l'est, comme pour les personnages.

Méthode (essai validé le 2026-12-16) : recadrage (bords du tirage), éclaircissement de 10 %,
contraste +5 %, réduction par moyenne de blocs (BOX) à la largeur visée, palette par k-means
(distance pondérée par la luminance perçue). Pas de renforcement des contours ni de nettoyage des
pixels isolés : sur une photo, ils font des taches sur les visages.
Pancarte (option) : l'écriture au feutre est effacée (pixels sombres remplacés par la médiane du
carton), puis réécrite en police pixel 5x7 (« FLOB + SEB » / « 4 LIFE »), sinon illisible.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageEnhance

SYMBOLES = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
P57 = {
    "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "I": ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    " ": ["...", "...", "...", "...", "...", "...", "..."],
}
LIGNES_PANCARTE = (("FLOB + SEB", 0.27), ("4 LIFE", 0.68))
FEUTRE = (38, 30, 26)
LUM = np.array([0.3, 0.59, 0.11])


def kmeans(px, k, iters=25, graine=1):
    rng = np.random.default_rng(graine)
    poids = np.sqrt(LUM) * 1.7
    x = px.astype(np.float64) * poids
    c = [x[rng.integers(len(x))]]
    for _ in range(1, k):                                 # initialisation k-means++
        d = np.min(((x[:, None, :] - np.array(c)[None]) ** 2).sum(-1), axis=1)
        c.append(x[rng.choice(len(x), p=d / d.sum())])
    c = np.array(c)
    for _ in range(iters):
        lab = np.argmin(((x[:, None, :] - c[None]) ** 2).sum(-1), axis=1)
        for j in range(k):
            if (lab == j).any():
                c[j] = x[lab == j].mean(0)
    return np.clip(np.round(c / poids), 0, 255).astype(int), lab


def effacer_feutre(img, boite):
    x0, y0, _, _ = boite
    zone = img.crop(boite)
    a = np.asarray(zone).astype(float)
    fond = np.asarray(zone.filter(ImageFilter.MedianFilter(21))).astype(float)
    m = a @ LUM < fond @ LUM - 12
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    a[m] = fond[m]
    img.paste(Image.fromarray(a.astype(np.uint8)), (x0, y0))


def ecrire(arr, x, y, txt, coul):
    for ch in txt:
        g = P57[ch]
        for j, ligne in enumerate(g):
            for i, c in enumerate(ligne):
                if c == "#":
                    arr[y + j, x + i] = coul
        x += len(g[0]) + 1


def main():
    src, nom, boite = sys.argv[1:4]
    opts = dict(a.split("=", 1) for a in sys.argv[4:])
    L, k = int(opts.get("largeur", 128)), int(opts.get("couleurs", 24))
    b = tuple(int(v) for v in boite.split(","))
    pan = tuple(int(v) for v in opts["pancarte"].split(",")) if "pancarte" in opts else None
    img = Image.open(src).convert("RGB")
    if pan:
        effacer_feutre(img, pan)
    img = img.crop(b)
    img = ImageEnhance.Brightness(img).enhance(1.10)
    img = ImageEnhance.Contrast(img).enhance(1.05)
    h = round(img.height * L / img.width)
    petit = np.asarray(img.resize((L, h), Image.BOX)).reshape(-1, 3)
    pal, lab = kmeans(petit, k)
    arr = pal[lab].reshape(h, L, 3)
    if pan:
        f = L / img.width
        px0, py0, px1, py1 = [(v - o) * f for v, o in zip(pan, (b[0], b[1], b[0], b[1]))]
        # restes d'encre à l'échelle finale, puis texte réécrit
        z = arr[int(py0) + 2:int(py1) - 2, int(px0) + 2:int(px1) - 2]
        lum = z @ LUM
        med = np.median(lum)
        for yy, xx in zip(*np.nonzero(lum < med - 10)):
            v = z[max(0, yy - 2):yy + 3, max(0, xx - 2):xx + 3].reshape(-1, 3)
            z[yy, xx] = v[np.argmin(np.abs(v @ LUM - med))]
        for t, fy in LIGNES_PANCARTE:
            w = sum(len(P57[c][0]) + 1 for c in t) - 1
            ecrire(arr, round((px0 + px1) / 2 - w / 2), round(py0 + fy * (py1 - py0) - 3.5), t, FEUTRE)
    # palette finale (couleurs réellement utilisées, triées par luminance)
    cols = sorted({tuple(int(v) for v in c) for c in arr.reshape(-1, 3)}, key=lambda c: (np.dot(c, LUM), c))
    sym = {c: SYMBOLES[i] for i, c in enumerate(cols)}
    print(f'    "{nom}": {{')
    print('        "pal": {' + ", ".join(f'"{sym[c]}": {c}' for c in cols) + "},")
    print('        "pixels": """')
    for y in range(h):
        print("".join(sym[tuple(int(v) for v in c)] for c in arr[y]))
    print('""".split(),')
    print("    },")


if __name__ == "__main__":
    main()

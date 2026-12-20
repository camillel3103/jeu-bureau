"""Captures satellite (dézoom de la scène finale) -> texte en gros pixels, recalées entre elles.

Usage :
  python3 -I pixeliser_satellite.py <capture1> ... <capture6> > ../satellite_donnees.py

Les 6 captures (application de cartes sur téléphone, 1080 x 2340, nord en haut) vont du toit du bureau
(barre d'échelle de 9 m) à la côte (20 km). Elles ne sont JAMAIS versionnées : seul le texte produit l'est.
La 7e image (Bretagne entière) est redessinée à part d'après un contour libre de droits
(outils/carte_bretagne.py).

Méthode :
  1. Zone utile de chaque capture : sous la barre de recherche, au-dessus des boutons (BOITE).
  2. Point bleu de position effacé (disque remplacé par la couleur médiane autour).
  3. Échelle de chaque capture lue sur sa barre (pixels mesurés, PPM) ; recalage de chaque capture dans la
     suivante par corrélation normalisée des gradients (FFT), avec un affinage d'échelle de ±5 %.
  4. Réduction par moyenne de blocs (BOX, facteur 6 : 180 px de large), palette de 32 couleurs par k-means.
  5. Repère du monde (mètres, x vers l'est, y vers le sud) : origine sur la 2CV du garage. La carte du jeu
     y est posée tournée de 180° (jardin au sud) : monde = -(carte - 2CV) / 64.
"""
import sys
import numpy as np
from PIL import Image

SYMBOLES = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
BOITE = (0, 240, 1080, 1700)
FACTEUR = 6
COULEURS = 32
# pixels par mètre (longueur de la barre d'échelle mesurée / longueur affichée) : 9 m, 50 m, 200 m, 900 m, 4 km, 20 km
PPM = [532 / 9, 529 / 50, 447 / 200, 540 / 900, 442 / 4000, 495 / 20000]
# 2CV du garage dans la capture 1 (zone utile) : bâtiment de 520 px de large centré en x = 560, façade sur
# rue en y = 190 ; la 2CV est à (436, 1770) sur la carte du jeu (façade en y = 1920, axe en x = 320)
S1 = PPM[0] / 64
ORIGINE_1 = (560 - (436 - 320) * S1, 190 + (1920 - 1770) * S1)
LUM = np.array([0.3, 0.59, 0.11])


def kmeans(px, k, iters=25, graine=1):
    rng = np.random.default_rng(graine)
    poids = np.sqrt(LUM) * 1.7
    x = px.astype(np.float64) * poids
    c = [x[rng.integers(len(x))]]
    for _ in range(1, k):
        d = np.min(((x[:, None, :] - np.array(c)[None]) ** 2).sum(-1), axis=1)
        c.append(x[rng.choice(len(x), p=d / d.sum())])
    c = np.array(c)
    for _ in range(iters):
        lab = np.argmin(((x[:, None, :] - c[None]) ** 2).sum(-1), axis=1)
        for j in range(k):
            if (lab == j).any():
                c[j] = x[lab == j].mean(0)
    return np.clip(np.round(c / poids), 0, 255).astype(int), lab


def effacer_point_bleu(a):
    """Point de position (disque bleu vif cerclé de blanc) -> couleur médiane autour."""
    b, r = a[..., 2].astype(int), a[..., 0].astype(int)
    bleu = (b > 200) & (b - r > 120)
    if bleu.sum() < 50:
        return
    ys, xs = np.nonzero(bleu)
    cy, cx = ys.mean(), xs.mean()
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    r = np.hypot(yy - cy, xx - cx)
    dehors = (r > 58) & (r < 72)
    # halo translucide (précision) : teinte retirée en gardant le relief ; disque et cerclage : relief voisin
    # recopié (130 px plus à gauche)
    halo = (r > 30) & (r <= 56)
    a[halo] = np.clip(a[halo] + (a[dehors].mean(0) - a[halo].mean(0)), 0, 255)
    ys, xs = np.nonzero(r <= 30)
    a[ys, xs] = a[ys, xs - 130]


def grad(a):
    l = a @ LUM
    gx, gy = np.zeros_like(l), np.zeros_like(l)
    gx[:, 1:-1] = l[:, 2:] - l[:, :-2]
    gy[1:-1] = l[2:] - l[:-2]
    return np.hypot(gx, gy)


def ncc(I, T):
    H, W = I.shape
    h, w = T.shape
    T = T - T.mean()
    T /= np.sqrt((T ** 2).sum())
    S = (1 << int(np.ceil(np.log2(H + h))), 1 << int(np.ceil(np.log2(W + w))))
    c = np.fft.irfft2(np.fft.rfft2(I, S) * np.fft.rfft2(T[::-1, ::-1], S), S)[h - 1:H, w - 1:W]
    c1 = np.cumsum(np.cumsum(np.pad(I, ((1, 0), (1, 0))), 0), 1)
    c2 = np.cumsum(np.cumsum(np.pad(I * I, ((1, 0), (1, 0))), 0), 1)
    s = lambda C: C[h:, w:] - C[:-h, w:] - C[h:, :-w] + C[:-h, :-w]
    m, v = s(c1) / (h * w), s(c2) / (h * w)
    return c / np.sqrt(np.maximum(v - m * m, 1e-9) * h * w)


def recaler(a, b, r0):
    """Position (coin haut gauche) et échelle de la capture a dans la capture b."""
    gb = grad(b.astype(float))
    meilleur = None
    for f in np.linspace(0.95, 1.05, 11):
        r = r0 * f
        w, h = round(a.shape[1] * r), round(a.shape[0] * r)
        t = np.asarray(Image.fromarray(a).resize((w, h), Image.BOX)).astype(float)
        c = ncc(gb, grad(t))
        y, x = np.unravel_index(np.argmax(c), c.shape)
        if meilleur is None or c.max() > meilleur[0]:
            meilleur = (c.max(), x, y, w / a.shape[1], h / a.shape[0])
    score, x, y, rx, ry = meilleur
    return (float(x), float(y)), (rx + ry) / 2, float(score)


def main():
    caps = []
    for src in sys.argv[1:7]:
        a = np.array(Image.open(src).convert("RGB").crop(BOITE))
        effacer_point_bleu(a)
        caps.append(a)
    # chaîne de recalage : origine (2CV) et échelle de chaque capture
    origines, ppm, scores = [ORIGINE_1], [PPM[0]], []
    for k in range(5):
        (x, y), r, sc = recaler(caps[k], caps[k + 1], PPM[k + 1] / PPM[k])
        ox, oy = origines[-1]
        origines.append((x + ox * r, y + oy * r))
        ppm.append(ppm[-1] * r)
        scores.append(sc)
    print('"""Captures satellite pixellisées du dézoom final (générées par outils/pixeliser_satellite.py).')
    print()
    print("Une entrée par capture, du toit du bureau à la côte : palette + une lettre par pixel ; m_px = mètres par")
    print("pixel ; coin = position du coin haut gauche dans le monde (mètres, x vers l'est, y vers le sud, origine")
    print("sur la 2CV du garage). Images © Google : mention affichée pendant le dézoom. Captures jamais versionnées.")
    print("Scores de recalage (corrélation) : " + ", ".join(f"{s:.2f}" for s in scores) + ".")
    print('"""')
    print("SATELLITES = [")
    for k, a in enumerate(caps):
        h, w = a.shape[0] // FACTEUR, a.shape[1] // FACTEUR
        petit = np.asarray(Image.fromarray(a).resize((w, h), Image.BOX)).reshape(-1, 3)
        pal, lab = kmeans(petit, COULEURS)
        arr = pal[lab].reshape(h, w, 3)
        cols = sorted({tuple(int(v) for v in c) for c in arr.reshape(-1, 3)}, key=lambda c: (np.dot(c, LUM), c))
        sym = {c: SYMBOLES[i] for i, c in enumerate(cols)}
        m_px = FACTEUR / ppm[k]
        ox, oy = origines[k]
        print("    {")
        print(f'        "m_px": {m_px:.6g}, "coin": ({-ox / ppm[k]:.6g}, {-oy / ppm[k]:.6g}),')
        print('        "pal": {' + ", ".join(f'"{sym[c]}": {c}' for c in cols) + "},")
        print('        "pixels": """')
        for y in range(h):
            print("".join(sym[tuple(int(v) for v in c)] for c in arr[y]))
        print('""".split(),')
        print("    },")
    print("]")


if __name__ == "__main__":
    main()

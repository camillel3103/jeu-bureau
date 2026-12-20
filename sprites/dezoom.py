"""Dézoom de la scène finale : du garage à la Bretagne entière.

Couches, de la plus fine à la plus large :
  - 6 captures satellite pixellisées et recalées (satellite_donnees.py, par outils/pixeliser_satellite.py) ;
  - la Bretagne redessinée d'après le masque Natural Earth (bretagne_donnees.py, par outils/carte_bretagne.py) :
    mer bleue plus sombre près des côtes, bocage en verts mêlés, plages par endroits (bruit déterministe).
Repère du monde : mètres, x vers l'est, y vers le sud, origine sur la 2CV du garage.

Relancer ce fichier pour régénérer :
  - dezoom.png : planche 1x des 7 couches côte à côte (2 px d'écart) ;
  - dezoom_apercu.png : aperçu (Bretagne x2 avec les emprises des captures) ;
  - ../jeu/donnees/dezoom.js : rectangle de chaque couche, mètres par pixel, coin dans le monde, bureau.
"""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from satellite_donnees import SATELLITES
from bretagne_donnees import MASQUE, M_PX, COIN, BUREAU

ICI = Path(__file__).parent
ECART = 2

# couleurs reprises de la dernière capture (mer du large, hauts-fonds, bocage)
MER = [(39, 82, 90), (57, 90, 120), (70, 96, 145), (79, 99, 158), (74, 93, 152)]   # côte -> large
TERRE = [(50, 70, 51), (62, 83, 61), (72, 93, 69), (81, 93, 71), (88, 105, 80), (98, 111, 87), (108, 114, 91)]
PLAGE = (176, 164, 126)
ROCHE = (120, 123, 99)
VILLE = (132, 137, 117)


def bruit(w, h, cellule, graine):
    """Bruit de valeur lissé (bilinéaire), dans [0, 1]."""
    rng = np.random.default_rng(graine)
    gw, gh = w // cellule + 2, h // cellule + 2
    g = rng.random((gh, gw))
    y, x = np.mgrid[:h, :w] / cellule
    x0, y0 = x.astype(int), y.astype(int)
    fx, fy = x - x0, y - y0
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    a = g[y0, x0] * (1 - fx) + g[y0, x0 + 1] * fx
    b = g[y0 + 1, x0] * (1 - fx) + g[y0 + 1, x0 + 1] * fx
    return a * (1 - fy) + b * fy


def decale(a, dy, dx):
    """Décalage sans enroulement (les bords se prolongent)."""
    p = np.pad(a, 1, mode="edge")
    return p[1 - dy:1 - dy + a.shape[0], 1 - dx:1 - dx + a.shape[1]]


def distance(terre):
    """Distance (en px, 8-connexe) de chaque pixel à la côte, des deux côtés."""
    d = np.full(terre.shape, 99, int)
    bord = np.zeros_like(terre)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            bord |= decale(terre, dy, dx) != terre
    d[bord] = 1
    front = bord
    for k in range(2, 40):
        v = np.zeros_like(front)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                v |= decale(front, dy, dx)
        v &= d == 99
        d[v] = k
        front = v
    return d


def bretagne():
    terre = np.array([[c == "#" for c in ligne] for ligne in MASQUE])
    h, w = terre.shape
    d = distance(terre)
    rng = np.random.default_rng(7)
    fin = rng.random((h, w))
    gros = bruit(w, h, 9, 1) * 0.7 + bruit(w, h, 3, 2) * 0.3
    villes = bruit(w, h, 5, 3)
    img = np.zeros((h, w, 3), int)
    # mer : dégradé selon la distance à la côte, tramé par le bruit fin
    m = d + (fin - 0.5) * 1.6
    idx = np.select([m < 1.6, m < 3.2, m < 6, m < 24], [0, 1, 2, 3], 4)
    img[~terre] = np.array(MER)[idx[~terre]]
    # terre : verts mêlés (bocage), quelques taches de ville, plages et rochers sur la côte
    t = np.clip(gros + (fin - 0.5) * 0.35, 0, 0.999)
    img[terre] = np.array(TERRE)[(t[terre] * len(TERRE)).astype(int)]
    ville = terre & (villes > 0.8) & (fin > 0.55) & (d > 1)
    img[ville] = VILLE
    cote = terre & (d == 1)
    plage = cote & (bruit(w, h, 4, 4) > 0.58)
    img[cote & ~plage & (fin > 0.6)] = ROCHE
    img[plage] = PLAGE
    return Image.fromarray(img.astype(np.uint8))


def rendu(s):
    rows = s["pixels"]
    im = Image.new("RGB", (len(rows[0]), len(rows)))
    im.putdata([s["pal"][c] for r in rows for c in r])
    return im


def main():
    couches = [(rendu(s), s["m_px"], s["coin"]) for s in SATELLITES]
    couches.append((bretagne(), M_PX, COIN))
    W = sum(im.width for im, _, _ in couches) + ECART * (len(couches) - 1)
    H = max(im.height for im, _, _ in couches)
    planche = Image.new("RGB", (W, H), (0, 0, 0))
    infos, x = [], 0
    for k, (im, m_px, coin) in enumerate(couches):
        planche.paste(im, (x, 0))
        infos.append({"x": x, "y": 0, "w": im.width, "h": im.height, "m_px": m_px, "coin": list(coin),
                      "google": k < len(SATELLITES)})
        x += im.width + ECART
    planche.save(ICI / "dezoom.png")
    # aperçu : Bretagne x2 et emprises des captures
    br, _, _ = couches[-1]
    ap = br.resize((br.width * 2, br.height * 2), Image.NEAREST)
    d = ImageDraw.Draw(ap)
    for im, m_px, coin in couches[:-1]:
        x0 = (coin[0] - COIN[0]) / M_PX * 2
        y0 = (coin[1] - COIN[1]) / M_PX * 2
        d.rectangle([x0, y0, x0 + im.width * m_px / M_PX * 2, y0 + im.height * m_px / M_PX * 2], outline=(255, 60, 60))
    ap.save(ICI / "dezoom_apercu.png")
    js = ICI.parent / "jeu" / "donnees" / "dezoom.js"
    js.write_text("// généré par sprites/dezoom.py : couches du dézoom final dans sprites/dezoom.png (de la plus fine à la\n"
                  "// plus large) ; monde en mètres, x vers l'est, y vers le sud, origine sur la 2CV du garage.\n"
                  f"window.DEZOOM = {json.dumps({'couches': infos, 'bureau': list(BUREAU)})};\n", encoding="utf-8")
    print("OK", W, H, len(infos))


if __name__ == "__main__":
    main()

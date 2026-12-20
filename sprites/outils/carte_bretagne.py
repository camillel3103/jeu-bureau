"""Carte de la Bretagne (fin du dézoom final) : masque terre / mer en texte, d'après Natural Earth.

Usage :
  python3 -I carte_bretagne.py <ne_10m_land.geojson> <ne_10m_minor_islands.geojson> > ../bretagne_donnees.py

Natural Earth (naturalearthdata.com) est dans le domaine public : aucune mention n'est exigée. Les fichiers
GeoJSON ne sont pas versionnés ; seul le masque produit l'est.

Méthode :
  1. Projection de Mercator (celle des applications de cartes), ramenée en mètres au sol à la latitude du
     bureau ; repère du monde de satellite_donnees.py (x vers l'est, y vers le sud, origine sur la 2CV).
  2. Position du bureau : estimée (BUREAU), puis corrigée en recalant le masque Natural Earth sur la terre et
     la mer de la dernière capture satellite (20 km), par recherche du décalage qui maximise l'accord.
  3. Masque final : 1 px = M_PX m, sur l'emprise EMPRISE (lon, lat), terre « # » et mer « . ».
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from satellite_donnees import SATELLITES  # noqa: E402

R = 6378137.0
BUREAU = (-2.005, 48.645)                 # (lon, lat) estimés, corrigés par recalage
EMPRISE = (-6.2, 44.4, 0.6, 51.8)         # lon0, lat0, lon1, lat1 : Bretagne, Manche, sud de l'Angleterre
M_PX = 1500.0
SUR = 3                                   # suréchantillonnage du tracé des polygones


def merc(lat):
    return math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))


def projeteur(lon0, lat0):
    c = math.cos(math.radians(lat0))
    m0 = merc(lat0)
    return lambda lon, lat: (R * math.radians(lon - lon0) * c, -R * (merc(lat) - m0) * c)


def anneaux(fichiers, emprise):
    x0, y0, x1, y1 = emprise
    for f in fichiers:
        for feat in json.load(open(f))["features"]:
            g = feat["geometry"]
            polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
            for poly in polys:
                ext = poly[0]
                lons = [p[0] for p in ext]
                lats = [p[1] for p in ext]
                if max(lons) < x0 or min(lons) > x1 or max(lats) < y0 or min(lats) > y1:
                    continue
                yield poly


def masque(polys, proj, coin, m_px, w, h):
    """Terre (fraction de 0 à 1) sur une grille w x h de m_px mètres, coin haut gauche en mètres."""
    im = Image.new("L", (w * SUR, h * SUR), 0)
    d = ImageDraw.Draw(im)
    k = SUR / m_px
    for poly in polys:
        for i, ring in enumerate(poly):
            pts = []
            for lon, lat in ring:
                x, y = proj(lon, lat)
                pts.append(((x - coin[0]) * k, (y - coin[1]) * k))
            if len(pts) > 2:
                d.polygon(pts, fill=255 if i == 0 else 0)
    return np.asarray(im.resize((w, h), Image.BOX)) / 255.0


def mer_satellite(sat):
    pal = {s: np.array(c) for s, c in sat["pal"].items()}
    a = np.array([[pal[s] for s in ligne] for ligne in sat["pixels"]]).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (b > g + 2) & (b > r + 12)


def main():
    polys = list(anneaux(sys.argv[1:3], (-8, 43, 2, 53)))
    sat = SATELLITES[-1]
    mer = mer_satellite(sat)
    h, w = mer.shape
    terre_sat = ~mer
    # masque Natural Earth fin (sur une emprise élargie), puis recherche du décalage
    pas = sat["m_px"] / 2
    marge = 12000.0
    proj = projeteur(*BUREAU)
    coin = (sat["coin"][0] - marge, sat["coin"][1] - marge)
    W, H = int(w * 2 + 2 * marge / pas), int(h * 2 + 2 * marge / pas)
    fin = masque(polys, proj, coin, pas, W, H)
    n = int(marge / pas)
    meilleur = None
    for dy in range(0, 2 * n + 1):
        for dx in range(0, 2 * n + 1):
            z = fin[dy:dy + 2 * h, dx:dx + 2 * w].reshape(h, 2, w, 2).mean((1, 3)) > 0.5
            accord = (z == terre_sat).mean()
            if meilleur is None or accord > meilleur[0]:
                meilleur = (accord, dx, dy)
    accord, dx, dy = meilleur
    # le monde vu par Natural Earth est décalé de (dx - n, dy - n) pas : on déplace le bureau d'autant
    ddx, ddy = (dx - n) * pas, (dy - n) * pas
    # inversion de la projection pour le nouveau bureau (x vers l'est, y vers le sud)
    c = math.cos(math.radians(BUREAU[1]))
    lon_b = BUREAU[0] + math.degrees(ddx / (R * c))
    lat_b = math.degrees(2 * math.atan(math.exp(merc(BUREAU[1]) - ddy / (R * c))) - math.pi / 2)
    proj = projeteur(lon_b, lat_b)
    # masque final
    lon0, lat0, lon1, lat1 = EMPRISE
    xa, ya = proj(lon0, lat1)
    xb, yb = proj(lon1, lat0)
    W, H = round((xb - xa) / M_PX), round((yb - ya) / M_PX)
    m = masque(polys, proj, (xa, ya), M_PX, W, H) > 0.5
    print('"""Carte de la Bretagne du dézoom final : masque terre (#) / mer (.), généré par outils/carte_bretagne.py.')
    print()
    print("Source : Natural Earth 1:10 m (terres et petites îles), domaine public. Projection de Mercator ramenée en")
    print("mètres au sol à la latitude du bureau ; repère du monde de satellite_donnees.py (origine sur la 2CV).")
    print(f"Bureau recalé sur la dernière capture satellite : décalage ({ddx:.0f}, {ddy:.0f}) m, accord {accord:.3f}.")
    print('"""')
    print(f"BUREAU = ({lon_b:.5f}, {lat_b:.5f})")
    print(f"M_PX = {M_PX:g}")
    print(f"COIN = ({xa:.0f}, {ya:.0f})")
    print('MASQUE = """')
    for ligne in m:
        print("".join("#" if v else "." for v in ligne))
    print('""".split()')


if __name__ == "__main__":
    main()

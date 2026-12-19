"""Archives du niveau 10 (« Les Bricoleurs du Dimanche ») : la brassée que le colosse porte sur la tête et
le tas qui étaye la charpente au milieu de l'étage, en 5 stades (de 0,8 à 2 m de diamètre).

Dessin par script, sans référence : cartons d'archives kraft (étiquette blanche, poignée), boîtes bleues,
classeurs de couleur (dos à anneau et étiquette), chemises et feuilles qui dépassent ; vue 3/4 (dessus
décalé vers le haut, face avant plus sombre), lumière en haut à gauche, contour sombre teinté.

Produit :
  archives_sprites.png   atlas (brassée, tas_1 à tas_5) + archives_sprites_x4.png (vérification)
  ../jeu/donnees/archives.js   window.ARCHIVES = rectangles de l'atlas, ancre au sol de chaque stade du
                               tas (milieu du bas de l'empreinte), rayon de l'empreinte (collisions),
                               ancrage de la pile du colosse (colosse03.json) et de la main de Camille
                               (tasse de café, marche)
Relancer ce fichier pour régénérer.
"""
import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

import collegue14
from agents import ancrages

ICI = Path(__file__).parent
TRANSP = (0, 0, 0, 0)
M = 64                                   # 1 m en px de carte

# (dessus, face, contour, détail)
KRAFT = ((214, 178, 122), (178, 140, 88), (96, 70, 40), (246, 242, 230))
BLEU = ((120, 150, 196), (86, 112, 160), (40, 52, 84), (236, 240, 248))
GRIS = ((200, 200, 196), (160, 160, 156), (82, 82, 84), (250, 250, 246))
CLASSEURS = [((70, 110, 190), (46, 78, 150)), ((196, 60, 54), (150, 38, 36)), ((60, 150, 90), (38, 110, 62)),
             ((52, 52, 60), (30, 30, 36)), ((230, 190, 60), (190, 150, 30))]
FEUILLE = (248, 246, 238)


def assombrir(c, k=0.55):
    return tuple(round(v * k) for v in c[:3])


def carton(d, x, y, w, p, h, cols):
    """Carton vu en 3/4 : (x, y) = coin bas gauche de la face avant ; w largeur, p profondeur, h hauteur."""
    dessus, face, cont, det = cols
    d.rectangle([x, y - h - p, x + w - 1, y - h - 1], fill=dessus, outline=cont)     # dessus
    d.rectangle([x, y - h, x + w - 1, y - 1], fill=face, outline=cont)              # face avant
    d.line([(x + 1, y - h - p + 1), (x + w - 3, y - h - p + 1)], fill=tuple(min(255, v + 22) for v in dessus))
    if w >= 10 and h >= 6:                                                           # étiquette, poignée
        ex = x + w // 2 - 3
        d.rectangle([ex, y - h + 2, ex + 5, y - h + 4], fill=det)
        if h >= 8:
            d.rectangle([x + w // 2 - 2, y - 4, x + w // 2 + 1, y - 3], fill=assombrir(face, 0.6))


def classeur(d, x, y, w, h, cols):
    """Classeur couché, dos vers nous : (x, y) = coin bas gauche ; anneau et étiquette sur le dos."""
    dessus, face = cols
    cont = assombrir(face, 0.5)
    d.rectangle([x, y - h - 3, x + w - 1, y - h - 1], fill=FEUILLE, outline=cont)    # tranche des feuilles
    d.rectangle([x, y - h, x + w - 1, y - 1], fill=face, outline=cont)
    d.line([(x + 1, y - h + 1), (x + w - 2, y - h + 1)], fill=dessus)
    if w >= 10:
        d.rectangle([x + 3, y - h + 2, x + 6, y - 2], fill=(240, 238, 228))           # étiquette
        d.ellipse([x + w - 5, y - h // 2 - 2, x + w - 3, y - h // 2], fill=(220, 220, 224))


def chemise(d, x, y, w, couleur):
    """Chemise cartonnée avec feuilles qui dépassent (posée à plat)."""
    d.polygon([(x + 2, y - 5), (x + w - 3, y - 6), (x + w - 1, y - 1), (x, y)], fill=FEUILLE, outline=(150, 146, 136))
    d.rectangle([x, y - 3, x + w - 1, y], fill=couleur, outline=assombrir(couleur, 0.55))


def objet_au_hasard(d, x, y, rnd, echelle=1.0):
    t = rnd.random()
    if t < 0.42:
        w, p, h = round(rnd.randint(14, 18) * echelle), round(rnd.randint(6, 8) * echelle), round(rnd.randint(9, 11) * echelle)
        carton(d, x - w // 2, y, w, p, h, rnd.choice([KRAFT, KRAFT, BLEU, GRIS]))
    elif t < 0.78:
        w, h = round(rnd.randint(14, 18) * echelle), round(rnd.randint(5, 6) * echelle)
        classeur(d, x - w // 2, y, w, h, rnd.choice(CLASSEURS))
    else:
        w = round(rnd.randint(12, 16) * echelle)
        chemise(d, x - w // 2, y, w, rnd.choice([(230, 200, 90), (120, 170, 220), (220, 120, 110), (150, 200, 140)]))


def brassee():
    """Pile portée sur la tête : environ la taille du colosse (largeur ~70 px, hauteur ~76 px)."""
    W, H = 80, 84
    im = Image.new("RGBA", (W, H), TRANSP)
    d = ImageDraw.Draw(im)
    rnd = random.Random(10)
    y = H - 1
    largeurs = [62, 64, 58, 60, 54, 56, 50, 46, 42]
    for i, lw in enumerate(largeurs):
        dx = rnd.randint(-3, 3)
        x = (W - lw) // 2 + dx
        if i % 3 == 1:                                         # rangée de classeurs
            n = lw // 16
            for k in range(n):
                classeur(d, x + k * 16, y, 16, 6, rnd.choice(CLASSEURS))
            y -= 9
        elif i % 3 == 2 and i < 8:                             # chemises et feuilles
            for k in range(lw // 14):
                chemise(d, x + k * 14, y, 14, rnd.choice([(230, 200, 90), (120, 170, 220), (220, 120, 110)]))
            y -= 4
        else:                                                  # rangée de cartons
            n = max(1, lw // 20)
            for k in range(n):
                carton(d, x + k * (lw // n), y, lw // n - 1, 6, 10, rnd.choice([KRAFT, KRAFT, BLEU, GRIS]))
            y -= 11
    # feuilles volantes qui dépassent
    for _ in range(5):
        fx, fy = rnd.randint(8, W - 16), rnd.randint(12, H - 20)
        d.polygon([(fx, fy), (fx + 7, fy - 2), (fx + 8, fy + 3), (fx + 1, fy + 5)], fill=FEUILLE, outline=(150, 146, 136))
    bb = im.getbbox()
    return im.crop((0, bb[1], W, H))


def tas(stade):
    """Tas au sol, stade 1 à 5 : diamètre de 0,8 à 2 m, hauteur croissante (vue 3/4)."""
    D = round((0.8 + 0.3 * (stade - 1)) * M)
    Hh = [26, 42, 58, 74, 92][stade - 1]                       # hauteur dessinée du sommet (px)
    prof = round(D * 0.55)                                     # profondeur de l'empreinte vue en 3/4
    W, H = D + 24, prof + Hh + 30
    im = Image.new("RGBA", (W, H), TRANSP)
    d = ImageDraw.Draw(im)
    cx, sol = W // 2, H - 6                                    # milieu du bas de l'empreinte
    cy = sol - prof // 2
    d.ellipse([cx - D // 2 - 3, cy - prof // 2 + 2, cx + D // 2 + 5, cy + prof // 2 + 6], fill=(0, 0, 0, 70))   # ombre
    rnd = random.Random(100 + stade)
    objets = []
    for _ in range(int(14 * stade ** 1.5)):
        a, r = rnd.uniform(0, 6.283), rnd.random() ** 0.6
        ox, oy = r * D / 2 * 0.92 * math.cos(a), r * prof / 2 * 0.92 * math.sin(a)
        z = (1 - r) * Hh * rnd.uniform(0.75, 1.0)
        objets.append((oy, z, ox))
    objets.sort(key=lambda o: (o[0] - o[1] * 0.08, o[1]))
    for oy, z, ox in objets:
        objet_au_hasard(d, round(cx + ox), round(cy + oy - z) + 6, rnd)
    bb = im.getbbox()
    im = im.crop((0, bb[1], W, H))
    return im, [cx, sol - bb[1]], D // 2, prof // 2


def main():
    imgs, ancres, rayons = {"brassee": brassee()}, {}, {}
    for s in range(1, 6):
        im, a, rx, ry = tas(s)
        imgs[f"tas_{s}"] = im
        ancres[f"tas_{s}"] = a
        rayons[f"tas_{s}"] = [rx, ry]
    x, rects, h = 0, {}, 0
    for nom, im in imgs.items():
        rects[nom] = [x, 0, im.width, im.height]
        x += im.width + 2
        h = max(h, im.height)
    out = Image.new("RGBA", (x, h), TRANSP)
    for nom, (ox, oy, _, _) in rects.items():
        out.alpha_composite(imgs[nom], (ox, oy))
    out.save(ICI / "archives_sprites.png")
    fond = Image.new("RGBA", out.size, (64, 120, 120, 255))       # moquette de l'étage
    fond.alpha_composite(out)
    fond.resize((out.width * 4, out.height * 4), Image.NEAREST).save(ICI / "archives_sprites_x4.png")
    colosse = json.loads((ICI / "colosse03.json").read_text())
    data = {"rects": rects, "ancres": ancres, "rayons": rayons, "colosse": colosse,
            "mains": {"14": ancrages(14, collegue14)}}
    js = ("// Généré par sprites/archives.py : ne pas modifier à la main.\n"
          "// rects : atlas archives_sprites.png ; ancres : milieu du bas de l'empreinte du tas (px de l'image) ;\n"
          "// rayons : demi-axes de l'empreinte au sol ; colosse : cadre, pieds et ancrage de la pile (colosse03.json) ;\n"
          "// mains[14][dir][colonne] : bas de la main de Camille (tasse), marche.\n"
          "window.ARCHIVES = " + json.dumps(data, separators=(",", ":")) + ";\n")
    (ICI.parent / "jeu" / "donnees" / "archives.js").write_text(js)
    print("OK", out.size)


if __name__ == "__main__":
    main()

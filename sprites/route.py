"""Sprites du niveau 7 (Alexandre K, « Un travail d'équipe ») : la route et l'arrivée au Rosais.

Produit :
  - `route_sprites.png` : atlas (2CV d'Arnaud, voitures de la ville vues de dessus, nez au nord,
    tracteur, toupie béton, Guillaume couché sur le toit, banane, peau de banane, Guillaume en
    trottinette de profil, chutes, chapeau seul ; « _g » = miroir) ;
  - `route_sprites_x2.png` : contrôle agrandi ;
  - `../jeu/donnees/route_sprites.js` : `window.ROUTE_SPRITES` = { nom: [x, y, l, h, ...] } et les
    caractéristiques des véhicules (taille de la caisse, feux, vitesse).

Échelle : sur la route, les véhicules sont dessinés au facteur K = 0,72 de l'échelle des cartes (64 px = 1 m),
pour laisser de la place entre les voitures (retouche de Camille du 2026-12-17 : « il n'y a pas la place où
passer »). Les coordonnées de dessin restent écrites en pixels « pleine échelle » et passent par `Ech`.
La 2CV et Guillaume couché existent aussi à pleine échelle (`deux_cv`, `guillaume_toit_0`…) pour le garage.
Les véhicules portent leur ombre (décalée de 4, 5 px) : la caisse est le rectangle (0, 0, l, h).
La 2CV reprend le dessin de `maps/rdc_map.py` (`deux_cv`), au pixel près.
Guillaume en trottinette part du profil debout de `collegue12.py` (texte des vues), sans chapeau
pour la 2e chute (le chapeau s'envole : sprite à part, ramené d'un geste du bâton).
"""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

import perso48
import collegue12 as G

ICI = Path(__file__).parent
OMBRE = (4, 5)
K = 0.72                    # échelle des véhicules sur la route


class Ech:
    """ImageDraw dont toutes les coordonnées (et rayons, épaisseurs) sont multipliées par k."""

    def __init__(self, im, k=1.0):
        self.d, self.k = ImageDraw.Draw(im), k

    def _v(self, v):
        return int(round(v * self.k))

    def _pts(self, pts):
        if pts and isinstance(pts[0], (tuple, list)):
            return [(self._v(x), self._v(y)) for x, y in pts]
        return [self._v(v) for v in pts]

    def _box(self, b):
        x0, y0, x1, y1 = [self._v(v) for v in b]
        return [x0, y0, max(x0, x1), max(y0, y1)]

    def _w(self, kw):
        if "width" in kw:
            kw = dict(kw, width=max(1, self._v(kw["width"])))
        return kw

    def rounded_rectangle(self, b, r, **kw):
        self.d.rounded_rectangle(self._box(b), max(1, self._v(r)), **self._w(kw))

    def rectangle(self, b, **kw):
        self.d.rectangle(self._box(b), **kw)

    def ellipse(self, b, **kw):
        self.d.ellipse(self._box(b), **kw)

    def line(self, pts, **kw):
        self.d.line(self._pts(pts), **self._w(kw))

    def polygon(self, pts, **kw):
        self.d.polygon(self._pts(pts), **kw)

    def arc(self, b, a0, a1, **kw):
        self.d.arc(self._box(b), a0, a1, **self._w(kw))

    def point(self, pts, **kw):
        self.d.point(self._pts(pts if isinstance(pts, list) else [pts]), **kw)


def toile(w, h, k):
    return Image.new("RGBA", (int(round(w * k)), int(round(h * k))), (0, 0, 0, 0))


def fonce(c, k=0.7):
    return tuple(max(0, int(v * k)) for v in c[:3])


def clair(c, k=1.25):
    return tuple(min(255, int(v * k + 8)) for v in c[:3])


def avec_ombre(car, a=80):
    """Ajoute l'ombre portée (silhouette sombre décalée) sous la caisse."""
    w, h = car.size
    out = Image.new("RGBA", (w + OMBRE[0], h + OMBRE[1]), (0, 0, 0, 0))
    sh = Image.new("RGBA", car.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, a), (0, 0), car)
    out.alpha_composite(sh, OMBRE)
    out.alpha_composite(car, (0, 0))
    return out


# ======================= 2CV D'ARNAUD (copie de rdc_map.deux_cv) =======================
RED, RED_L, RED_D = (150, 28, 38), (190, 52, 60), (104, 16, 24)
BLK, BLK_L = (30, 30, 34), (64, 64, 72)
CHROME, CHROME_D = (214, 218, 222), (140, 146, 152)


def deux_cv(recul=False, k=1.0):
    car = toile(95, 245, k)
    c = Ech(car, k)
    c.rounded_rectangle([1, 14, 30, 84], 12, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([64, 14, 93, 84], 12, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([2, 168, 28, 236], 10, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([66, 168, 92, 236], 10, fill=BLK, outline=(10, 10, 12))
    for (a, b_) in [((6, 20), (12, 70)), ((70, 20), (76, 70))]:
        c.line([a, b_], fill=BLK_L, width=2)
    c.rounded_rectangle([12, 70, 82, 238], 10, fill=RED, outline=(60, 8, 12))
    c.line([(14, 76), (14, 230)], fill=RED_L, width=2)
    c.line([(80, 76), (80, 230)], fill=RED_D, width=2)
    c.rounded_rectangle([26, 6, 68, 88], 10, fill=RED, outline=(60, 8, 12))
    c.line([(47, 10), (47, 86)], fill=RED_L, width=1)
    c.line([(36, 14), (36, 84)], fill=RED_D)
    c.line([(58, 14), (58, 84)], fill=RED_D)
    c.rectangle([31, 6, 63, 12], fill=(40, 40, 44), outline=CHROME_D)
    c.polygon([(43, 9), (47, 7), (51, 9)], outline=CHROME)
    for hx in (15, 79):
        c.ellipse([hx - 8, 12, hx + 8, 28], fill=CHROME, outline=CHROME_D)
        c.ellipse([hx - 5, 15, hx + 5, 25], fill=(250, 240, 190))
    c.rounded_rectangle([14, 0, 80, 5], 2, fill=CHROME, outline=CHROME_D)
    c.rounded_rectangle([14, 239, 80, 244], 2, fill=CHROME, outline=CHROME_D)
    c.polygon([(20, 90), (74, 90), (78, 108), (16, 108)], fill=(150, 196, 214), outline=(50, 60, 66))
    c.line([(26, 94), (36, 104)], fill=(230, 244, 250), width=2)
    c.rounded_rectangle([18, 108, 76, 214], 6, fill=BLK, outline=(10, 10, 12))
    for y in range(116, 212, 12):
        c.line([(20, y), (74, y)], fill=BLK_L)
    c.rectangle([30, 200, 64, 212], fill=(120, 150, 166), outline=(40, 46, 50))
    c.rectangle([8, 94, 14, 99], fill=CHROME, outline=CHROME_D)
    c.rectangle([80, 94, 86, 99], fill=CHROME, outline=CHROME_D)
    feu = (255, 250, 236) if recul else (230, 60, 50)   # marche arrière : feux blancs
    c.rectangle([6, 230, 14, 236], fill=feu, outline=(120, 20, 20))
    c.rectangle([80, 230, 88, 236], fill=feu, outline=(120, 20, 20))
    return car


# ======================= VOITURES DE LA VILLE =======================
VITRE, VITRE_C, VITRE_D = (112, 146, 168), (196, 222, 236), (60, 78, 92)
PNEU = (28, 28, 32)
PHARE, FEU_AR = (250, 244, 210), (214, 44, 40)


def roues(c, w, h, ys, ep=4, lg=None):
    lg = lg or max(26, int(h * 0.15))
    for y in ys:
        for x0 in (0, w - ep):
            c.rounded_rectangle([x0, y, x0 + ep, y + lg], 2, fill=PNEU)


def voiture(w, h, col, forme="citadine", k=K):
    """Voiture vue de dessus, nez en haut. Proportions en fraction de la longueur."""
    car = toile(w, h, k)
    c = Ech(car, k)
    out = fonce(col, 0.45)
    if forme == "utilitaire":
        pare, toit, lun = (0.10, 0.19), (0.19, 0.99), None
    elif forme == "voiturette":
        pare, toit, lun = (0.16, 0.34), (0.34, 0.86), (0.86, 0.95)
    elif forme == "berline":
        pare, toit, lun = (0.31, 0.43), (0.43, 0.70), (0.70, 0.80)
    else:
        pare, toit, lun = (0.27, 0.40), (0.40, 0.73), (0.73, 0.83)
    Y = lambda f: int(round(f * (h - 1)))
    roues(c, w, h, (Y(0.14), Y(0.70)) if forme != "voiturette" else (Y(0.10), Y(0.72)))
    r = 8 if forme in ("utilitaire", "voiturette") else 14
    c.rounded_rectangle([3, 0, w - 4, h - 1], r, fill=col, outline=out)
    c.line([(5, r), (5, h - r)], fill=clair(col, 1.15), width=2)
    c.line([(w - 6, r), (w - 6, h - r)], fill=fonce(col, 0.8), width=2)
    # capot : arête centrale
    if forme != "utilitaire":
        c.line([(w // 2, 6), (w // 2, Y(pare[0]) - 3)], fill=clair(col, 1.12))
    # pare-brise (trapèze)
    y0, y1 = Y(pare[0]), Y(pare[1])
    c.polygon([(10, y0), (w - 11, y0), (w - 8, y1), (7, y1)], fill=VITRE, outline=VITRE_D)
    c.line([(16, y0 + 3), (24, y1 - 3)], fill=VITRE_C, width=2)
    # rétroviseurs
    for x0 in (0, w - 6):
        c.rectangle([x0, y0 + 2, x0 + 5, y0 + 7], fill=col, outline=out)
    # toit
    t0, t1 = Y(toit[0]), Y(toit[1])
    c.rounded_rectangle([8, t0, w - 9, t1], 6, fill=clair(col, 1.06), outline=fonce(col, 0.6))
    if forme == "utilitaire":
        for y in range(t0 + 18, t1 - 8, 22):
            c.line([(10, y), (w - 11, y)], fill=fonce(col, 0.85))
    if lun:
        l0, l1 = Y(lun[0]), Y(lun[1])
        c.polygon([(8, l0), (w - 9, l0), (w - 12, l1), (11, l1)], fill=VITRE, outline=VITRE_D)
    # phares et feux arrière
    c.rounded_rectangle([7, 1, 18, 5], 2, fill=PHARE, outline=fonce(PHARE, 0.6))
    c.rounded_rectangle([w - 19, 1, w - 8, 5], 2, fill=PHARE, outline=fonce(PHARE, 0.6))
    c.rectangle([6, h - 5, 16, h - 2], fill=FEU_AR, outline=fonce(FEU_AR, 0.5))
    c.rectangle([w - 17, h - 5, w - 7, h - 2], fill=FEU_AR, outline=fonce(FEU_AR, 0.5))
    return car


def tracteur(k=K):
    w, h = 132, 236
    vert, vert_c, vert_d = (58, 126, 52), (96, 168, 78), (30, 72, 30)
    jaune = (224, 186, 40)
    car = toile(w, h, k)
    c = Ech(car, k)
    # roues arrière (grosses, à crampons) et avant
    for x0 in (0, w - 32):
        c.rounded_rectangle([x0, 140, x0 + 31, 230], 8, fill=PNEU)
        for y in range(146, 226, 8):
            c.line([(x0 + 3, y), (x0 + 28, y + 4)], fill=(56, 56, 60), width=2)
    for x0 in (20, w - 40):
        c.rounded_rectangle([x0, 22, x0 + 19, 66], 5, fill=PNEU)
        for y in range(26, 64, 7):
            c.line([(x0 + 2, y), (x0 + 17, y + 3)], fill=(56, 56, 60))
    # garde-boue
    for x0 in (4, w - 36):
        c.rounded_rectangle([x0, 136, x0 + 31, 172], 6, fill=vert, outline=vert_d)
    # capot étroit
    c.rounded_rectangle([42, 0, w - 43, 128], 10, fill=vert, outline=vert_d)
    c.line([(46, 8), (46, 122)], fill=vert_c, width=2)
    c.rectangle([48, 2, w - 49, 9], fill=(40, 40, 44), outline=vert_d)
    for x in range(52, w - 50, 5):
        c.line([(x, 3), (x, 8)], fill=(90, 90, 96))
    c.ellipse([w // 2 + 6, 70, w // 2 + 14, 78], fill=(40, 40, 44), outline=(20, 20, 22))   # échappement
    c.rectangle([50, 30, w - 51, 34], fill=jaune)
    # cabine : toit
    c.rounded_rectangle([30, 120, w - 31, 204], 8, fill=(232, 236, 230), outline=(110, 116, 108))
    c.line([(34, 124), (34, 200)], fill=(250, 252, 248), width=2)
    c.rectangle([30, 198, w - 31, 206], fill=vert_d)
    for x0 in (10, w - 18):
        c.rectangle([x0, 200, x0 + 7, 206], fill=FEU_AR, outline=fonce(FEU_AR, 0.5))
    c.rounded_rectangle([46, 2, 56, 6], 2, fill=PHARE)
    c.rounded_rectangle([w - 57, 2, w - 47, 6], 2, fill=PHARE)
    return car


def toupie(phase=0, k=K):
    w, h = 140, 440
    cab, cab_d = (236, 236, 232), (120, 120, 116)
    orange = (232, 118, 30)
    gris, gris_c, gris_d = (150, 154, 160), (196, 200, 206), (92, 96, 104)
    car = toile(w, h, k)
    c = Ech(car, k)
    for y in (34, 270, 340):
        for x0 in (0, w - 7):
            c.rounded_rectangle([x0, y, x0 + 7, y + 52], 3, fill=PNEU)
    c.rectangle([22, 100, w - 23, 430], fill=(54, 56, 60))     # châssis
    # cabine
    c.rounded_rectangle([5, 0, w - 6, 106], 10, fill=cab, outline=cab_d)
    c.polygon([(12, 10), (w - 13, 10), (w - 10, 34), (9, 34)], fill=VITRE, outline=VITRE_D)
    c.line([(20, 14), (30, 30)], fill=VITRE_C, width=2)
    c.rounded_rectangle([14, 40, w - 15, 98], 6, fill=clair(cab, 1.02), outline=cab_d)
    c.rectangle([14, 92, w - 15, 98], fill=orange)
    for x0 in (2, w - 9):
        c.rectangle([x0, 14, x0 + 6, 22], fill=cab, outline=cab_d)
    c.rounded_rectangle([10, 1, 24, 5], 2, fill=PHARE)
    c.rounded_rectangle([w - 25, 1, w - 11, 5], 2, fill=PHARE)
    # toupie : tambour vu de dessus, rayures en biais qui défilent (rotation)
    tamb = toile(w - 24, 290, k)
    t = Ech(tamb, k)
    t.rounded_rectangle([0, 0, w - 25, 289], 50, fill=gris, outline=gris_d)
    m = Image.new("L", tamb.size, 0)
    Ech(m, k).rounded_rectangle([1, 1, w - 26, 288], 49, fill=255)
    bandes = Image.new("RGBA", tamb.size, (0, 0, 0, 0))
    b = Ech(bandes, k)
    for n in range(-8, 14):
        y = n * 40 + phase * 20
        b.polygon([(0, y), (w - 24, y - 50), (w - 24, y - 36), (0, y + 14)], fill=orange)
    tamb.paste(bandes, (0, 0), Image.composite(bandes, Image.new("RGBA", tamb.size), m))
    t.line([(10, 40), (10, 250)], fill=gris_c, width=3)
    t.line([(w - 36, 40), (w - 36, 250)], fill=gris_d, width=3)
    car.alpha_composite(tamb, (int(round(12 * k)), int(round(118 * k))))
    # goulotte
    c.rounded_rectangle([w // 2 - 12, 404, w // 2 + 12, 438], 4, fill=gris_d, outline=(50, 52, 56))
    c.rectangle([8, h - 6, 20, h - 2], fill=FEU_AR)
    c.rectangle([w - 21, h - 6, w - 9, h - 2], fill=FEU_AR)
    return car


# ======================= GUILLAUME COUCHÉ SUR LE TOIT (vue de dessus) =======================
P = {k: v[0] for k, v in G.PAL.items()}
CT = G.CONTOUR


def guillaume_toit(etape=0, lance=False, k=1.0):
    """64 x 124, tête vers l'avant (en haut) ; etape 0/1 : la robe flotte au vent ;
    lance : le bras droit (à droite de l'image) se tend vers l'avant, banane en main."""
    im = toile(64, 124, k)
    c = Ech(im, k)
    oh, ob, op, os_ = CT["haut"], CT["baton"], CT["skin"], CT["shoe"]
    # bâton couché le long du corps, à gauche
    c.line([(9, 26), (9, 116)], fill=P["U"], width=3)
    c.line([(8, 26), (8, 116)], fill=P["u"])
    c.arc([3, 14, 15, 30], 180, 360, fill=P["U"], width=3)
    for y in range(32, 114, 6):
        c.point((10, y), fill=P["V"])
    # robe : buste, jupe qui flotte
    dx = (0, 3)[etape]
    queue = [(16, 92), (48, 92), (52 + dx, 104), (46 - dx, 112), (40 + dx, 106), (32, 114 + dx),
             (24 - dx, 106), (18 + dx, 112), (12 - dx, 104)]
    c.polygon(queue, fill=P["C"], outline=oh)
    c.rounded_rectangle([14, 38, 50, 98], 10, fill=P["C"], outline=oh)
    c.line([(32, 44), (32, 108)], fill=P["c"])                      # couture du dos
    c.line([(17, 44), (17, 92)], fill=P["D"], width=2)
    c.line([(47, 44), (47, 92)], fill=P["B"], width=2)
    for (x, y) in [(22, 56), (41, 64), (26, 80), (38, 88), (30, 100), (44, 104)]:   # flocons
        c.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=P["F"])
    # chaussures (semelles)
    for x in (22, 36):
        c.rounded_rectangle([x, 110 + dx // 3, x + 7, 120 + dx // 3], 3, fill=P["P"], outline=os_)
    # bras gauche : agrippe le haut du pare-brise
    c.line([(18, 44), (13, 14)], fill=oh, width=10)
    c.line([(18, 44), (13, 14)], fill=P["C"], width=7)
    c.ellipse([9, 8, 17, 16], fill=P["s"], outline=op)
    # bras droit
    if lance:
        c.line([(46, 44), (57, 10)], fill=oh, width=10)
        c.line([(46, 44), (57, 10)], fill=P["C"], width=7)
        c.ellipse([53, 4, 61, 12], fill=P["s"], outline=op)
        colle_banane(im, int(round(50 * k)), 0, k)
    else:
        c.line([(46, 44), (51, 14)], fill=oh, width=10)
        c.line([(46, 44), (51, 14)], fill=P["C"], width=7)
        c.ellipse([47, 8, 55, 16], fill=P["s"], outline=op)
    # barbe blanche qui dépasse devant le chapeau
    c.ellipse([25, 10, 39, 22], fill=P["n"], outline=CT["hair"])
    c.line([(29, 14), (31, 20)], fill=P["m"])
    # chapeau vu de dessus : bord, cône dont la pointe se couche vers l'arrière au vent
    c.ellipse([14, 16, 50, 44], fill=P["B"], outline=oh)
    c.ellipse([17, 18, 47, 40], fill=P["c"])
    c.ellipse([21, 20, 43, 36], fill=P["E"], outline=P["e"])      # bande blanche
    pointe = (34 + (0, 2)[etape], 66)
    c.polygon([(22, 28), (42, 28), pointe], fill=P["C"], outline=oh)
    c.line([(27, 30), (pointe[0] - 1, pointe[1] - 6)], fill=P["D"], width=2)
    c.ellipse([24, 20, 40, 34], fill=P["C"], outline=P["b"])
    c.line([(28, 24), (31, 22)], fill=P["D"], width=2)
    return im


# ======================= BANANE =======================
JAUNE, JAUNE_C, JAUNE_D, BRUN = (238, 206, 52), (252, 236, 120), (176, 136, 24), (88, 62, 30)


def banane():
    im = Image.new("RGBA", (20, 14), (0, 0, 0, 0))
    c = ImageDraw.Draw(im)
    c.arc([1, -10, 19, 12], 30, 150, fill=JAUNE_D, width=6)
    c.arc([2, -9, 18, 11], 35, 145, fill=JAUNE, width=4)
    c.arc([3, -8, 17, 9], 50, 130, fill=JAUNE_C, width=1)
    c.point([(17, 6), (18, 5), (2, 6), (1, 5)], fill=BRUN)
    return im


def colle_banane(im, x, y, k=1.0):
    b = banane().rotate(70, expand=True)
    if k != 1.0:
        b = b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.NEAREST)
    im.alpha_composite(b, (x, max(0, y)))


def peau():
    im = Image.new("RGBA", (22, 18), (0, 0, 0, 0))
    c = ImageDraw.Draw(im)
    for a, b in [((11, 9), (2, 2)), ((11, 9), (20, 3)), ((11, 9), (3, 16)), ((11, 9), (19, 15))]:
        c.line([a, b], fill=JAUNE_D, width=5)
        c.line([a, b], fill=JAUNE, width=3)
    c.ellipse([7, 5, 15, 13], fill=JAUNE, outline=JAUNE_D)
    c.point([(2, 2), (20, 3), (3, 16), (19, 15)], fill=BRUN)
    c.point([(10, 8), (11, 8)], fill=JAUNE_C)
    return im


# ======================= GUILLAUME EN TROTTINETTE (de profil, cadre 56 x 68) =======================
# Retouche de Camille du 2026-12-17 : la trottinette de face se distinguait mal ; Guillaume roule en
# zigzag, vu de profil (regard à droite ; la version « _g » est le miroir).
HAUT = set("abBcCDeEF")
TW, TH = 56, 68
OX_PROFIL = 4                                  # colonne de la grille de profil dans le cadre
PLATEAU, PLATEAU_C, LISERE = (40, 42, 50), (70, 74, 86), (232, 120, 40)
COLONNE, COLONNE_S = (178, 182, 192), (96, 100, 112)
MOYEU, PHARE = (150, 152, 160), (250, 226, 90)


def profil_sans_chapeau():
    """Profil debout, bâton devant ; sans le chapeau : lettres du chapeau retirées (lignes 0-24),
    calotte de cheveux blancs posée sur le crâne. Renvoie (grille sans chapeau, grille du chapeau seul)."""
    g = G.baton(G.profil("debout"), "profil", True)
    chap = [["."] * len(g[0]) for _ in g]
    for y in range(25):
        for x in range(len(g[y])):
            if g[y][x] in HAUT:
                chap[y][x], g[y][x] = g[y][x], "."
    # calotte : demi-ellipse au-dessus du visage (colonnes 9-27), plus longue vers la nuque (à gauche)
    cx, rx, top, bas = 18, 9.5, 11, 21
    for y in range(top, bas + 1):
        t = (bas - y) / (bas - top)
        hw = rx * (1 - t * t) ** 0.5
        for x in range(int(cx - hw), int(cx + hw) + 1):
            if g[y][x] == ".":
                bord = y == top or x <= cx - hw + 1 or x >= cx + hw - 1
                g[y][x] = "i" if bord else ("m" if x > cx + 2 or y > bas - 3 else "n")
    for y in range(21, 27):                         # cheveux sur la nuque
        for x in range(9, 12):
            if g[y][x] == ".":
                g[y][x] = "m" if x == 11 else "I"
    return g, chap


def trottinette(fig):
    """Figure de profil (cadre 48 x 64, pieds ligne 61) posée sur la trottinette (cadre 56 x 68)."""
    out = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    c = ImageDraw.Draw(out)
    c.ellipse([4, 62, 54, 67], fill=(0, 0, 0, 70))                       # ombre
    # colonne (derrière la figure) : du pied de fourche (47, 62) au guidon (42, 37)
    c.line([(47, 62), (42, 37)], fill=COLONNE_S, width=4)
    c.line([(46, 62), (41, 37)], fill=COLONNE, width=2)
    out.alpha_composite(fig, (0, 0))
    c = ImageDraw.Draw(out)
    # plateau sous les pieds, liseré orange
    c.rounded_rectangle([6, 61, 46, 64], 1, fill=PLATEAU, outline=(16, 16, 20))
    c.line([(8, 62), (44, 62)], fill=LISERE)
    c.line([(7, 61), (45, 61)], fill=PLATEAU_C)
    # garde-boue arrière, roues
    c.arc([3, 58, 17, 70], 180, 270, fill=COLONNE_S, width=2)
    for x in (10, 47):
        c.ellipse([x - 4, 60, x + 4, 67], fill=PNEU, outline=(8, 8, 10))
        c.ellipse([x - 1, 62, x + 1, 64], fill=MOYEU)
    # guidon : poignée noire vers le cycliste, phare jaune devant la colonne
    c.line([(36, 37), (43, 36)], fill=COLONNE_S, width=2)
    c.rectangle([34, 35, 38, 38], fill=(26, 26, 30))
    c.rectangle([45, 44, 47, 46], fill=PHARE, outline=(140, 110, 30))
    return out


def chute(fig):
    """Guillaume tombé en avant (tête à droite), la trottinette couchée derrière lui (cadre 100 x 48)."""
    out = Image.new("RGBA", (100, 48), (0, 0, 0, 0))
    c = ImageDraw.Draw(out)
    c.ellipse([2, 37, 98, 46], fill=(0, 0, 0, 60))
    # trottinette couchée, guidon vers le haut de l'écran
    c.line([(31, 41), (14, 27)], fill=COLONNE_S, width=4)       # colonne couchée en biais
    c.line([(30, 40), (13, 26)], fill=COLONNE, width=2)
    c.line([(10, 31), (17, 22)], fill=COLONNE_S, width=2)       # guidon en travers
    c.rectangle([8, 30, 12, 34], fill=(26, 26, 30))
    c.rectangle([15, 20, 19, 24], fill=(26, 26, 30))
    c.rounded_rectangle([2, 39, 32, 43], 1, fill=PLATEAU, outline=(16, 16, 20))
    c.line([(4, 41), (30, 41)], fill=LISERE)
    for x in (4, 32):
        c.ellipse([x - 4, 38, x + 4, 45], fill=PNEU, outline=(8, 8, 10))
        c.ellipse([x - 1, 40, x + 1, 42], fill=MOYEU)
    corps = fig.rotate(-90, expand=True)                 # tête à droite, pieds à gauche
    corps = corps.crop(corps.getbbox())
    out.alpha_composite(corps, (100 - corps.width - 1, 45 - corps.height))
    return out


def figures_trottinette():
    """Trottinette avec et sans chapeau, chutes, chapeau seul ; versions « _g » en miroir."""
    avec = G.baton(G.profil("debout"), "profil", True)
    nue, chap = profil_sans_chapeau()
    fig = lambda g: perso48.rendu(perso48.nettoie(g, G), G, ox=OX_PROFIL)
    fa, fn = fig(avec), fig(nue)
    chapeau = perso48.rendu(chap, G, ox=OX_PROFIL)
    b = chapeau.getbbox()
    imgs = {"trot": trottinette(fa), "trot_nu": trottinette(fn),
            "chute": chute(fa), "chute_nu": chute(fn), "chapeau": chapeau.crop(b)}
    for nom in list(imgs):
        imgs[nom + "_g"] = imgs[nom].transpose(Image.FLIP_LEFT_RIGHT)
    meta = {"chapeau": {"x": b[0], "y": b[1], "xg": TW - b[2]},
            "trot": {"l": TW, "h": TH, "px": 27, "py": 66},
            "chute": {"l": 100, "h": 48}}
    return imgs, meta


# ======================= ATLAS =======================
VEHICULES = {
    # nom : (image, vitesse en m/s (min, max), poids du tirage)
    "citadine_bleue": (lambda: voiture(100, 228, (58, 104, 176)), (2.2, 3.4), 3),
    "citadine_jaune": (lambda: voiture(100, 228, (226, 186, 52)), (2.2, 3.4), 3),
    "citadine_verte": (lambda: voiture(100, 228, (84, 150, 96)), (2.2, 3.4), 3),
    "citadine_blanche": (lambda: voiture(100, 228, (222, 224, 226)), (2.2, 3.4), 3),
    "berline": (lambda: voiture(106, 282, (64, 70, 84), "berline"), (2.4, 3.4), 2),
    "utilitaire": (lambda: voiture(118, 300, (238, 238, 236), "utilitaire"), (1.8, 2.8), 2),
    "voiturette": (lambda: voiture(88, 170, (176, 196, 200), "voiturette"), (1.6, 2.0), 1),
    "tracteur": (tracteur, (1.0, 1.2), 1),
    "toupie": (lambda: toupie(0), (1.8, 2.4), 1),
}


def atlas():
    imgs, meta = {}, {}
    imgs["deux_cv"] = avec_ombre(deux_cv())                 # pleine échelle : garage du RDC
    imgs["deux_cv_recul"] = avec_ombre(deux_cv(True))
    meta["deux_cv"] = {"l": 95, "h": 245}
    cv = deux_cv(k=K)                                       # échelle de la route
    imgs["deux_cv_p"] = avec_ombre(cv)
    meta["deux_cv_p"] = {"l": cv.width, "h": cv.height, "k": K,
                         # Guillaume couché : coin haut-gauche sur la caisse ; départ de la banane lancée
                         "toit": [round(15 * K), round(84 * K)], "lance": [round(22 * K), round(-96 * K)]}
    for nom, (f, vit, poids) in VEHICULES.items():
        car = f()
        imgs[nom] = avec_ombre(car)
        meta[nom] = {"l": car.width, "h": car.height, "vit": vit, "poids": poids}
    imgs["toupie_2"] = avec_ombre(toupie(1))
    for e in (0, 1):
        imgs[f"guillaume_toit_{e}"] = guillaume_toit(e)
    imgs["guillaume_lance"] = guillaume_toit(0, True)
    for e in (0, 1):
        imgs[f"guillaume_toit_p_{e}"] = guillaume_toit(e, k=K)
    imgs["guillaume_lance_p"] = guillaume_toit(0, True, k=K)
    imgs["banane"], imgs["peau"] = banane(), peau()
    trot, m = figures_trottinette()
    imgs.update(trot)
    meta.update(m)
    # rangement en étagères
    largeur, x, y, hl, rects = 1024, 0, 0, 0, {}
    for nom in sorted(imgs, key=lambda n: -imgs[n].height):
        im = imgs[nom]
        if x + im.width > largeur:
            x, y, hl = 0, y + hl + 2, 0
        rects[nom] = [x, y, im.width, im.height]
        x += im.width + 2
        hl = max(hl, im.height)
    out = Image.new("RGBA", (largeur, y + hl), (0, 0, 0, 0))
    for nom, (x, y, _, _) in rects.items():
        out.alpha_composite(imgs[nom], (x, y))
    return out, rects, meta


def main():
    out, rects, meta = atlas()
    out.save(ICI / "route_sprites.png")
    fond = Image.new("RGBA", out.size, (150, 150, 146, 255))
    fond.alpha_composite(out)
    fond.resize((out.width * 2, out.height * 2), Image.NEAREST).save(ICI / "route_sprites_x2.png")
    js = ("// Généré par sprites/route.py : ne pas modifier à la main.\n"
          "window.ROUTE_SPRITES = " + json.dumps({"rects": rects, "meta": meta, "ombre": OMBRE},
                                                 separators=(",", ":")) + ";\n")
    (ICI.parent / "jeu" / "donnees" / "route_sprites.js").write_text(js)
    print("OK", out.size)


if __name__ == "__main__":
    main()

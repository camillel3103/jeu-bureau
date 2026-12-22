"""Teaser du jeu : décor de la rue d'ECB au soleil, 2CV d'Arnaud de face et de profil, garage, porte ouverte.

Le décor reprend la façade de l'écran d'accueil (accueil.py), redessinée trois fois plus fin (36 px par mètre au
lieu de 12) pour accueillir les personnages 48x64 : les fonctions de dessin d'accueil.py sont appelées sur une toile
qui agrandit chaque rectangle x3 mais tire les textures (crépi, gravillons, enrobé) pixel par pixel ; les rives en
pente (pignon d'ECB, pignon du voisin de droite) et « ECB » sur la porte de garage sont redessinés à la résolution fine.

La 2CV (Charleston bordeaux et noire, d'après les dessins de face et de profil fournis par Camille, non versionnés)
est dessinée par script, un peu plus grande que l'échelle du décor (40 px/m) pour qu'on voie Arnaud au volant.

Vue du teaser : 360 x 640 (portrait 9:16 comme le jeu), affichée x3 (1080 x 1920). Le décor a 8 px de marge autour
(secousse). Grand ciel au-dessus du pignon : les bulles des collègues restés à l'intérieur s'y posent.
Relancer ce fichier pour régénérer :
  - teaser_decor.png (656 x 376, ciel transparent) ;
  - teaser_sprites.png : atlas (2CV de face sans et avec Arnaud, 2CV de profil 2 frames de roues, intérieur du
    garage, volet roulant, porte ouverte, fumées, soleil, nuages) + aperçus _x3 ;
  - ../jeu/donnees/teaser.js : rectangles de l'atlas et repères de la scène (en px de la vue 640 x 360).
"""
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

import accueil as A

ICI = Path(__file__).parent
JEU = ICI.parent / "jeu" / "donnees"

K = 3                       # agrandissement du décor de l'accueil
OX = 14                     # colonnes ajoutées à gauche (px de l'accueil) ; hors champ en portrait
L_SRC = 206                 # largeur dessinée à droite (px de l'accueil, avant décalage)
VUE_L, VUE_H = 360, 640
MARGE = 8
CROP_X, CROP_Y = 142, -16   # coin haut gauche du décor dans la toile fine (ECB au milieu, sol à 470)
SOL_SRC = A.SOL


def vx(x):
    """Abscisse de l'accueil (px) -> abscisse de la vue."""
    return (x + OX) * K - CROP_X - MARGE


def vy(y):
    return y * K - CROP_Y - MARGE


SOL = vy(SOL_SRC)           # 470


# ---------------------------------------------------------------- toile fine
class Toile3:
    """Même interface que accueil.Toile, en coordonnées de l'accueil, rendue x3 avec un décalage de OX."""

    def __init__(self, w, h):
        self.w, self.h = (w + OX) * K, h * K
        self.im = Image.new("RGBA", (self.w, self.h), (0, 0, 0, 0))
        self.px = self.im.load()

    def _p(self, X, Y, c):
        if 0 <= X < self.w and 0 <= Y < self.h:
            self.px[X, Y] = c if len(c) == 4 else (*c, 255)

    def pt(self, x, y, c):
        for j in range(K):
            for i in range(K):
                self._p((x + OX) * K + i, y * K + j, c)

    def rect(self, x0, y0, x1, y1, c):
        for Y in range(max(0, y0 * K), min(self.h, y1 * K)):
            for X in range(max(0, (x0 + OX) * K), min(self.w, (x1 + OX) * K)):
                self.px[X, Y] = c if len(c) == 4 else (*c, 255)

    def texture(self, x0, y0, x1, y1, tons, poids, graine):
        r = random.Random(graine)
        for Y in range(max(0, y0 * K), min(self.h, y1 * K)):
            for X in range(max(0, (x0 + OX) * K), min(self.w, (x1 + OX) * K)):
                self.px[X, Y] = (*r.choices(tons, poids)[0], 255)

    def get(self, x, y):
        return self.px[(x + OX) * K + 1, y * K + 1]


def retexturer(t, X0, X1, Y0, Y1, graine):
    """Tire à nouveau, pixel par pixel, les tons des matières texturées (zone recopiée)."""
    familles = [(A.KAKI, A.KAKI_P), (A.GREIGE, A.GREIGE_P), (A.TERRE, A.TERRE_P), (A.GRIS_CL, [2, 6, 3]),
                (A.BEIGE, A.BEIGE_P), (A.GRAV, A.GRAV_P), (A.TROTTOIR, [2, 6, 3]), (A.ENROBE, A.ENROBE_P)]
    quelle = {}
    for tons, poids in familles:
        for c in tons:
            quelle[tuple(c)] = (tons, poids)
    r = random.Random(graine)
    for Y in range(Y0, Y1):
        for X in range(X0, X1):
            c = t.px[X, Y]
            f = quelle.get(c[:3])
            if f and c[3] == 255:
                t.px[X, Y] = (*r.choices(*f)[0], 255)


def rives_fines(t):
    """Pignon d'ECB et pignon du voisin de droite redessinés à la résolution fine (pentes sans marches de 3 px)."""
    bx, bw = 41, 110
    xf = bx + 56
    ego, fai = 59, 94

    def haut_pignon(x):
        if x <= xf:
            return ego + (fai - ego) * (x - bx) / (xf - bx)
        return ego + (fai - ego) * (bx + bw - 1 - x) / (bx + bw - 1 - xf)

    r = random.Random(77)
    sol = SOL_SRC * K
    for X in range((bx - 2 + OX) * K, (bx + bw + 2 + OX) * K):
        xs = X / K - OX - 1 / K                       # centre du pixel fin en px de l'accueil
        xx = min(max(xs, bx), bx + bw - 1)
        h = haut_pignon(xx) * K + K / 2               # haut du crépi (px fins au-dessus du sol)
        top = int(round(sol - h))
        dedans = (bx + OX) * K <= X < (bx + bw + OX) * K
        for Y in range(0, top - K):
            if dedans or t.px[X, Y][:3] in (A.ZINC, A.ZINC_S, tuple(A.KAKI[0])):
                t.px[X, Y] = (0, 0, 0, 0)
        for Y in range(top - K, top):
            t.px[X, Y] = (*A.ZINC, 255)
        for Y in range(top, top + 2):
            t.px[X, Y] = (*A.ZINC_S, 255)
        if dedans:
            t.px[X, top + 2] = (*A.KAKI[0], 255)
            t.px[X, top + 3] = (*A.KAKI[0], 255)
            for Y in range(top + 4, top + 4 + 5 * K):
                c = t.px[X, Y][:3]
                if c in (A.ZINC, A.ZINC_S) or c == tuple(A.KAKI[0]) or t.px[X, Y][3] == 0:
                    t.px[X, Y] = (*r.choices(A.KAKI, A.KAKI_P)[0], 255)
        elif X < (bx + OX) * K:
            for Y in range(top + 2, top + 2 + 2 * K):          # débord de gauche : rien dessous
                if t.px[X, Y][:3] in (A.ZINC, A.ZINC_S, tuple(A.KAKI[0])):
                    t.px[X, Y] = (0, 0, 0, 0)
    # pignon du voisin de droite (rive qui monte vers la droite, 2 px par px)
    x0, xp = 151, 163
    for X in range((x0 + OX) * K, (xp + OX) * K):
        xs = X / K - OX
        htop = min(86 + (xs - x0) * 2, 111) * K + K
        top = int(round(sol - htop))
        for Y in range(0, top):
            if t.px[X, Y][:3] != A.ZINC and t.px[X, Y][3]:
                t.px[X, Y] = (0, 0, 0, 0)
        t.px[X, top] = (226, 216, 192, 255)
        for Y in range(top + 1, top + 8):
            if t.px[X, Y][3] == 0 or t.px[X, Y][:3] == (226, 216, 192):
                t.px[X, Y] = (*r.choices(A.BEIGE, A.BEIGE_P)[0], 255)


# « ECB » de la porte de garage : lettres fines de 13 px (celles du logo, en plus maigre)
ECB_FIN = {
    "E": ["#######", "##.....", "##.....", "##.....", "##.....", "######.", "##.....", "##.....", "##.....",
          "##.....", "#######"],
    "C": ["..####.", ".##..##", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....",
          ".##..##", "..####."],
    "B": ["######.", "##...##", "##...##", "##...##", "######.", "##...##", "##...##", "##...##", "##...##",
          "##...##", "######."],
}


def toile_fine():
    """Décor de l'accueil x3 sur toute la largeur dessinée (sans recadrage) ; colonne 0 = x de l'accueil -OX.
    Sert aussi à l'écran d'accueil (accueil_rue.py)."""
    A.L = L_SRC                                      # les fonctions de l'accueil dessinent jusqu'au bord droit
    t = Toile3(L_SRC, A.H)
    A.immeuble_gauche(t)
    A.immeuble_droite(t)
    # « ECB » repeint à la résolution fine : on dessine la façade sans les lettres de 3x5
    ecrire = A.ecrire
    A.ecrire = lambda *a, **k: 0
    A.ecb(t)
    A.ecrire = ecrire
    A.rue(t)
    # colonnes ajoutées à gauche : recopie du trumeau de gauche de l'immeuble voisin
    for X in range(0, OX * K):
        for Y in range(t.h):
            t.px[X, Y] = t.px[OX * K + 3 + (X % 3), Y]          # colonne 1 : pas de joint de dalle
    # le marquage de stationnement ne se recopie pas
    retexturer(t, 0, OX * K, 0, t.h, 5)
    rives_fines(t)
    # lettres « ECB » de la porte de garage (tiers inférieur gauche), blanches
    gx0 = 41 + 60
    X = (gx0 + 3 + OX) * K + 1
    Y = (SOL_SRC - 8) * K - 2
    for ch in "ECB":
        g = ECB_FIN[ch]
        for j, ligne in enumerate(g):
            for i, v in enumerate(ligne):
                if v == "#":
                    t.px[X + i, Y + j] = (*A.BLANC, 255)
        X += len(g[0]) + 2
    return t


def decor():
    t = toile_fine()
    im = t.im.crop((CROP_X, CROP_Y, CROP_X + VUE_L + 2 * MARGE, CROP_Y + VUE_H + 2 * MARGE))
    return im


# ---------------------------------------------------------------- 2CV
BX = [(70, 10, 20), (96, 16, 28), (122, 24, 36), (146, 36, 48), (172, 58, 68), (198, 92, 98)]   # bordeaux sombre -> clair
NR = [(12, 12, 16), (30, 30, 36), (46, 46, 54), (66, 66, 76), (96, 96, 108)]                    # noir
CHR = [(96, 100, 106), (146, 150, 156), (204, 208, 212), (238, 240, 242)]                      # chrome
JAUNE = [(196, 156, 44), (238, 206, 86), (252, 234, 150), (255, 250, 214)]                     # phares
ORANGE = (236, 126, 40)
VIT = [(40, 54, 68), (62, 84, 102), (96, 126, 146), (170, 200, 218)]                          # vitres
PNEU = [(20, 20, 24), (40, 40, 46), (58, 58, 64)]
JANTE = [(110, 18, 28), (150, 30, 40), (186, 56, 64)]
OMBRE = (0, 0, 0, 70)


def nouvelle(w, h):
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def contour(im, couleur_de):
    """Contour d'un pixel autour de la silhouette, teinté par la couleur voisine (pas de noir pur)."""
    px = im.load()
    w, h = im.size
    ajout = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 255:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and px[xx, yy][3] == 255:
                    ajout.append((x, y, couleur_de(px[xx, yy])))
                    break
    for x, y, c in ajout:
        px[x, y] = c


def sombre(c):
    """Couleur de contour pour une couleur de la 2CV."""
    r, g, b = c[:3]
    if r > g + 40:                                   # bordeaux
        return (*BX[0], 255)
    if r > 180 and g > 140 and b < 120:              # jaune
        return (120, 90, 20, 255)
    return (*NR[0], 255)


def ombre_sol(im, cx, cy, rx, ry):
    px = im.load()
    for y in range(cy - ry, cy + ry + 1):
        for x in range(cx - rx, cx + rx + 1):
            if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 and 0 <= x < im.width and 0 <= y < im.height:
                if px[x, y][3] == 0:
                    px[x, y] = OMBRE


def tete(dir_ligne):
    """Tête d'Arnaud (collegue15) : frame neutre de la ligne donnée (0 bas, 2 droite)."""
    planche = Image.open(ICI / "collegue15_sheet.png").convert("RGBA")
    f = planche.crop((0, dir_ligne * 64, 48, dir_ligne * 64 + 64))
    return f


def coller_derriere_vitre(im, perso, dx, dy, vitre_poly, teinte=0.25):
    """Colle le personnage derrière une vitre : seulement dans le polygone, assombri et teinté vitre."""
    masque = Image.new("L", im.size, 0)
    ImageDraw.Draw(masque).polygon(vitre_poly, fill=255)
    px, pm, pp = im.load(), masque.load(), perso.load()
    for y in range(im.height):
        for x in range(im.width):
            if not pm[x, y]:
                continue
            sx, sy = x - dx, y - dy
            if 0 <= sx < perso.width and 0 <= sy < perso.height and pp[sx, sy][3] == 255:
                c = pp[sx, sy]
                v = px[x, y]
                px[x, y] = tuple(int(c[i] * (1 - teinte) + v[i] * teinte) for i in range(3)) + (255,)


def reflet(im, poly, pas, couleur, largeur=2, x0=0):
    """Bandes de reflet en diagonale sur une vitre."""
    masque = Image.new("L", im.size, 0)
    ImageDraw.Draw(masque).polygon(poly, fill=255)
    px, pm = im.load(), masque.load()
    for y in range(im.height):
        for x in range(im.width):
            if pm[x, y] and (x + y - x0) % pas < largeur:
                px[x, y] = (*couleur, 255)


FACE_L, FACE_H = 66, 68


def deux_cv_face(avec_arnaud):
    """2CV vue de face (elle vient vers nous), sol sur la ligne FACE_H - 3."""
    im, d = nouvelle(FACE_L, FACE_H)
    sol = FACE_H - 3
    ombre_sol(im, 33, sol, 31, 3)
    # pneus
    for x0 in (9, 47):
        d.rounded_rectangle([x0, sol - 13, x0 + 9, sol], 3, fill=PNEU[0])
        d.line([(x0 + 2, sol - 11), (x0 + 2, sol - 2)], fill=PNEU[2])
    # dessous de caisse
    d.rectangle([14, sol - 9, 51, sol - 5], fill=NR[1])
    # habitacle : montants, pare-brise, capote
    d.polygon([(12, 25), (53, 25), (51, 6), (14, 6)], fill=BX[2])
    d.line([(13, 25), (15, 6)], fill=BX[3])
    d.rounded_rectangle([15, 1, 50, 8], 3, fill=NR[1])           # capote roulée noire
    d.line([(18, 2), (47, 2)], fill=NR[3])
    d.line([(17, 4), (48, 4)], fill=NR[2])
    vitre = [(16, 22), (49, 22), (47, 9), (18, 9)]
    d.polygon(vitre, fill=VIT[1])
    d.polygon([(16, 22), (49, 22), (49, 19), (16, 19)], fill=VIT[0])
    if avec_arnaud:
        coller_derriere_vitre(im, tete(0), 33 - 24 + 1, 9 - 6, vitre, 0.22)
    reflet(im, vitre, 13, VIT[3], 2, 2)
    d.line([(20, 21), (30, 17)], fill=NR[1])                    # essuie-glaces
    d.line([(36, 21), (46, 17)], fill=NR[1])
    # tablier sous le pare-brise (grille d'aération)
    d.rectangle([11, 23, 54, 28], fill=BX[2])
    d.line([(12, 23), (53, 23)], fill=BX[4])
    for x in range(20, 46, 3):
        d.line([(x, 25), (x + 1, 25)], fill=BX[0])
    # flancs (portes avant vues de face)
    d.polygon([(10, 28), (55, 28), (56, 44), (9, 44)], fill=BX[1])
    # capot : se rétrécit vers la calandre, arête centrale claire
    d.polygon([(13, 28), (52, 28), (44, 50), (21, 50)], fill=BX[2])
    d.polygon([(28, 28), (37, 28), (35, 48), (30, 48)], fill=BX[3])
    d.line([(32, 29), (32, 47)], fill=BX[4])
    d.line([(14, 29), (21, 49)], fill=BX[1])
    d.line([(51, 29), (44, 49)], fill=BX[1])
    # ailes noires bombées
    for x0, x1 in ((1, 22), (43, 64)):
        d.rounded_rectangle([x0, 33, x1, sol - 7], 9, fill=NR[1])
    d.line([(4, 37), (4, sol - 10)], fill=NR[3])
    d.line([(46, 37), (46, sol - 10)], fill=NR[3])
    d.line([(6, 34), (17, 34)], fill=NR[2])
    d.line([(48, 34), (59, 34)], fill=NR[2])
    # clignotants orange
    for x in (5, 58):
        d.rectangle([x - 1, 46, x + 1, 48], fill=ORANGE)
        d.point((x - 1, 46), fill=(255, 200, 140))
    # phares ronds jaunes sur les ailes, cerclés de chrome
    for cx in (15, 50):
        d.ellipse([cx - 7, 28, cx + 7, 42], fill=CHR[1])
        d.ellipse([cx - 6, 29, cx + 6, 41], fill=JAUNE[1])
        d.ellipse([cx - 4, 31, cx + 3, 38], fill=JAUNE[2])
        d.rectangle([cx - 3, 32, cx - 2, 33], fill=JAUNE[3])
        d.arc([cx - 7, 28, cx + 7, 42], 200, 300, fill=CHR[3])
        d.arc([cx - 7, 28, cx + 7, 42], 20, 120, fill=CHR[0])
    # calandre chromée, barrettes, double chevron
    d.rounded_rectangle([23, 41, 42, 52], 3, fill=CHR[2])
    d.rectangle([25, 43, 40, 50], fill=NR[1])
    for y in range(44, 51, 2):
        d.line([(25, y), (40, y)], fill=NR[3])
    for k in (0, 3):
        d.line([(29, 47 - k), (32, 45 - k)], fill=CHR[3])
        d.line([(33, 45 - k), (36, 47 - k)], fill=CHR[3])
    d.line([(24, 41), (41, 41)], fill=CHR[3])
    # plaque
    d.rectangle([25, 53, 40, 56], fill=NR[0])
    for x in range(27, 39, 2):
        d.point((x, 54), fill=(200, 200, 200))
        d.point((x, 55), fill=(150, 150, 150))
    # pare-chocs chromé et butoirs
    d.rectangle([2, 57, 63, 59], fill=CHR[2])
    d.line([(2, 57), (63, 57)], fill=CHR[3])
    d.line([(2, 59), (63, 59)], fill=CHR[0])
    for x in (19, 45):
        d.rectangle([x, 49, x + 2, 61], fill=CHR[2])
        d.line([(x, 49), (x, 61)], fill=CHR[3])
        d.line([(x + 2, 49), (x + 2, 61)], fill=CHR[0])
    # rétroviseur (côté conducteur, à droite de l'image)
    d.line([(54, 19), (57, 17)], fill=NR[2])
    d.ellipse([56, 14, 61, 18], fill=CHR[2])
    d.point((57, 15), fill=CHR[3])
    contour(im, sombre)
    return im


PROF_L, PROF_H = 160, 68
ROUE_AR, ROUE_AV, R_ROUE = 34, 128, 12


def deux_cv_profil(frame, avec_arnaud=True):
    """2CV de profil, nez à droite ; frame 0/1 = position des repères de jante (roues qui tournent)."""
    im, d = nouvelle(PROF_L, PROF_H)
    sol = PROF_H - 3
    cy = sol - R_ROUE
    ombre_sol(im, 80, sol, 76, 3)
    # caisse (silhouette bordeaux)
    corps = [(4, 49), (3, 40), (5, 30), (10, 21), (17, 14), (27, 8), (40, 4), (92, 4), (97, 6), (103, 24),
             (114, 26), (130, 28), (144, 31), (152, 35), (155, 41), (156, 49)]
    d.polygon(corps, fill=BX[2])
    # bas de caisse plus sombre, ligne de ceinture claire
    d.polygon([(4, 42), (156, 42), (156, 49), (4, 49)], fill=BX[1])
    d.line([(38, 26), (102, 26)], fill=BX[3])
    d.line([(38, 27), (102, 27)], fill=BX[4])
    d.line([(103, 25), (128, 29)], fill=BX[4])
    d.line([(128, 29), (146, 32)], fill=BX[3])
    # capote noire
    d.polygon([(26, 9), (40, 3), (92, 3), (95, 7), (40, 7), (28, 12)], fill=NR[1])
    d.line([(42, 4), (90, 4)], fill=NR[3])
    for x in range(50, 92, 10):
        d.point((x, 6), fill=NR[2])
    # arrière noir (custode et aile arrière, style Charleston)
    d.polygon([(4, 49), (3, 40), (5, 30), (10, 21), (17, 14), (27, 8), (38, 5), (38, 26), (34, 34), (26, 40),
               (16, 44), (12, 49)], fill=NR[1])
    d.line([(10, 22), (17, 15)], fill=NR[3])
    d.line([(6, 31), (9, 24)], fill=NR[3])
    # aile avant noire
    d.polygon([(104, 49), (105, 40), (110, 34), (120, 31), (136, 31), (148, 33), (154, 37), (156, 43),
               (156, 49)], fill=NR[1])
    d.line([(109, 35), (120, 32)], fill=NR[3])
    d.line([(120, 32), (140, 32)], fill=NR[2])
    # vitres : custode, porte arrière, porte avant
    custode = [(20, 21), (28, 13), (35, 10), (35, 21)]
    arriere = [(40, 8), (66, 8), (66, 23), (40, 23)]
    avant = [(70, 8), (91, 8), (96, 22), (70, 23)]
    for v in (custode, arriere, avant):
        d.polygon(v, fill=VIT[1])
    d.polygon([(40, 20), (66, 20), (66, 23), (40, 23)], fill=VIT[0])
    d.polygon([(70, 20), (95, 20), (96, 22), (70, 23)], fill=VIT[0])
    if avec_arnaud:
        coller_derriere_vitre(im, tete(2), 79 - 24, 8 - 4, avant, 0.18)
    for v in (custode, arriere, avant):
        reflet(im, v, 17, VIT[3], 2, 4)
    # pare-brise vu par la tranche, montants
    d.line([(93, 5), (99, 23)], fill=VIT[2])
    d.line([(92, 5), (98, 23)], fill=BX[1])
    d.line([(67, 8), (67, 25)], fill=BX[1])
    d.line([(68, 8), (68, 25)], fill=BX[0])
    d.line([(37, 7), (37, 26)], fill=BX[0])
    # joints de portes, poignées
    for x in (38, 68, 101):
        d.line([(x, 26), (x, 45)], fill=BX[0])
    d.line([(36, 34), (36, 44)], fill=NR[0])
    for x in (44, 73):
        d.line([(x, 30), (x + 3, 30)], fill=CHR[2])
        d.point((x, 31), fill=CHR[0])
    # filet clair de la Charleston, en courbe des portes vers l'aile avant
    for i in range(65):
        u = i / 64
        x = 40 + 64 * u
        y = 41 - 9 * u + 3 * u * (1 - u)
        d.point((int(round(x)), int(round(y))), fill=(214, 178, 170))
    # bas de caisse noir
    d.line([(14, 48), (156, 48)], fill=NR[1])
    d.line([(14, 47), (104, 47)], fill=BX[0])
    # passages de roues
    for cx in (ROUE_AR, ROUE_AV):
        d.ellipse([cx - 15, cy - 15, cx + 15, cy + 15], fill=(0, 0, 0, 0))
    # roues : pneu, jante rouge, enjoliveur chromé, repères qui tournent
    for cx in (ROUE_AR, ROUE_AV):
        d.ellipse([cx - R_ROUE, cy - R_ROUE, cx + R_ROUE, cy + R_ROUE], fill=PNEU[0])
        d.arc([cx - R_ROUE, cy - R_ROUE, cx + R_ROUE, cy + R_ROUE], 190, 260, fill=PNEU[2])
        d.ellipse([cx - 7, cy - 7, cx + 7, cy + 7], fill=JANTE[1])
        d.arc([cx - 7, cy - 7, cx + 7, cy + 7], 190, 270, fill=JANTE[2])
        d.arc([cx - 7, cy - 7, cx + 7, cy + 7], 10, 90, fill=JANTE[0])
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=CHR[2])
        d.point((cx - 1, cy - 1), fill=CHR[3])
        for k in range(3):
            a = frame * math.pi / 3 + k * 2 * math.pi / 3
            d.point((int(round(cx + 5 * math.cos(a))), int(round(cy + 5 * math.sin(a)))), fill=JANTE[0])
    # aile arrière qui couvre le haut de la roue (jupe)
    d.chord([ROUE_AR - 16, cy - 17, ROUE_AR + 14, cy + 5], 180, 360, fill=NR[1])
    d.polygon([(4, 49), (3, 40), (12, 38), (ROUE_AR - 14, cy - 2), (ROUE_AR - 15, 49)], fill=NR[1])
    d.arc([ROUE_AR - 16, cy - 17, ROUE_AR + 14, cy + 5], 200, 300, fill=NR[3])
    # phare rond sur l'aile avant, clignotant, feu arrière
    d.ellipse([136, 23, 148, 35], fill=CHR[1])
    d.ellipse([139, 24, 148, 34], fill=JAUNE[1])
    d.ellipse([142, 26, 147, 31], fill=JAUNE[2])
    d.point((143, 27), fill=JAUNE[3])
    d.arc([136, 23, 148, 35], 180, 270, fill=CHR[3])
    d.rectangle([153, 39, 155, 41], fill=ORANGE)
    d.rectangle([3, 34, 5, 38], fill=(214, 44, 40))
    d.point((3, 34), fill=(250, 140, 120))
    # pare-chocs
    d.rectangle([150, 44, 158, 46], fill=CHR[2])
    d.line([(150, 44), (158, 44)], fill=CHR[3])
    d.rectangle([1, 44, 7, 46], fill=CHR[2])
    d.line([(1, 44), (7, 44)], fill=CHR[3])
    # pot d'échappement
    d.rectangle([5, 49, 10, 50], fill=CHR[0])
    contour(im, sombre)
    return im


POT_PROFIL = (4, 50)            # sortie du pot sur le profil (px du cadre)


# ---------------------------------------------------------------- garage, porte, effets
def interieur_garage(w, h):
    """Fond du garage dans la pénombre : mur, étagères d'archives, sol éclairé vers l'entrée."""
    im, d = nouvelle(w, h)
    r = random.Random(9)
    px = im.load()
    for y in range(h):
        f = y / h
        for x in range(w):
            if y < h - 18:
                base = (34 + 18 * f, 34 + 17 * f, 32 + 14 * f)          # mur du fond
            else:
                g = (y - (h - 18)) / 18
                base = (58 + 46 * g, 56 + 44 * g, 52 + 40 * g)          # dalle, éclairée vers l'entrée
            n = r.randint(-2, 2)
            px[x, y] = (int(base[0]) + n, int(base[1]) + n, int(base[2]) + n, 255)
    d.line([(0, h - 19), (w, h - 19)], fill=(28, 28, 26))
    # rayonnages d'archives à gauche et à droite
    for x0 in (2, w - 16):
        for k in range(4):
            y = 10 + k * 14
            d.rectangle([x0, y + 10, x0 + 14, y + 11], fill=(70, 68, 62))
            for j in range(3):
                c = [(86, 74, 50), (64, 70, 82), (92, 86, 70)][(j + k) % 3]
                d.rectangle([x0 + 1 + j * 4, y + 2 + (j % 2), x0 + 3 + j * 4, y + 9], fill=c)
        d.line([(x0, 8), (x0, h - 19)], fill=(60, 58, 54))
        d.line([(x0 + 14, 8), (x0 + 14, h - 19)], fill=(60, 58, 54))
    # néon éteint
    d.rectangle([w // 2 - 14, 3, w // 2 + 14, 4], fill=(90, 92, 92))
    return im


def porte_ouverte(w, h):
    """Vantail ouvert de la porte vitrée : hall dans la pénombre, vantail ouvert vu de chant à gauche."""
    im, d = nouvelle(w, h)
    px = im.load()
    for y in range(h):
        for x in range(w):
            f = y / h
            px[x, y] = (int(46 + 26 * f), int(48 + 24 * f), int(44 + 18 * f), 255)
    d.rectangle([0, h - 9, w, h], fill=(96, 92, 84))                  # sol du hall
    d.line([(0, h - 10), (w, h - 10)], fill=(70, 68, 62))
    d.rectangle([w - 4, 0, w - 1, h - 1], fill=A.MENUI)              # vantail ouvert, vu de chant
    d.line([(w - 4, 0), (w - 4, h - 1)], fill=A.MENUI_C)
    return im


def fumee(r):
    """Bouffée de fumée grise : disque pixel, éclairé en haut à gauche."""
    w = 2 * r + 1
    im, d = nouvelle(w, w)
    px = im.load()
    for y in range(w):
        for x in range(w):
            dx, dy = x - r, y - r
            if dx * dx + dy * dy <= r * r + r * 0.6:
                l = -(dx + dy) / (2 * r + 1e-9)
                c = (150, 150, 152) if l < -0.25 else (184, 184, 184) if l < 0.3 else (214, 214, 212)
                px[x, y] = (*c, 255)
    return im


def soleil():
    r = 13
    w = 2 * r + 15
    im, d = nouvelle(w + 0, w + 0)
    c = w // 2
    for k in range(12):
        a = k * math.pi / 6
        l = 6 if k % 2 == 0 else 4
        for s in range(r + 2, r + 2 + l):
            d.point((int(round(c + s * math.cos(a))), int(round(c + s * math.sin(a)))), fill=(255, 230, 120))
    d.ellipse([c - r, c - r, c + r, c + r], fill=(255, 214, 80))
    d.ellipse([c - r + 2, c - r + 2, c + r - 3, c + r - 3], fill=(255, 232, 130))
    d.ellipse([c - r + 5, c - r + 5, c - 1, c - 1], fill=(255, 246, 200))
    return im


def nuage(w, h, graine):
    im, d = nouvelle(w, h)
    r = random.Random(graine)
    bosses = []
    x = 6
    while x < w - 6:
        rr = r.randint(5, min(9, h // 2))
        bosses.append((x, h - 4 - rr, rr))
        x += r.randint(6, 9)
    for (bx, by, rr) in bosses:
        d.ellipse([bx - rr, by - rr + 4, bx + rr, by + rr + 4], fill=(226, 236, 246))
    d.rectangle([2, h - 8, w - 3, h - 2], fill=(226, 236, 246))
    for (bx, by, rr) in bosses:
        d.ellipse([bx - rr + 1, by - rr + 3, bx + rr - 3, by + rr - 1], fill=(255, 255, 255))
    d.line([(4, h - 2), (w - 5, h - 2)], fill=(198, 212, 228))
    return im


# ---------------------------------------------------------------- assemblage
def main():
    dec = decor()
    dec.save(ICI / "teaser_decor.png")
    dec.resize((dec.width * 2, dec.height * 2), Image.NEAREST).save(ICI / "teaser_decor_x2.png")

    # repères de la scène (vue 640 x 360)
    bx = 41
    porte = [vx(69), vy(131), 3 * 9, SOL - vy(131)]                     # vantail central droit de la porte vitrée
    garage = [vx(bx + 61), vy(127), 3 * 28, SOL - vy(127)]              # entre les coulisses, sous le coffre
    volet = dec.crop((garage[0] + MARGE, garage[1] + MARGE, garage[0] + MARGE + garage[2],
                      garage[1] + MARGE + garage[3]))
    sprites = {
        "face_vide": deux_cv_face(False),
        "face": deux_cv_face(True),
        "profil0": deux_cv_profil(0),
        "profil1": deux_cv_profil(1),
        "garage": interieur_garage(garage[2], garage[3]),
        "volet": volet,
        "porte": porte_ouverte(porte[2], porte[3]),
        "soleil": soleil(),
        "nuage1": nuage(58, 22, 1),
        "nuage2": nuage(40, 18, 2),
    }
    for r in (3, 5, 7, 9, 13, 17):
        sprites[f"fumee{r}"] = fumee(r)
    # atlas en rangées
    places, x, y, hl, LARG = {}, 0, 0, 0, 512
    for nom, im in sprites.items():
        if x + im.width > LARG:
            x, y, hl = 0, y + hl + 2, 0
        places[nom] = [x, y, im.width, im.height]
        x += im.width + 2
        hl = max(hl, im.height)
    atlas = Image.new("RGBA", (LARG, y + hl), (0, 0, 0, 0))
    for nom, im in sprites.items():
        atlas.paste(im, tuple(places[nom][:2]))
    atlas.save(ICI / "teaser_sprites.png")
    atlas.resize((atlas.width * 3, atlas.height * 3), Image.NEAREST).save(ICI / "teaser_sprites_x3.png")

    donnees = {
        "vue": [VUE_L, VUE_H], "marge": MARGE, "sol": SOL, "pxParM": 36,
        "sprites": places,
        "face": {"sol": FACE_H - 3, "l": FACE_L},
        "profil": {"sol": PROF_H - 3, "l": PROF_L, "pot": list(POT_PROFIL)},
        "porte": porte, "garage": garage,
        # fenêtres d'où partent les bulles (px de la vue) : fenêtre en bande de l'étage, imposte, vantaux du bas
        # rive du pignon d'ECB (bord gauche, faîtage, bord droit), pour poser les bulles au-dessus du bâtiment
        "toit": [[vx(41), vy(A.SOL - 59)], [vx(41 + 56), vy(A.SOL - 94)], [vx(41 + 109), vy(A.SOL - 59)]],
        "fenetres": {
            "etage": [vx(bx + 60), vy(A.SOL - 56), 3 * 29, 3 * 22],
            "imposte": [vx(bx + 3), vy(A.SOL - 35), 3 * 42, 3 * 11],
            "porte": [vx(bx + 3), vy(A.SOL - 24), 3 * 42, 3 * 24],
        },
    }
    JEU.mkdir(parents=True, exist_ok=True)
    (JEU / "teaser.js").write_text(
        "// Généré par sprites/teaser.py : ne pas modifier à la main.\n"
        "window.TEASER_DONNEES = " + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print("décor", dec.size, "atlas", atlas.size, "sol", SOL, "porte", porte, "garage", garage)


if __name__ == "__main__":
    main()

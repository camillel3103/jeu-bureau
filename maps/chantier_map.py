"""Carte du niveau 6 (Alexandre, « Les Mesures Impossibles ») : plateau d'un bâtiment en béton existant.

Diagnostic structure : bâtiment vidé, béton brut (voiles banchés, poteaux 40 x 40, dalle brute),
noyau d'escalier en haut à droite, trémie protégée, petit local en bas à gauche, baies sans menuiseries.
En bas : entrée, cour en gravier où est garée la Mégane.
Même moteur et même échelle que le bureau (rendu3d.py, 64 px/m, vue 3/4), carte 640 x 1088 (10 x 17 m).

Points exportés pour le jeu (C.points) :
- "mesures" : points de mesure au mètre laser (position d'Alexandre, direction du tir, extrémités
  du tir sur le plan, extrémité visible, longueur en m calculée sur la carte) ;
- "adelson" : place d'Adelson (au centre, papier et crayon) ;
- "ferroscan" : grille blanche de 16 cases scotchée sur le voile du noyau ;
- "megane" : portière conducteur de la Mégane.
Sorties : chantier_map.png (1x), chantier_map_x2.png, chantier_grille.png (quadrillage 1 m + tirs laser).
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

import rendu3d
rendu3d.taille(640, 1088)
from rendu3d import (C, set_img, render_walls, draw_queue, grille, bloque, shadow, add, face_bottom,  # noqa: E402
                     face_top, export_jeu, box3d, darker, lighter, FACE_H, PX_M)

W, H = rendu3d.W, rendu3d.H
OUT = Path(__file__).parent
random.seed(6)

img = set_img(Image.new("RGB", (W, H), (60, 60, 64)))
d = C.d

# ---------------- repères (px carte) ----------------
EP = 13                     # épaisseur des voiles (20 cm)
YS = 888                    # voile sud (façade d'entrée) : 888..900
XN0 = 430                   # noyau : voile ouest 430..442, voile sud 218..230
YN = 218
XL, YL = 200, 700           # local : voile est 200..212, voile nord 700..712
PORTE = (284, 356)          # porte d'entrée dans le voile sud
PORTE_N = (466, 528)        # baie du noyau (accès à l'escalier, hors jeu)
PORTE_L = (78, 138)         # porte du local
POTEAUX = [(225, 350), (430, 350), (225, 610), (430, 610)]     # centres, 40 x 40 cm = 25 px
PT = 12                     # demi-côté d'un poteau
TREMIE = (52, 392, 150, 468)                                    # trémie dans la dalle (protégée)
BAIES_O = [(110, 250), (470, 600)]                              # baies du voile ouest (y0, y1)
BAIES_E = [(290, 410), (520, 650)]                              # baies du voile est
BAIES_S = [(60, 180), (440, 560)]                               # baies du voile sud (x0, x1)
ADELSON = (322, 486)


# ======================= SOLS =======================
def bruit(box, base, var, pas, seed):
    """Taches basse fréquence (béton brut, gravier) : cases de pas px, valeurs lissées."""
    l, t, r, b = box
    rnd = random.Random(seed)
    nx, ny = (r - l) // pas + 2, (b - t) // pas + 2
    g = [[rnd.uniform(-var, var) for _ in range(nx)] for _ in range(ny)]
    px = C.img.load()
    for y in range(t, b + 1):
        fy = (y - t) / pas
        j, vy = int(fy), fy - int(fy)
        for x in range(l, r + 1):
            fx = (x - l) / pas
            i, vx = int(fx), fx - int(fx)
            v = (g[j][i] * (1 - vx) * (1 - vy) + g[j][i + 1] * vx * (1 - vy)
                 + g[j + 1][i] * (1 - vx) * vy + g[j + 1][i + 1] * vx * vy)
            v += rnd.uniform(-2.5, 2.5)
            px[x, y] = tuple(max(0, min(255, int(c + v))) for c in base)


DALLE = (150, 148, 142)
bruit([0, 0, W - 1, YS + EP], DALLE, 9, 24, 1)                 # dalle béton brute

# joints sciés de la dalle (tous les ~4 m) et fissures de retrait
for yj in (300, 560, 820):
    d.line([(EP, yj), (W - EP, yj)], fill=(120, 118, 112))
    d.line([(EP, yj + 1), (W - EP, yj + 1)], fill=(166, 164, 158))


def fissure(pts, col=(98, 96, 92)):
    d.line(pts, fill=col)
    d.line([(x + 1, y) for x, y in pts], fill=(132, 130, 124))


fissure([(60, 700 - 40), (74, 640), (70, 622), (88, 600), (92, 584)])
fissure([(520, 450), (536, 462), (540, 478), (556, 490), (560, 512), (574, 520)])
fissure([(300, 140), (310, 160), (306, 172), (318, 190)])

rnd = random.Random(3)
for _ in range(70):                                            # taches sombres, éclats, laitance
    x, y = rnd.randint(20, W - 20), rnd.randint(20, YS - 10)
    r = rnd.randint(2, 7)
    c = rnd.choice([(128, 126, 120), (136, 132, 124), (164, 162, 156), (120, 116, 108)])
    d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=c)
for _ in range(240):                                           # poussière, granulats
    x, y = rnd.randint(14, W - 14), rnd.randint(14, YS - 4)
    d.point((x, y), fill=rnd.choice([(176, 174, 168), (118, 116, 110), (186, 182, 172)]))

# flaque sous une fuite du plafond
d.ellipse([360, 680, 420, 708], fill=(112, 120, 128))
d.ellipse([366, 684, 414, 704], fill=(124, 134, 144))
d.line([(372, 690), (384, 688)], fill=(176, 190, 200))
d.line([(392, 698), (400, 697)], fill=(160, 174, 186))

# cour en gravier devant l'entrée
bruit([0, YS + EP + 1, W - 1, H - 1], (176, 166, 148), 8, 16, 2)
for _ in range(1400):
    x, y = rnd.randint(0, W - 1), rnd.randint(YS + EP + 1, H - 1)
    d.point((x, y), fill=rnd.choice([(204, 196, 180), (140, 130, 114), (190, 180, 162), (122, 114, 100)]))
for x in range(0, W, 2):                                       # ornières des roues
    for y0 in (1000, 1050):
        if rnd.random() < .7:
            d.point((x, y0 + rnd.randint(-1, 1)), fill=(150, 140, 122))

# lumière entrant par les baies
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
for (t, b) in BAIES_O:
    ld.polygon([(EP, t), (EP, b), (EP + 150, b + 30), (EP + 150, t + 30)], fill=(255, 248, 220, 16))
for (t, b) in BAIES_E:
    ld.polygon([(W - EP, t), (W - EP, b), (W - EP - 120, b + 24), (W - EP - 120, t + 24)], fill=(255, 248, 220, 12))
img = set_img(Image.alpha_composite(img.convert("RGBA"), light).convert("RGB"))
d = C.d


# ======================= VOILES ET POTEAUX =======================
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rectangle([0, 0, EP - 1, YS + EP - 1], fill=255)                       # voile ouest
md.rectangle([W - EP, 0, W - 1, YS + EP - 1], fill=255)                   # voile est
md.rectangle([0, 0, W - 1, EP - 1], fill=255)                             # voile nord
md.rectangle([0, YS, W - 1, YS + EP - 1], fill=255)                       # voile sud
md.rectangle([XN0, 0, XN0 + EP - 1, YN + EP - 1], fill=255)               # noyau : voile ouest
md.rectangle([XN0, YN, W - 1, YN + EP - 1], fill=255)                     # noyau : voile sud
md.rectangle([XL, YL, XL + EP - 1, YS], fill=255)                         # local : voile est
md.rectangle([0, YL, XL + EP - 1, YL + EP - 1], fill=255)                 # local : voile nord
for (cx, cy) in POTEAUX:
    md.rectangle([cx - PT, cy - PT, cx + PT, cy + PT], fill=255)
md.rectangle([PORTE[0], YS, PORTE[1], YS + EP - 1], fill=0)              # porte d'entrée
md.rectangle([PORTE_N[0], YN, PORTE_N[1], YN + EP - 1], fill=0)          # baie du noyau
md.rectangle([PORTE_L[0], YL, PORTE_L[1], YL + EP - 1], fill=0)          # porte du local

BETON = dict(cap=(172, 170, 164), cap_hi=(186, 184, 178), cap_out=(92, 90, 86),
             face_a=(190, 188, 182), face_b=(166, 164, 158), base=(132, 130, 124), base_d=(108, 106, 100),
             edge=(150, 148, 142), arete=(150, 148, 142))
render_walls(mask, BETON)
mpx = C.mpx
ipx = C.img.load()

# béton banché : trous de banche (tous les ~60 cm, 2 rangs) et reprise de bétonnage sur les faces
for x in range(1, W - 1):
    y = 1
    while y < H - 1:
        if mpx[x, y] and not mpx[x, y + 1]:
            for k, yy in ((5, y + 5), (12, y + 12)):
                if yy < H and C.face[x][yy] and C.face[x - 1][yy] and C.face[x + 1][yy] and x % 38 == 19:
                    ipx[x, yy] = (96, 94, 90)
                    ipx[x + 1, yy] = (200, 198, 192)
            yy = y + 9
            if yy < H and C.face[x][yy]:
                c = ipx[x, yy]
                ipx[x, yy] = darker(c, .93)
        y += 1
# grain du dessus des voiles (coupe du béton)
for x in range(W):
    for y in range(H):
        if mpx[x, y] and ipx[x, y] == BETON["cap"] and rnd.random() < .12:
            ipx[x, y] = rnd.choice([(160, 158, 152), (180, 178, 172)])


# ---------------- baies sans menuiseries (garde-corps provisoires) ----------------
def baie_verticale(x0, x1, t, b):
    """Baie dans un voile vertical : vue sur l'extérieur + lisse rouge et blanche."""
    d.rectangle([x0, t, x1, b], fill=(150, 176, 120))                 # herbe de l'extérieur
    for yy in range(t, b, 3):
        d.point((x0 + (yy * 7) % (x1 - x0 + 1), yy), fill=(120, 150, 96))
    d.line([(x0, t), (x1, t)], fill=(92, 90, 86))
    d.line([(x0, b), (x1, b)], fill=(92, 90, 86))
    xm = (x0 + x1) // 2
    for yy in range(t + 1, b):
        d.point((xm, yy), fill=(214, 40, 36) if (yy // 8) % 2 else (246, 246, 240))
        d.point((xm + 1, yy), fill=(150, 26, 24) if (yy // 8) % 2 else (190, 190, 184))


for (t, b) in BAIES_O:
    baie_verticale(0, EP - 1, t, b)
for (t, b) in BAIES_E:
    baie_verticale(W - EP, W - 1, t, b)


def baie_sud(l, r):
    """Baie du voile sud : allège basse (dessus clair), vue sur le gravier, lisse rouge et blanche."""
    d.rectangle([l, YS, r, YS + EP - 1], fill=(190, 180, 162))
    d.line([(l, YS), (r, YS)], fill=(92, 90, 86))
    for xx in range(l, r + 1):
        d.point((xx, YS + 5), fill=(214, 40, 36) if (xx // 8) % 2 else (246, 246, 240))
        d.point((xx, YS + 6), fill=(150, 26, 24) if (xx // 8) % 2 else (190, 190, 184))
    d.line([(l, YS), (l, YS + EP - 1)], fill=(92, 90, 86))
    d.line([(r, YS), (r, YS + EP - 1)], fill=(92, 90, 86))


for (l, r) in BAIES_S:
    baie_sud(l, r)


# ---------------- noyau : escalier (hors jeu) ----------------
def escalier_noyau():
    l, t, r, b = XN0 + EP, EP, W - EP - 1, YN - 1
    d.rectangle([l, t, r, b], fill=(120, 118, 114))
    xm = (l + r) // 2 + 6
    d.rectangle([xm - 2, t + 20, xm + 2, b], fill=(150, 148, 142), outline=(90, 88, 84))      # mur d'échiffre
    for i, y in enumerate(range(b, t + 30, -11)):                    # volée qui monte (à droite)
        s = 146 + i * 3
        d.rectangle([xm + 3, y - 10, r, y], fill=(s, s - 2, s - 6))
        d.line([(xm + 3, y - 10), (r, y - 10)], fill=(min(255, s + 24),) * 3)
    for i, y in enumerate(range(t + 34, b, 11)):                     # volée qui descend (à gauche)
        s = 136 - i * 3
        d.rectangle([l, y, xm - 3, y + 10], fill=(s, s - 2, s - 6))
        d.line([(l, y), (xm - 3, y)], fill=(s + 18, s + 16, s + 12))
    d.rectangle([l, t, r, t + 30], fill=(140, 138, 132))              # palier haut
    d.line([(l, t + 30), (r, t + 30)], fill=(100, 98, 94))
    # flèche peinte « sortie » au sol
    d.polygon([(xm - 30, t + 12), (xm - 14, t + 12), (xm - 14, t + 8), (xm - 6, t + 15), (xm - 14, t + 22),
               (xm - 14, t + 18), (xm - 30, t + 18)], fill=(40, 160, 80))


escalier_noyau()


# ---------------- marquages et affiches sur les faces ----------------
def temoin_fissure(x, y_mur):
    """Fissure sur la face d'un voile + témoin en plâtre daté (diagnostic oblige)."""
    y = face_top(x, y_mur)
    pts = [(x - 10, y + 2), (x - 6, y + 6), (x - 7, y + 9), (x - 2, y + 12), (x + 2, y + 16)]
    d.line(pts, fill=(80, 78, 74))
    d.rectangle([x - 9, y + 6, x - 1, y + 10], fill=(244, 242, 236), outline=(170, 168, 160))
    d.line([(x - 7, y + 8), (x - 3, y + 8)], fill=(60, 60, 200))


def affiche_casque(x, y_mur):
    y = face_top(x, y_mur) + 3
    d.rectangle([x, y, x + 10, y + 10], fill=(30, 110, 200), outline=(250, 250, 250))
    d.ellipse([x + 3, y + 3, x + 7, y + 6], fill=(250, 250, 250))
    d.rectangle([x + 2, y + 5, x + 8, y + 6], fill=(250, 250, 250))


def grille_ferroscan(x0, y_mur):
    """Gabarit papier du scanner : carré blanc, 4 x 4 cases, scotché sur le voile."""
    y = face_top(x0, y_mur) + 2
    d.rectangle([x0, y, x0 + 14, y + 13], fill=(250, 250, 248), outline=(120, 120, 118))
    for i in range(1, 4):
        d.line([(x0 + i * 14 // 4, y + 1), (x0 + i * 14 // 4, y + 12)], fill=(200, 60, 50))
        d.line([(x0 + 1, y + i * 13 // 4), (x0 + 13, y + i * 13 // 4)], fill=(200, 60, 50))
    for (dx, dy) in ((-1, -1), (14, -1), (-1, 13), (14, 13)):         # scotch aux coins
        d.point((x0 + dx, y + dy), fill=(230, 214, 150))
    return x0 + 7, y + 6


temoin_fissure(586, YN + 4)
temoin_fissure(110, 6)
affiche_casque(PORTE[1] + 10, YS + 4)
FX, FY = grille_ferroscan(560, YN + 4)
C.points["ferroscan"] = {"x": FX, "y": face_bottom(FX, YN + 4) + 10, "gx": FX, "gy": FY}


# ======================= OBJETS =======================
def treteaux(x, y):
    """Planche sur deux tréteaux (table de chantier d'Adelson), plan déplié et casque."""
    l, t, r, b = x, y, x + 58, y + 20
    h = 15                                                              # hauteur du plateau
    bloque([l, t, r, b])
    shadow("rect", [l + 4, t + 3, r + 6, b + 5])
    for xx in (l + 7, r - 7):                                           # tréteaux en A (pieds au sol)
        for (dx, yy) in ((-4, b), (4, b), (-4, t + 2), (4, t + 2)):
            d.line([(xx + dx, yy), (xx, yy - h + 2)], fill=(84, 84, 90))
        d.line([(xx - 2, b - 6), (xx + 2, b - 6)], fill=(84, 84, 90))
    top, front, cont = (204, 170, 120), (160, 124, 80), (92, 66, 40)
    d.rectangle([l, t - h, r, b - h], fill=top, outline=cont)          # plateau
    d.rectangle([l, b - h, r, b - h + 3], fill=front, outline=cont)     # chant
    d.line([(l + 1, t - h + 1), (r - 1, t - h + 1)], fill=(222, 192, 146))
    d.rectangle([l + 5, t - h + 4, l + 30, t - h + 13], fill=(240, 244, 250), outline=(120, 130, 150))   # plan
    d.line([(l + 8, t - h + 8), (l + 27, t - h + 8)], fill=(70, 110, 190))
    d.line([(l + 17, t - h + 5), (l + 17, t - h + 12)], fill=(70, 110, 190))
    d.ellipse([l + 36, t - h + 3, l + 49, t - h + 12], fill=(245, 245, 240), outline=(120, 120, 116))   # casque
    d.line([(l + 38, t - h + 10), (l + 47, t - h + 10)], fill=(200, 200, 196))


def palette_parpaings(x, y):
    l, t, r, b = x, y, x + 70, y + 46
    box3d([l, t, r, b], 6, (176, 140, 92), (144, 110, 68), outline=(90, 66, 40))
    for j in range(2):                                                  # 2 rangs de parpaings
        for i in range(4):
            xx, yy = l + 3 + i * 16, t + 4 + j * 20
            box3d([xx, yy, xx + 15, yy + 18], 10 + 6 * (i % 2), (168, 166, 162), (140, 138, 134),
                  outline=(96, 94, 90), sh=False)


def sacs_ciment(x, y):
    l, t, r, b = x, y, x + 44, y + 30
    box3d([l, t, r, b], 5, (176, 140, 92), (144, 110, 68), outline=(90, 66, 40))
    for k, (dx, dy) in enumerate([(2, 2), (22, 2), (4, 15), (24, 15)]):
        xx, yy = l + dx, t + dy - 5 - (6 if k >= 2 else 0) + (6 if k >= 2 else 0)
        d.rounded_rectangle([xx, yy - 6, xx + 18, yy + 6], 3, fill=(226, 214, 186), outline=(140, 124, 92))
        d.line([(xx + 4, yy - 1), (xx + 14, yy - 1)], fill=(200, 60, 50))
        d.line([(xx + 4, yy + 1), (xx + 11, yy + 1)], fill=(120, 110, 90))


def brouette(x, y):
    bloque([x - 4, y - 14, x + 40, y + 4])
    shadow("ellipse", [x - 2, y - 8, x + 42, y + 8])
    d.line([(x + 30, y - 2), (x + 44, y - 8)], fill=(60, 60, 64), width=2)          # bras
    d.line([(x + 30, y + 3), (x + 44, y - 2)], fill=(60, 60, 64), width=2)
    d.polygon([(x, y - 14), (x + 32, y - 16), (x + 30, y + 4), (x + 2, y + 4)], fill=(40, 120, 70), outline=(20, 64, 36))
    d.polygon([(x + 4, y - 12), (x + 28, y - 13), (x + 26, y), (x + 6, y)], fill=(130, 126, 118))   # gravats
    for (dx, dy) in [(9, -9), (16, -6), (22, -10), (12, -3), (20, -2)]:
        d.rectangle([x + dx, y + dy, x + dx + 3, y + dy + 2], fill=(rnd.choice([170, 110, 150]),) * 3)
    d.ellipse([x - 8, y - 6, x + 2, y + 4], fill=(36, 36, 40), outline=(16, 16, 18))  # roue


def gravats(x, y):
    bloque([x - 30, y - 12, x + 30, y + 6], "ellipse")
    shadow("ellipse", [x - 28, y - 8, x + 34, y + 10])
    d.ellipse([x - 30, y - 16, x + 30, y + 6], fill=(140, 136, 128), outline=(96, 94, 88))
    d.ellipse([x - 18, y - 24, x + 16, y - 2], fill=(150, 146, 138), outline=(104, 100, 94))
    r2 = random.Random(x)
    for _ in range(26):
        px, py = r2.randint(x - 24, x + 24), r2.randint(y - 20, y + 2)
        d.rectangle([px, py, px + r2.randint(1, 4), py + r2.randint(1, 3)],
                    fill=r2.choice([(176, 172, 164), (110, 106, 100), (180, 120, 90), (196, 194, 188)]))
    d.line([(x + 6, y - 26), (x + 24, y - 34)], fill=(120, 74, 44), width=2)             # fer qui dépasse
    d.line([(x - 12, y - 22), (x - 20, y - 34)], fill=(120, 74, 44))


def etai(x, y):
    """Étai métallique vertical sous la dalle haute (vu de dessus : tube + platine)."""
    bloque([x - 3, y - 2, x + 3, y + 2], "ellipse")
    shadow("ellipse", [x - 3, y - 1, x + 7, y + 4])
    d.rectangle([x - 2, y - 30, x + 2, y], fill=(230, 160, 40), outline=(130, 80, 16))
    d.line([(x - 1, y - 29), (x - 1, y - 1)], fill=(250, 210, 110))
    d.rectangle([x - 4, y - 33, x + 4, y - 30], fill=(110, 110, 116))
    d.rectangle([x - 4, y - 1, x + 4, y + 1], fill=(110, 110, 116))
    d.point((x + 2, y - 16), fill=(60, 60, 64))                                         # goupille


def projecteur(x, y):
    """Projecteur de chantier sur trépied, câble orange jusqu'à l'enrouleur."""
    bloque([x - 8, y - 4, x + 8, y + 4], "ellipse")
    shadow("ellipse", [x - 8, y - 2, x + 12, y + 6])
    for dx in (-7, 0, 7):
        d.line([(x + dx, y + 2), (x, y - 26)], fill=(60, 60, 64))
    d.rectangle([x - 7, y - 36, x + 7, y - 26], fill=(240, 200, 40), outline=(120, 90, 10))
    d.rectangle([x - 5, y - 34, x + 5, y - 30], fill=(255, 250, 220))


def cable(pts):
    d.line(pts, fill=(230, 110, 30), width=2)
    d.line([(px, py - 1) for px, py in pts], fill=(250, 160, 80))


def enrouleur(x, y):
    bloque([x - 9, y - 4, x + 9, y + 4], "ellipse")
    shadow("ellipse", [x - 9, y - 2, x + 12, y + 6])
    d.ellipse([x - 9, y - 18, x + 9, y + 2], fill=(220, 100, 30), outline=(120, 50, 10))
    d.ellipse([x - 5, y - 13, x + 5, y - 3], fill=(60, 60, 64))


def cone(x, y):
    bloque([x - 5, y - 3, x + 5, y + 3], "ellipse")
    shadow("ellipse", [x - 5, y - 1, x + 9, y + 5])
    d.rectangle([x - 6, y - 1, x + 6, y + 2], fill=(50, 50, 54))
    d.polygon([(x - 5, y), (x + 5, y), (x + 1, y - 16), (x - 1, y - 16)], fill=(240, 100, 30), outline=(150, 50, 10))
    d.line([(x - 3, y - 7), (x + 3, y - 7)], fill=(250, 250, 250), width=2)


def seau(x, y):
    bloque([x - 6, y - 3, x + 6, y + 3], "ellipse")
    shadow("ellipse", [x - 6, y - 1, x + 9, y + 5])
    d.polygon([(x - 6, y - 12), (x + 6, y - 12), (x + 5, y + 2), (x - 5, y + 2)], fill=(60, 60, 66), outline=(30, 30, 34))
    d.ellipse([x - 6, y - 14, x + 6, y - 10], fill=(124, 134, 144), outline=(30, 30, 34))
    d.arc([x - 6, y - 20, x + 6, y - 8], 180, 360, fill=(150, 150, 156))


def tremie():
    """Trémie dans la dalle : vide sombre bordé, garde-corps provisoire rouge et blanc."""
    l, t, r, b = TREMIE
    d.rectangle([l, t, r, b], fill=(34, 34, 38))
    d.rectangle([l, t, r, t + 8], fill=(96, 94, 90))                    # chant de la dalle (vue 3/4)
    d.rectangle([l + 1, t + 9, r - 1, b - 1], fill=(26, 26, 30))
    d.rectangle([l + 12, t + 30, r - 14, b - 6], fill=(70, 68, 66))      # dalle du dessous, très loin
    bloque([l - 4, t - 4, r + 4, b + 4])


def garde_corps():
    l, t, r, b = TREMIE
    l, t, r, b = l - 4, t - 4, r + 4, b + 4
    for (x, y) in [(l, t), (r, t), (l, b), (r, b), ((l + r) // 2, t), ((l + r) // 2, b)]:
        d.rectangle([x - 1, y - 16, x + 1, y], fill=(70, 70, 76))
    for yy, col in ((-14, True), (-8, False)):
        for (x0, y0, x1, y1) in [(l, t, r, t), (l, b, r, b), (l, t, l, b), (r, t, r, b)]:
            n = max(abs(x1 - x0), abs(y1 - y0))
            for i in range(n + 1):
                px = x0 + (x1 - x0) * i // max(n, 1)
                py = y0 + (y1 - y0) * i // max(n, 1) + yy
                red = ((i // 8) % 2 == 0) == col
                d.point((px, py), fill=(214, 40, 36) if red else (246, 246, 240))
                d.point((px, py + 1), fill=(150, 26, 24) if red else (190, 190, 184))


def echafaudage(x, y):
    """Échafaudage roulant (dans le local), plancher en haut."""
    l, t, r, b = x, y, x + 50, y + 26
    bloque([l, t, r, b])
    shadow("rect", [l + 3, t + 2, r + 6, b + 6])
    for xx in (l, r):
        d.line([(xx, b), (xx, b - 40)], fill=(150, 154, 160), width=2)
        d.line([(xx, t), (xx, t - 40)], fill=(120, 124, 130), width=2)
    for k in range(0, 40, 10):
        d.line([(l, b - k), (r, b - k)], fill=(150, 154, 160))
    d.line([(l, b), (r, b - 30)], fill=(130, 134, 140))
    d.rectangle([l, t - 40, r, b - 40], fill=(176, 140, 92), outline=(90, 66, 40))
    for xx in (l, r):
        d.ellipse([xx - 3, b - 1, xx + 3, b + 3], fill=(36, 36, 40))


def pigeon(x, y, regard=1):
    shadow("ellipse", [x - 5, y - 1, x + 7, y + 3])
    d.ellipse([x - 6, y - 7, x + 4, y + 1], fill=(130, 134, 150), outline=(70, 72, 84))
    d.ellipse([x + 1 * regard, y - 11, x + 6 * regard, y - 5] if regard > 0 else [x - 6, y - 11, x - 1, y - 5],
              fill=(110, 116, 136), outline=(60, 62, 76))
    ex = x + 4 if regard > 0 else x - 4
    d.point((ex, y - 9), fill=(230, 120, 40))
    d.point((ex + regard * 2, y - 8), fill=(220, 180, 120))
    d.line([(x - 4, y - 4), (x + 1, y - 4)], fill=(80, 150, 120))                       # reflet du cou
    d.line([(x - 1, y + 1), (x - 1, y + 3)], fill=(220, 110, 90))


def fientes(x, y):
    r2 = random.Random(y)
    for _ in range(9):
        px, py = x + r2.randint(-14, 14), y + r2.randint(-6, 6)
        d.point((px, py), fill=(240, 240, 236))
        d.point((px + 1, py), fill=(200, 200, 196))


def panneau_chantier(x, y):
    """Panneau de chantier à l'entrée (sur deux poteaux)."""
    bloque([x - 2, y - 3, x + 62, y + 3])
    shadow("rect", [x, y - 1, x + 66, y + 5])
    for xx in (x + 4, x + 56):
        d.rectangle([xx - 1, y - 34, xx + 1, y], fill=(90, 90, 96))
    d.rectangle([x, y - 46, x + 60, y - 20], fill=(250, 250, 246), outline=(60, 60, 66))
    d.rectangle([x + 2, y - 44, x + 58, y - 37], fill=(230, 180, 30))
    for i, yy in enumerate((y - 33, y - 29, y - 25)):
        d.line([(x + 5, yy), (x + 5 + (44, 36, 40)[i], yy)], fill=(80, 80, 86))


def benne(x, y):
    l, t, r, b = x, y, x + 110, y + 50
    box3d([l, t, r, b], 22, (60, 66, 72), (200, 150, 30), outline=(60, 44, 10))
    d.rectangle([l + 5, t - 18, r - 5, b - 26], fill=(132, 128, 120))
    r2 = random.Random(7)
    for _ in range(40):
        px, py = r2.randint(l + 6, r - 8), r2.randint(t - 17, b - 28)
        d.rectangle([px, py, px + r2.randint(1, 5), py + r2.randint(1, 3)],
                    fill=r2.choice([(176, 172, 164), (110, 106, 100), (180, 120, 90), (150, 110, 70)]))
    d.line([(l + 20, b - 14), (r - 20, b - 14)], fill=(170, 120, 20))


def megane(x, y):
    """Mégane de service vue de dessus, garée face à l'ouest (capot à gauche)."""
    l, t, r, b = x, y, x + 272, y + 112
    bloque([l + 4, t + 6, r - 4, b - 2])
    shadow("rect", [l + 8, t + 10, r + 6, b + 8], k=0.7)
    for (wx, wy) in ((l + 46, t + 2), (r - 70, t + 2), (l + 46, b - 14), (r - 70, b - 14)):
        d.rounded_rectangle([wx, wy, wx + 36, wy + 12], 3, fill=(30, 30, 34))
    body, body_d, body_l = (226, 228, 230), (170, 172, 176), (246, 247, 248)
    d.rounded_rectangle([l, t + 14, r, b - 2], 30, fill=(150, 152, 158), outline=(80, 82, 88))   # flanc bas (volume)
    d.rounded_rectangle([l, t + 8, r, b - 8], 30, fill=body, outline=(96, 98, 104))
    d.rounded_rectangle([l + 4, t + 12, r - 4, b - 12], 26, outline=body_l)
    d.rounded_rectangle([l + 84, t + 16, r - 50, b - 16], 14, fill=(60, 72, 88), outline=(40, 46, 56))  # vitrages
    d.rounded_rectangle([l + 104, t + 20, r - 66, b - 20], 8, fill=body, outline=body_d)              # toit
    d.line([(l + 104, t + 26), (r - 70, t + 26)], fill=body_l)
    d.line([(l + 30, t + 30), (l + 70, t + 26)], fill=body_d)                                         # nervures du capot
    d.line([(l + 30, b - 30), (l + 70, b - 26)], fill=body_d)
    for (yy) in (t + 24, b - 28):
        d.rounded_rectangle([l + 2, yy, l + 12, yy + 4], 2, fill=(250, 240, 200), outline=(120, 120, 110))   # phares
        d.rounded_rectangle([r - 10, yy, r - 2, yy + 4], 2, fill=(200, 50, 40), outline=(110, 30, 20))      # feux
    for yy in (t + 14, b - 18):                                                                       # rétroviseurs
        d.rectangle([l + 88, yy - 6 if yy < y + 50 else yy + 2, l + 96, yy - 2 if yy < y + 50 else yy + 6],
                    fill=body_d, outline=(96, 98, 104))
    d.line([(l + 150, t + 9), (l + 150, t + 16)], fill=body_d)                                         # portières
    d.line([(l + 150, b - 16), (l + 150, b - 9)], fill=body_d)


# --------- placement (clé de profondeur = bas de l'empreinte) ---------
add(TREMIE[3], tremie)
add(TREMIE[3] + 4, garde_corps)
add(ADELSON[1] - 6 + 20, treteaux, ADELSON[0] + 22, ADELSON[1] - 26)
add(846, palette_parpaings, 470, 800)
add(176, sacs_ciment, 150, 146)
add(824, brouette, 300, 820)
add(860, gravats, 600, 860)
add(150, gravats, 380, 148)
for (ex, ey) in ((520, 300), (548, 300), (576, 300)):
    add(ey + 2, etai, ex, ey)
add(752, projecteur, 268, 748)
cable([(268, 750), (258, 770), (236, 778), (232, 800), (246, 830), (240, 860)])
add(866, enrouleur, 240, 862)
add(484, cone, 170, 480)
add(705, seau, 390, 700)
add(826, echafaudage, 120, 800)
add(760, seau, 40, 760)
add(630, pigeon, 26, 626, 1)
add(372, pigeon, 610, 368, -1)
fientes(30, 640)
fientes(600, 380)
add(980, panneau_chantier, 30, 980)
add(1040, benne, 500, 990)
add(1060, megane, 150, 948)
C.points["adelson"] = {"x": ADELSON[0], "y": ADELSON[1]}
C.points["megane"] = {"x": 300, "y": 1076}
C.capture = True
draw_queue()

img = C.img


# ======================= POINTS DE MESURE (mètre laser) =======================
# (x, y) : où se tient Alexandre, dos à la paroi ; dir : sens du tir.
DIRS = {"bas": (0, 1), "haut": (0, -1), "droite": (1, 0), "gauche": (-1, 0)}
SPOTS = [
    (90, 34, "bas"), (250, 34, "bas"), (380, 34, "bas"),                       # voile nord
    (560, YN + EP + 20, "bas"),                                                 # voile du noyau
    (32, 320, "droite"), (32, 650, "droite"),                                   # voile ouest
    (W - 32, 268, "gauche"), (W - 32, 470, "gauche"), (W - 32, 760, "gauche"),  # voile est
    (400, YS - 14, "haut"), (580, YS - 14, "haut"),                             # voile sud
    (XN0 - 20, 110, "gauche"),                                                  # noyau, côté ouest
    (225 + PT + 20, 350, "droite"), (225 - PT - 20, 350, "gauche"),             # poteau 1
    (430, 350 + PT + 20, "bas"),                                                # poteau 2
    (225, 610 + PT + 20, "bas"), (225 - PT - 20, 610, "gauche"),                # poteau 3
    (430 + PT + 20, 610, "droite"),                                             # poteau 4
    (XL + EP + 20, 800, "droite"),                                              # local, côté est
    (170, YL - 14, "haut"),                                                     # local, voile nord
]
murs = __import__("numpy").asarray(mask) > 0


def tir(x, y, dx, dy):
    """Avance depuis (x, y) jusqu'au premier pixel de voile ou de poteau (plan) ; renvoie ce point."""
    while 0 <= x < W and 0 <= y < H and not murs[y, x]:
        x, y = x + dx, y + dy
    return x - dx, y - dy


MESURES = []
for (x, y, sens) in SPOTS:
    dx, dy = DIRS[sens]
    x0, y0 = tir(x, y, -dx, -dy)          # paroi d'appui
    x1, y1 = tir(x, y, dx, dy)            # paroi visée
    long_px = abs(x1 - x0) + abs(y1 - y0) + 1
    # extrémité visible du tir (à hauteur de main, ~1 m sur 2,70 m de haut d'étage) :
    # paroi au nord vue de face -> sur la face du voile ; paroi au sud -> sur son arête haute
    vx, vy = x1, y1
    if sens == "haut":
        vy = face_bottom(x1, y1 - 1) - 7
    elif sens == "bas":
        vy = y1 - 7
    MESURES.append({"x": x, "y": y, "dir": sens, "x0": x0, "y0": y0, "x1": x1, "y1": y1,
                    "vx": vx, "vy": vy, "m": round(long_px / PX_M, 2)})
C.points["mesures"] = MESURES

img.save(OUT / "chantier_map.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "chantier_map_x2.png")

# ======================= IMAGE QUADRILLÉE + TIRS =======================
ROOMS = [("NOYAU", (536, 120)), ("LOCAL", (100, 800)), ("TRÉMIE", (101, 430)), ("COUR", (420, 940))]
grid = grille(img, ROOMS, OUT / "chantier_grille.png")
from PIL import ImageFont                                                # noqa: E402
gd = ImageDraw.Draw(grid)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
for i, m in enumerate(MESURES, 1):
    X0, Y0 = 56 + m["x"] * 2, 56 + m["y"] * 2
    gd.line([(56 + m["x0"] * 2, 56 + m["y0"] * 2), (56 + m["x1"] * 2, 56 + m["y1"] * 2)], fill=(255, 40, 40), width=2)
    gd.ellipse([X0 - 11, Y0 - 11, X0 + 11, Y0 + 11], fill=(255, 255, 255), outline=(220, 0, 0), width=3)
    gd.text((X0, Y0), str(i), fill=(200, 0, 0), font=font, anchor="mm")
    mx, my = 56 + (m["x0"] + m["x1"]), 56 + (m["y0"] + m["y1"])
    gd.text((mx + 6, my - 10), f'{m["m"]:.2f}'.replace(".", ","), fill=(255, 255, 255), font=font,
            stroke_width=3, stroke_fill=(200, 0, 0))
AX, AY = 56 + ADELSON[0] * 2, 56 + ADELSON[1] * 2
gd.ellipse([AX - 14, AY - 14, AX + 14, AY + 14], outline=(0, 120, 255), width=4)
gd.text((AX, AY + 26), "ADELSON", fill=(255, 255, 255), font=font, anchor="mm", stroke_width=3, stroke_fill=(0, 80, 200))
GX, GY = 56 + FX * 2, 56 + FY * 2
gd.rectangle([GX - 18, GY - 18, GX + 18, GY + 18], outline=(0, 160, 60), width=4)
gd.text((GX, GY - 30), "FERROSCAN", fill=(255, 255, 255), font=font, anchor="mm", stroke_width=3, stroke_fill=(0, 120, 40))
grid.save(OUT / "chantier_grille.png")

# ======================= DONNÉES DU JEU =======================
import numpy as np                                                       # noqa: E402
interdit = np.zeros((H, W), bool)
interdit[EP:YN, XN0 + EP:W - EP] = True                                  # escalier du noyau (hors jeu)
export_jeu("chantier", interdit, None, depart=(320, 935))
print("OK", img.size, len(MESURES), "points de mesure :", [m["m"] for m in MESURES])

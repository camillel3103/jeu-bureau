"""Carte du niveau 11 (Marc et Arnaud, « Imposer le Respect ») : plateau béton du chantier de Saint-Aaron.

Grande plateforme intérieure en béton brut (voiles périphériques, dalle brute), deux files de 5 poteaux
40 x 40 cm, noyau d'escalier en haut à droite (les ouvriers et le boss en arrivent), escalier qui descend
au sous-sol en bas à gauche (néon rose « SOUS-SOL » dessiné par le jeu), baies sans menuiseries à l'est et
à l'ouest. Les postes de travail (banches, bétonnière, ferraillage, échafaudage, parpaings, ciment,
brouettes, gravats) sont le long des voiles : le milieu reste libre pour la bagarre.
Même moteur et même échelle que les autres cartes (rendu3d.py, 64 px/m, vue 3/4), carte 640 x 1088 (10 x 17 m),
dans le style de la carte du niveau 6 (chantier_map.py, dont les petits objets sont repris).

Points exportés pour le jeu (C.points) :
- "postes" : places de travail des ouvriers matés (x, y, regard) ;
- "arrivees" : où apparaissent les ouvriers (sortie du noyau, haut de l'escalier du sous-sol) ;
- "noyau" : haut de la baie du noyau (entrée du boss) ;
- "neon" : pied du néon rose « SOUS-SOL » (dessiné par le jeu, il s'éteint à la 3e menace d'Arnaud) ;
- "tableau" : coffret électrique de chantier (sur le voile nord) ;
- "baies" : baies des voiles est et ouest (lumière de fin de journée, dessinée par le jeu) ;
- "marc", "arnaud" : places de départ.
Sorties : saint_aaron_map.png (1x), saint_aaron_map_x2.png, saint_aaron_grille.png (quadrillage 1 m + postes).
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw

import rendu3d
rendu3d.taille(640, 1088)
from rendu3d import (C, set_img, render_walls, draw_queue, grille, bloque, shadow, add,  # noqa: E402
                     face_top, export_jeu, box3d, darker)

W, H = rendu3d.W, rendu3d.H
OUT = Path(__file__).parent
random.seed(11)
rnd = random.Random(3)

img = set_img(Image.new("RGB", (W, H), (60, 60, 64)))
d = C.d

# ---------------- repères (px carte) ----------------
EP = 13                     # épaisseur des voiles (20 cm)
YS = H - EP                 # voile sud : 1075..1087
XN0, YN = 476, 188          # noyau : voile ouest 476..488, voile sud 188..200
BAIE_N = (520, 590)         # baie du noyau (accès à l'escalier)
POTEAUX = [(x, y) for y in (300, 480, 660, 840, 1010) for x in (213, 427)]   # centres, 40 x 40 cm
PT = 12                     # demi-côté d'un poteau (25 px)
SOUS_SOL = (24, 916, 150, 1040)                 # trémie de l'escalier du sous-sol (l, t, r, b)
BAIES_O = [(150, 262), (620, 732)]              # baies du voile ouest (y0, y1)
BAIES_E = [(300, 412), (700, 812)]              # baies du voile est


# ======================= SOLS =======================
def bruit(box, base, var, pas, seed):
    """Taches basse fréquence (béton brut) : cases de pas px, valeurs lissées."""
    l, t, r, b = box
    rg = random.Random(seed)
    nx, ny = (r - l) // pas + 2, (b - t) // pas + 2
    g = [[rg.uniform(-var, var) for _ in range(nx)] for _ in range(ny)]
    px = C.img.load()
    for y in range(t, b + 1):
        fy = (y - t) / pas
        j, vy = int(fy), fy - int(fy)
        for x in range(l, r + 1):
            fx = (x - l) / pas
            i, vx = int(fx), fx - int(fx)
            v = (g[j][i] * (1 - vx) * (1 - vy) + g[j][i + 1] * vx * (1 - vy)
                 + g[j + 1][i] * (1 - vx) * vy + g[j + 1][i + 1] * vx * vy)
            v += rg.uniform(-2.5, 2.5)
            px[x, y] = tuple(max(0, min(255, int(c + v))) for c in base)


DALLE = (146, 145, 140)
bruit([0, 0, W - 1, H - 1], DALLE, 9, 24, 11)                  # dalle béton brute

# joints sciés de la dalle (tous les ~4 m)
for yj in (390, 570, 750, 930):
    d.line([(EP, yj), (W - EP, yj)], fill=(118, 116, 110))
    d.line([(EP, yj + 1), (W - EP, yj + 1)], fill=(164, 162, 156))
d.line([(320, 200), (320, YS)], fill=(122, 120, 114))
d.line([(321, 200), (321, YS)], fill=(162, 160, 154))


def fissure(pts, col=(98, 96, 92)):
    d.line(pts, fill=col)
    d.line([(x + 1, y) for x, y in pts], fill=(132, 130, 124))


fissure([(110, 560), (122, 580), (118, 596), (136, 614)])
fissure([(500, 520), (516, 534), (520, 548), (538, 560)])
fissure([(280, 980), (292, 996), (288, 1010), (300, 1030)])

for _ in range(90):                                            # taches sombres, éclats, laitance
    x, y = rnd.randint(20, W - 20), rnd.randint(20, YS - 10)
    r = rnd.randint(2, 7)
    c = rnd.choice([(126, 124, 118), (134, 130, 122), (160, 158, 152), (118, 114, 106)])
    d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=c)
for _ in range(320):                                           # poussière, granulats
    x, y = rnd.randint(14, W - 14), rnd.randint(14, YS - 4)
    d.point((x, y), fill=rnd.choice([(174, 172, 166), (116, 114, 108), (184, 180, 170)]))
# laitance de béton renversée près de la bétonnière
d.ellipse([500, 680, 560, 706], fill=(168, 166, 158))
d.ellipse([508, 684, 552, 702], fill=(178, 176, 168))
# traces de pneus de brouette
for x in range(90, 560, 3):
    if rnd.random() < .6:
        d.point((x, 880 + int(8 * __import__("math").sin(x / 40))), fill=(124, 122, 116))

# lumière entrant par les baies
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
for (t, b) in BAIES_O:
    ld.polygon([(EP, t), (EP, b), (EP + 150, b + 30), (EP + 150, t + 30)], fill=(255, 248, 220, 16))
for (t, b) in BAIES_E:
    ld.polygon([(W - EP, t), (W - EP, b), (W - EP - 120, b + 24), (W - EP - 120, t + 24)], fill=(255, 248, 220, 12))
img = set_img(Image.alpha_composite(img.convert("RGBA"), light).convert("RGB"))
d = C.d


# ---------------- escalier du sous-sol (vide sombre, marches qui descendent vers le sud) ----------------
def escalier_sous_sol():
    l, t, r, b = SOUS_SOL
    d.rectangle([l, t, r, b], fill=(40, 40, 44))
    d.rectangle([l, t, r, t + 8], fill=(96, 94, 90))                     # chant de la dalle (vue 3/4)
    for i, y in enumerate(range(t + 12, b - 2, 10)):                     # marches de plus en plus sombres
        s = max(34, 120 - i * 9)
        d.rectangle([l + 6, y, r - 6, y + 9], fill=(s, s - 2, s - 4))
        d.line([(l + 6, y), (r - 6, y)], fill=(min(255, s + 22),) * 3)
    d.rectangle([l + 2, t + 9, l + 5, b], fill=(70, 68, 66))             # limons
    d.rectangle([r - 5, t + 9, r - 2, b], fill=(70, 68, 66))
    # lueur rose du sous-sol au fond
    lg = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(lg).ellipse([l + 10, b - 50, r - 10, b + 10], fill=(255, 80, 170, 46))
    C.img.paste(Image.alpha_composite(C.img.convert("RGBA"), lg).convert("RGB"))


def garde_corps_sous_sol():
    """Garde-corps rouge et blanc au nord et à l'ouest de la trémie ; on arrive par l'est et le sud."""
    l, t, r, b = SOUS_SOL
    l, t, r = l - 4, t - 4, r + 4
    for (x, y) in [(l + 8, t), (r, t), ((l + r) // 2, t)]:
        d.rectangle([x - 1, y - 16, x + 1, y], fill=(70, 70, 76))
    for yy, col in ((-14, True), (-8, False)):
        for i in range(l + 8, r + 1):
            red = (((i - l) // 8) % 2 == 0) == col
            d.point((i, t + yy), fill=(214, 40, 36) if red else (246, 246, 240))
            d.point((i, t + yy + 1), fill=(150, 26, 24) if red else (190, 190, 184))
    bloque([l + 6, t - 2, r + 2, t + 4])


add(SOUS_SOL[1] + 8, escalier_sous_sol)
add(SOUS_SOL[1] + 4, garde_corps_sous_sol)


# ======================= VOILES ET POTEAUX =======================
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rectangle([0, 0, EP - 1, H - 1], fill=255)                             # voile ouest
md.rectangle([W - EP, 0, W - 1, H - 1], fill=255)                         # voile est
md.rectangle([0, 0, W - 1, EP - 1], fill=255)                             # voile nord
md.rectangle([0, YS, W - 1, H - 1], fill=255)                             # voile sud
md.rectangle([XN0, 0, XN0 + EP - 1, YN + EP - 1], fill=255)               # noyau : voile ouest
md.rectangle([XN0, YN, W - 1, YN + EP - 1], fill=255)                     # noyau : voile sud
for (cx, cy) in POTEAUX:
    md.rectangle([cx - PT, cy - PT, cx + PT, cy + PT], fill=255)
md.rectangle([BAIE_N[0], YN, BAIE_N[1], YN + EP - 1], fill=0)            # baie du noyau

BETON = dict(cap=(172, 170, 164), cap_hi=(186, 184, 178), cap_out=(92, 90, 86),
             face_a=(190, 188, 182), face_b=(166, 164, 158), base=(132, 130, 124), base_d=(108, 106, 100),
             edge=(150, 148, 142), arete=(150, 148, 142))
render_walls(mask, BETON)
mpx = C.mpx
ipx = C.img.load()

# béton banché : trous de banche et reprise de bétonnage sur les faces
for x in range(1, W - 1):
    for y in range(1, H - 1):
        if mpx[x, y] and not mpx[x, y + 1]:
            for yy in (y + 5, y + 12):
                if yy < H and C.face[x][yy] and C.face[x - 1][yy] and C.face[x + 1][yy] and x % 38 == 19:
                    ipx[x, yy] = (96, 94, 90)
                    ipx[x + 1, yy] = (200, 198, 192)
            yy = y + 9
            if yy < H and C.face[x][yy]:
                ipx[x, yy] = darker(ipx[x, yy], .93)
for x in range(W):
    for y in range(H):
        if mpx[x, y] and ipx[x, y] == BETON["cap"] and rnd.random() < .12:
            ipx[x, y] = rnd.choice([(160, 158, 152), (180, 178, 172)])


# ---------------- baies sans menuiseries (garde-corps provisoires) ----------------
def baie_verticale(x0, x1, t, b):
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


# ---------------- noyau : escalier (hors jeu) ----------------
def escalier_noyau():
    l, t, r, b = XN0 + EP, EP, W - EP - 1, YN - 1
    d.rectangle([l, t, r, b], fill=(120, 118, 114))
    xm = (l + r) // 2 + 6
    d.rectangle([xm - 2, t + 20, xm + 2, b], fill=(150, 148, 142), outline=(90, 88, 84))
    for i, y in enumerate(range(b, t + 30, -11)):                    # volée qui monte
        s = 146 + i * 3
        d.rectangle([xm + 3, y - 10, r, y], fill=(s, s - 2, s - 6))
        d.line([(xm + 3, y - 10), (r, y - 10)], fill=(min(255, s + 24),) * 3)
    for i, y in enumerate(range(t + 34, b, 11)):                     # volée qui descend
        s = 136 - i * 3
        d.rectangle([l, y, xm - 3, y + 10], fill=(s, s - 2, s - 6))
        d.line([(l, y), (xm - 3, y)], fill=(s + 18, s + 16, s + 12))
    d.rectangle([l, t, r, t + 30], fill=(140, 138, 132))
    d.line([(l, t + 30), (r, t + 30)], fill=(100, 98, 94))


escalier_noyau()


# ---------------- marquages sur les faces ----------------
def affiche_casque(x, y_mur):
    y = face_top(x, y_mur) + 3
    d.rectangle([x, y, x + 10, y + 10], fill=(30, 110, 200), outline=(250, 250, 250))
    d.ellipse([x + 3, y + 3, x + 7, y + 6], fill=(250, 250, 250))
    d.rectangle([x + 2, y + 5, x + 8, y + 6], fill=(250, 250, 250))


def coffret(x, y_mur):
    """Coffret électrique de chantier (tableau) sur la face du voile nord, câble qui descend."""
    y = face_top(x, y_mur) + 1
    d.rectangle([x, y, x + 12, y + 13], fill=(230, 230, 226), outline=(80, 80, 86))
    d.rectangle([x + 2, y + 2, x + 10, y + 6], fill=(60, 60, 66))
    d.point((x + 4, y + 4), fill=(80, 230, 90))
    d.point((x + 7, y + 4), fill=(230, 60, 40))
    d.rectangle([x + 3, y + 9, x + 9, y + 11], fill=(250, 200, 40))
    return x + 6, y + 6


def graffiti_greve(x, y_mur):
    """Inscription à la bombe sur la face du voile : « GRÈVE » (en lettres de 3 x 5)."""
    y = face_top(x, y_mur) + 4
    lettres = {"G": "111100101101111", "R": "110101110101101", "E": "111100110100111", "V": "101101101101010"}
    for k, c in enumerate("GREVE"):
        for j in range(5):
            for i in range(3):
                if lettres[c][j * 3 + i] == "1":
                    d.point((x + k * 4 + i, y + j), fill=(200, 30, 40))
    d.point((x + 13, y - 1), fill=(200, 30, 40))                     # accent grave du È


affiche_casque(XN0 - 30, 4)
TX, TY = coffret(60, 4)
C.points["tableau"] = {"x": TX, "y": TY, "sol": face_top(TX, 4) + 22}
graffiti_greve(250, 4)


# ======================= OBJETS =======================
def palette_parpaings(x, y):
    l, t, r, b = x, y, x + 70, y + 46
    box3d([l, t, r, b], 6, (176, 140, 92), (144, 110, 68), outline=(90, 66, 40))
    for j in range(2):
        for i in range(4):
            xx, yy = l + 3 + i * 16, t + 4 + j * 20
            box3d([xx, yy, xx + 15, yy + 18], 10 + 6 * (i % 2), (168, 166, 162), (140, 138, 134),
                  outline=(96, 94, 90), sh=False)


def sacs_ciment(x, y):
    l, t, r, b = x, y, x + 44, y + 30
    box3d([l, t, r, b], 5, (176, 140, 92), (144, 110, 68), outline=(90, 66, 40))
    for (dx, dy) in [(2, 2), (22, 2), (4, 15), (24, 15)]:
        xx, yy = l + dx, t + dy - 5
        d.rounded_rectangle([xx, yy - 6, xx + 18, yy + 6], 3, fill=(226, 214, 186), outline=(140, 124, 92))
        d.line([(xx + 4, yy - 1), (xx + 14, yy - 1)], fill=(200, 60, 50))
        d.line([(xx + 4, yy + 1), (xx + 11, yy + 1)], fill=(120, 110, 90))


def brouette(x, y, plein=True):
    bloque([x - 4, y - 14, x + 40, y + 4])
    shadow("ellipse", [x - 2, y - 8, x + 42, y + 8])
    d.line([(x + 30, y - 2), (x + 44, y - 8)], fill=(60, 60, 64), width=2)
    d.line([(x + 30, y + 3), (x + 44, y - 2)], fill=(60, 60, 64), width=2)
    d.polygon([(x, y - 14), (x + 32, y - 16), (x + 30, y + 4), (x + 2, y + 4)], fill=(40, 120, 70), outline=(20, 64, 36))
    d.polygon([(x + 4, y - 12), (x + 28, y - 13), (x + 26, y), (x + 6, y)], fill=(130, 126, 118) if plein else (30, 80, 46))
    if plein:
        for (dx, dy) in [(9, -9), (16, -6), (22, -10), (12, -3), (20, -2)]:
            d.rectangle([x + dx, y + dy, x + dx + 3, y + dy + 2], fill=(rnd.choice([170, 110, 150]),) * 3)
    d.ellipse([x - 8, y - 6, x + 2, y + 4], fill=(36, 36, 40), outline=(16, 16, 18))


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
    d.line([(x + 6, y - 26), (x + 24, y - 34)], fill=(120, 74, 44), width=2)


def projecteur(x, y):
    bloque([x - 8, y - 4, x + 8, y + 4], "ellipse")
    shadow("ellipse", [x - 8, y - 2, x + 12, y + 6])
    for dx in (-7, 0, 7):
        d.line([(x + dx, y + 2), (x, y - 26)], fill=(60, 60, 64))
    d.rectangle([x - 7, y - 36, x + 7, y - 26], fill=(240, 200, 40), outline=(120, 90, 10))
    d.rectangle([x - 5, y - 34, x + 5, y - 30], fill=(255, 250, 220))


def cable(pts):
    d.line(pts, fill=(230, 110, 30), width=2)
    d.line([(px, py - 1) for px, py in pts], fill=(250, 160, 80))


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


def echafaudage(x, y):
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


def banche(x, y, h=58):
    """Panneau de banche debout contre le voile ouest (vu de dessus en 3/4) : contreplaqué bakélisé
    marron, cadre métallique rouge, raidisseurs, béquilles d'étaiement."""
    l, t, r, b = x, y, x + 14, y + 60
    bloque([l, t, r + 10, b])
    shadow("rect", [l + 3, t + 2, r + 14, b + 6])
    d.rectangle([l, b - h, r, b], fill=(150, 98, 56), outline=(70, 44, 24))          # face (contreplaqué)
    d.rectangle([l, t - h, r, b - h], fill=(118, 122, 128), outline=(58, 60, 66))   # dessus du cadre acier
    d.line([(l + 1, t - h + 1), (l + 1, b - h - 1)], fill=(150, 154, 160))
    for yy in range(b - h + 8, b, 12):
        d.line([(l + 1, yy), (r - 1, yy)], fill=(122, 78, 42))
    d.line([(l + 1, b - h), (l + 1, b)], fill=(150, 104, 66))
    for k in (14, 42):                                                              # béquilles
        d.line([(r, t + k - h // 2), (r + 10, t + k + 4)], fill=(200, 60, 40), width=2)
        d.rectangle([r + 8, t + k + 3, r + 12, t + k + 6], fill=(80, 80, 86))


def betonniere(x, y):
    """Bétonnière orange sur son châssis, cuve inclinée vers le nord-ouest."""
    l, t, r, b = x - 26, y - 14, x + 26, y + 10
    bloque([l, t, r, b])
    shadow("ellipse", [l, t + 4, r + 10, b + 8])
    d.rectangle([l + 4, b - 6, r - 4, b], fill=(70, 70, 76), outline=(30, 30, 34))           # châssis
    for xx in (l + 6, r - 6):
        d.ellipse([xx - 5, b - 4, xx + 5, b + 6], fill=(36, 36, 40), outline=(16, 16, 18))  # roues
    d.line([(x, b - 6), (x - 4, y - 20)], fill=(60, 60, 66), width=3)                       # bras
    d.ellipse([x - 24, y - 46, x + 22, y - 8], fill=(226, 112, 36), outline=(110, 46, 10))   # cuve
    d.ellipse([x - 16, y - 40, x + 12, y - 16], fill=(244, 150, 70))
    d.ellipse([x - 22, y - 50, x - 2, y - 34], fill=(60, 56, 54), outline=(110, 46, 10))     # gueule
    d.ellipse([x - 18, y - 47, x - 6, y - 37], fill=(150, 146, 138))                        # béton frais
    for k in range(4):                                                                       # couronne dentée
        d.line([(x - 22 + k * 12, y - 26), (x - 18 + k * 12, y - 20)], fill=(110, 46, 10))
    d.rectangle([r - 6, y - 24, r + 2, y - 10], fill=(70, 70, 76), outline=(30, 30, 34))      # moteur


def ferraillage(x, y):
    """Barres d'armature sur deux chevalets et une cage d'armatures en cours, le long du voile nord."""
    l, t, r, b = x, y, x + 150, y + 26
    bloque([l, t, r, b])
    shadow("rect", [l + 3, t + 4, r + 6, b + 6])
    for xx in (l + 14, r - 14):                                                      # chevalets
        d.line([(xx - 6, b), (xx, b - 14)], fill=(84, 84, 90), width=2)
        d.line([(xx + 6, b), (xx, b - 14)], fill=(84, 84, 90), width=2)
    for k in range(7):                                                               # barres HA rouillées
        yy = b - 14 - k * 2 + (k % 2)
        d.line([(l - 2, yy), (r + 4, yy - 2)], fill=(132, 80, 48))
        d.line([(l - 2, yy + 1), (r + 4, yy - 1)], fill=(92, 52, 30))
    # cage : 4 filantes et des cadres
    cx, cy = l + 30, t - 6
    for dy in (0, 8):
        d.line([(cx, cy + dy), (cx + 90, cy + dy - 2)], fill=(150, 92, 56))
    for k in range(0, 91, 9):
        d.rectangle([cx + k, cy - 1, cx + k + 1, cy + 9], outline=(110, 64, 36))


def tas_sable(x, y):
    bloque([x - 34, y - 12, x + 34, y + 8], "ellipse")
    shadow("ellipse", [x - 32, y - 8, x + 38, y + 12])
    d.ellipse([x - 34, y - 18, x + 34, y + 8], fill=(214, 186, 128), outline=(150, 124, 76))
    d.ellipse([x - 20, y - 26, x + 18, y - 4], fill=(226, 200, 144))
    d.line([(x + 10, y - 22), (x + 26, y - 40)], fill=(120, 80, 40), width=2)     # pelle plantée
    d.polygon([(x + 6, y - 20), (x + 14, y - 24), (x + 12, y - 14)], fill=(100, 100, 108))


# --------- placement (clé de profondeur = bas de l'empreinte) ---------
for (by) in (340, 410, 480):
    add(by + 60, banche, EP + 2, by)
add(710, betonniere, 570, 700)
add(1026, palette_parpaings, 500, 980)
add(440, sacs_ciment, 570, 410)
add(66, ferraillage, 120, 40)
add(92, echafaudage, 340, 66)
add(820, brouette, 70, 820)
add(824, brouette, 520, 824)
add(1044, gravats, 380, 1044)
add(560, tas_sable, 580, 556)
add(270, projecteur, 30, 266)
add(906, projecteur, 606, 906)
cable([(30, 268), (40, 300), (36, 330)])
cable([(606, 908), (590, 940), (596, 970)])
add(900, cone, 166, 900)
add(1050, cone, 170, 1048)
add(244, seau, 440, 244)
add(770, seau, 600, 770)

# postes de travail des ouvriers matés : (x, y, regard)
POSTES = [
    (50, 364, "gauche"), (50, 432, "gauche"), (50, 500, "gauche"), (58, 548, "gauche"),     # banches
    (526, 712, "droite"), (570, 736, "haut"), (612, 724, "haut"),                          # bétonnière
    (494, 1050, "haut"), (580, 1052, "haut"), (536, 1056, "haut"),                         # parpaings
    (544, 448, "droite"), (606, 460, "haut"),                                              # ciment
    (150, 96, "haut"), (196, 96, "haut"), (240, 96, "haut"), (284, 96, "haut"),            # ferraillage
    (366, 120, "haut"), (410, 118, "haut"),                                                # échafaudage
    (120, 846, "gauche"), (500, 846, "droite"),                                            # brouettes
    (330, 1056, "droite"), (436, 1058, "gauche"),                                          # gravats
    (540, 590, "droite"), (590, 594, "haut"),                                              # sable
    (90, 290, "haut"), (604, 940, "haut"),                                                 # projecteurs
]
C.points["postes"] = [{"x": x, "y": y, "dir": dr} for x, y, dr in POSTES]
C.points["arrivees"] = [{"x": 555, "y": 226, "dir": "bas"}, {"x": 186, "y": 1000, "dir": "droite"}]
C.points["noyau"] = {"x": 555, "y": 212}
C.points["neon"] = {"x": 86, "y": 902}
C.points["baies"] = [{"cote": "ouest", "t": t, "b": b} for t, b in BAIES_O] + \
                    [{"cote": "est", "t": t, "b": b} for t, b in BAIES_E]
C.points["marc"] = {"x": 300, "y": 640}
C.points["arnaud"] = {"x": 340, "y": 640}
C.capture = True
draw_queue()

img = C.img
img.save(OUT / "saint_aaron_map.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "saint_aaron_map_x2.png")

# ======================= IMAGE QUADRILLÉE + POSTES =======================
ROOMS = [("NOYAU", (560, 100)), ("SOUS-SOL", (88, 980))]
grid = grille(img, ROOMS, OUT / "saint_aaron_grille.png")
gd = ImageDraw.Draw(grid)
for (x, y, _) in POSTES:
    X, Y = 56 + x * 2, 56 + y * 2
    gd.ellipse([X - 6, Y - 6, X + 6, Y + 6], fill=(255, 220, 0), outline=(120, 80, 0), width=2)
for a in C.points["arrivees"]:
    X, Y = 56 + a["x"] * 2, 56 + a["y"] * 2
    gd.rectangle([X - 8, Y - 8, X + 8, Y + 8], outline=(0, 200, 255), width=4)
grid.save(OUT / "saint_aaron_grille.png")

# ======================= DONNÉES DU JEU =======================
import numpy as np                                                       # noqa: E402
interdit = np.zeros((H, W), bool)
interdit[EP:YN, XN0 + EP:W - EP] = True                                  # escalier du noyau (hors jeu)
l, t, r, b = SOUS_SOL
interdit[t:b + 1, l:r + 1] = True                                        # escalier du sous-sol
export_jeu("saint_aaron", interdit, None, depart=(300, 640))
print("OK", img.size, len(POSTES), "postes")

"""Carte du niveau 4 (Héléna) : appartements de la résidence « Le Rosais », réception (OPR).

Même moteur et même échelle que le bureau (rendu3d.py, 64 px/m, vue 3/4, 640 x 2080).
À droite : couloir des parties communes, vertical. À gauche : 5 appartements vides (seule la
cuisine est équipée), un peu différents les uns des autres. En bas : palier, ascenseur, escalier.
Chaque appartement contient les 6 réserves à photographier (dessinées dans la carte) :
carreau fissuré, trace sur un mur blanc, évier sale, tache au sol, carreau de fenêtre rayé,
meuble de cuisine de travers. Leurs positions sont exportées dans C.points["reserves"].
Sorties : rosais_map.png (1x), rosais_map_x2.png, rosais_grille.png (quadrillage 1 m + réserves).
"""
import math
import random
from functools import partial
from pathlib import Path
from PIL import Image, ImageDraw

from rendu3d import *  # noqa: F401,F403  (moteur commun)
from rendu3d import C, set_img, render_walls, draw_queue, grille, bloque, shadow, add, face_bottom, face_top, export_jeu

OUT = Path(__file__).parent
random.seed(4)

img = set_img(Image.new("RGB", (W, H), (58, 58, 64)))
d = C.d

# ---------------- repères (px carte) ----------------
XF = 22                    # façade ouest : murs 0..21 (fenêtres)
XC = 462                   # cloison palière : 462..473 (portes des appartements)
XK0, XK1 = 474, 607        # couloir des parties communes (~2,1 m)
XE = 608                   # mur est du couloir : 608..619 ; au-delà, hors jeu
HA = 384                   # pas des appartements (6 m) ; refends de 14 px
YP = 1920                  # refend bas du 5e appartement / palier
YB = 2066                  # mur bas


def oy(k):
    """Premier pixel intérieur (sous le refend) de l'appartement k (0 à 4)."""
    return k * HA + 14


# ---------------- hors jeu ----------------
for x in range(XE + 12, W):
    for y in range(H):
        if (x // 8 + y // 8) % 2 == 0:
            img.putpixel((x, y), (64, 64, 71))


# ======================= SOLS =======================
def carrelage(box, base, joint, pas=38, var=4):
    l, t, r, b = box
    d.rectangle(box, fill=base)
    for ty in range(t - (t % pas), b + 1, pas):
        for tx in range(l - (l % pas), r + 1, pas):
            dv = random.randint(-var, var)
            c = tuple(max(0, min(255, v + dv)) for v in base)
            bx = [max(l, tx + 1), max(t, ty + 1), min(r, tx + pas - 1), min(b, ty + pas - 1)]
            if bx[0] <= bx[2] and bx[1] <= bx[3]:
                d.rectangle(bx, fill=c)
    for tx in range(l - (l % pas), r + 1, pas):
        if l <= tx <= r:
            d.line([(tx, t), (tx, b)], fill=joint)
    for ty in range(t - (t % pas), b + 1, pas):
        if t <= ty <= b:
            d.line([(l, ty), (r, ty)], fill=joint)


def parquet(box, base, joint, grain):
    l, t, r, b = box
    d.rectangle(box, fill=base)
    for ly in range(t, b + 1, 8):
        x = l - random.randint(0, 90)
        while x < r:
            n = random.randint(70, 130)
            if x + n - 1 < l:
                x += n
                continue
            dv = random.randint(-6, 6)
            c = tuple(max(0, min(255, v + dv)) for v in base)
            d.rectangle([max(l, x), ly, min(r, x + n - 1), min(b, ly + 6)], fill=c)
            d.line([(max(l, x), ly + 7), (min(r, x + n - 1), ly + 7)], fill=joint)
            if x > l:
                d.line([(x, ly), (x, min(b, ly + 6))], fill=joint)
            for _ in range(n // 25):
                gx = random.randint(max(l, x), min(r, x + n - 1))
                gy = random.randint(ly, min(b, ly + 6))
                d.line([(gx, gy), (min(r, gx + random.randint(3, 8)), gy)], fill=grain)
            x += n


def faience(box):
    carrelage(box, (226, 232, 234), (190, 198, 202), pas=16, var=2)


# palettes de sol par appartement : (carrelage, joint), (parquet, joint, fil du bois)
SOLS = [
    (((208, 206, 200), (176, 174, 168)), ((196, 156, 108), (150, 112, 72), (178, 138, 92))),
    (((216, 204, 182), (182, 170, 150)), ((176, 164, 150), (132, 122, 110), (160, 148, 134))),
    (((226, 224, 218), (192, 190, 184)), ((206, 164, 104), (160, 118, 66), (188, 146, 90))),
    (((168, 168, 170), (136, 136, 140)), ((188, 146, 102), (140, 104, 66), (170, 130, 88))),
    (((214, 196, 184), (180, 162, 150)), ((150, 112, 80), (108, 78, 52), (134, 98, 68))),
]
# cuisines : (plan de travail, façade, contour)
CUIS = [
    ((236, 232, 224), (248, 248, 244), (120, 118, 112)),       # blanche
    ((90, 88, 86), (212, 182, 138), (110, 84, 52)),            # bois clair, plan gris
    ((226, 224, 220), (70, 72, 78), (30, 30, 34)),             # anthracite
    ((240, 238, 230), (150, 170, 140), (76, 92, 70)),          # vert sauge
    ((214, 200, 176), (52, 62, 92), (24, 28, 44)),             # bleu nuit, plan chêne
]

# ---------------- plans des appartements ----------------
# coordonnées relatives : x absolu, y relatif au premier pixel intérieur (oy(k)).
# cloisons : rectangles (x0, y0, x1, y1) ; trous : portes intérieures (sans porte)
# parquet / sdb : zones de sol ; cuisine : (x0, nb de modules, évier, plaque, de travers, colonne)
# porte : (y0, y1) dans la cloison palière ; fenetres : (y0, y1, rayée ?) dans la façade ouest
# reserves : trace (x, y du mur), carreau (x, y), tache (x, y)
APPARTS = [
    dict(nom="A01", cloisons=[(330, -14, 335, 146), (330, 141, 461, 146), (22, 216, 240, 221), (235, 216, 240, 369)],
         trous=[(372, 141, 420, 146), (170, 216, 222, 221)],
         parquet=[(22, 222, 234, 369)], sdb=[(336, 0, 461, 140)],
         cuisine=(112, 5, 1, 3, 4, None), porte=(270, 327), fenetres=[(60, 156, True), (256, 340, False)],
         trace=(82, 216), carreau=(118, 140), tache=(150, 300)),
    dict(nom="A02", cloisons=[(22, 156, 230, 161), (225, -14, 230, 161), (330, 236, 461, 241), (330, 236, 335, 369)],
         trous=[(150, 156, 200, 161), (330, 290, 335, 340)],
         parquet=[(22, 0, 224, 155)], sdb=[(336, 242, 461, 369)],
         cuisine=(240, 5, 3, 1, 0, None), porte=(150, 207), fenetres=[(40, 130, True), (220, 320, False)],
         trace=(60, 156), carreau=(166, 276), tache=(96, 110)),
    dict(nom="A03", cloisons=[(320, -14, 325, 136), (320, 131, 461, 136)],
         trous=[(340, 131, 390, 136)],
         parquet=[(22, 210, 220, 369)], sdb=[(326, 0, 461, 130)],
         cuisine=(30, 5, 2, 4, 0, "droite"), porte=(250, 307), fenetres=[(84, 170, True), (236, 330, False)],
         trace=(424, 131), carreau=(262, 186), tache=(118, 316)),
    dict(nom="A04", cloisons=[(22, 150, 205, 155), (200, -14, 205, 155), (22, 250, 205, 255), (200, 250, 205, 369),
                              (360, -14, 365, 120), (360, 115, 461, 120)],
         trous=[(120, 150, 170, 155), (120, 250, 170, 255), (380, 115, 430, 120)],
         parquet=[(22, 0, 199, 149), (22, 256, 199, 369)], sdb=[(366, 0, 461, 114)],
         cuisine=(208, 3, 1, 2, 0, "droite"), porte=(276, 333),
         fenetres=[(30, 120, False), (168, 236, True), (270, 350, False)],
         trace=(60, 150), carreau=(300, 226), tache=(100, 330)),
    dict(nom="A05", cloisons=[(22, 190, 280, 195), (275, 190, 280, 369), (340, 206, 461, 211), (340, 206, 345, 369)],
         trous=[(200, 190, 250, 195), (360, 206, 410, 211)],
         parquet=[(22, 196, 274, 369)], sdb=[(346, 212, 461, 369)],
         cuisine=(150, 5, 2, 0, 4, None), porte=(50, 107), fenetres=[(50, 150, True), (236, 330, False)],
         trace=(96, 190), carreau=(228, 132), tache=(156, 300)),
]

for k, a in enumerate(APPARTS):
    y0 = oy(k)
    (cb, cj), (pb, pj, pg) = SOLS[k]
    carrelage([XF, y0, XC - 1, y0 + HA - 15], cb, cj)
    for (l, t, r, b) in a["parquet"]:
        parquet([l, y0 + t, r, y0 + b], pb, pj, pg)
    for (l, t, r, b) in a["sdb"]:
        faience([l, y0 + t, r, y0 + b])
        cx, cy = (l + r) // 2 + 10, y0 + b - 30                        # receveur de douche (à plat)
        d.rectangle([cx - 30, cy - 22, cx + 30, cy + 22], fill=(244, 246, 246), outline=(160, 168, 172))
        d.rectangle([cx - 27, cy - 19, cx + 27, cy + 19], outline=(210, 216, 220))
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(150, 156, 160), outline=(110, 116, 120))

# couloir et palier : grès cérame
carrelage([XK0, 0, XK1, YB - 1], (190, 186, 178), (164, 160, 152), pas=32, var=3)
carrelage([XF, YP + 14, XK0 - 1, YB - 1], (190, 186, 178), (164, 160, 152), pas=32, var=3)


# ======================= RÉSERVES AU SOL (avant les murs) =======================
RESERVES = []          # (appartement, type, x, y du point photo, x, y du défaut)


def fissure(x, y):
    """Carreau fissuré : fissure en éclair d'un bord à l'autre du carreau, avec une branche."""
    pas = 38
    tx, ty = x - x % pas, y - y % pas
    pts = [(tx + 3, ty + 8), (tx + 11, ty + 14), (tx + 15, ty + 12), (tx + 22, ty + 22), (tx + 27, ty + 24), (tx + 35, ty + 33)]
    d.line(pts, fill=(70, 68, 66), width=1)
    d.line([(p[0] + 1, p[1]) for p in pts], fill=(120, 118, 114), width=1)
    d.line([(tx + 22, ty + 22), (tx + 18, ty + 30), (tx + 19, ty + 35)], fill=(84, 82, 80))
    d.rectangle([tx + 14, ty + 11, tx + 16, ty + 13], fill=(96, 94, 90))      # éclat
    return tx + 19, ty + 19


def tache(x, y):
    """Tache au sol : coulure de peinture blanche + auréole sombre."""
    rnd = random.Random(x * 7 + y)
    d.ellipse([x - 9, y - 6, x + 9, y + 6], fill=(92, 80, 70))
    for _ in range(10):
        a, r = rnd.random() * 6.28, rnd.uniform(4, 10)
        px, py = x + r * math.cos(a), y + r * 0.7 * math.sin(a)
        d.ellipse([px - 2, py - 2, px + 2, py + 1], fill=(92, 80, 70))
    d.ellipse([x - 5, y - 3, x + 4, y + 3], fill=(240, 238, 230))
    for _ in range(6):
        a, r = rnd.random() * 6.28, rnd.uniform(6, 13)
        d.point((x + r * math.cos(a), y + r * 0.7 * math.sin(a)), fill=(236, 234, 226))
    d.point((x - 2, y - 2), fill=(255, 255, 250))


for k, a in enumerate(APPARTS):
    y0 = oy(k)
    fx, fy = fissure(a["carreau"][0], y0 + a["carreau"][1])
    RESERVES.append((a["nom"], "carreau", fx, fy, fx, fy))
    tx, ty = a["tache"]
    tache(tx, y0 + ty)
    RESERVES.append((a["nom"], "tache", tx, y0 + ty, tx, y0 + ty))

# lumière entrant par les fenêtres (vers l'est)
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
for k, a in enumerate(APPARTS):
    for (f0, f1, _) in a["fenetres"]:
        t, b = oy(k) + f0, oy(k) + f1
        ld.polygon([(XF, t), (XF, b), (XF + 130, b + 26), (XF + 130, t + 26)], fill=(255, 250, 225, 26))
        ld.polygon([(XF, t + 8), (XF, b - 8), (XF + 70, b + 6), (XF + 70, t + 20)], fill=(255, 250, 225, 18))
img = set_img(Image.alpha_composite(img.convert("RGBA"), light).convert("RGB"))
d = C.d


# ======================= MURS =======================
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)
md.rectangle([0, 0, XF - 1, YB + 13], fill=255)                      # façade ouest
md.rectangle([XE, 0, XE + 11, YB + 13], fill=255)                     # mur est du couloir
md.rectangle([0, 0, XE + 11, 13], fill=255)                           # mur nord
md.rectangle([0, YB, XE + 11, YB + 13], fill=255)                     # mur sud
md.rectangle([XC, 0, XC + 11, YP + 13], fill=255)                     # cloison palière
for k in range(1, 6):
    md.rectangle([0, k * HA, XC + 11, k * HA + 13], fill=255)        # refends (dont palier)
for k, a in enumerate(APPARTS):
    y0 = oy(k)
    for (l, t, r, b) in a["cloisons"]:
        md.rectangle([l, max(y0 + t, y0 - 14), r, y0 + b], fill=255)
    for (l, t, r, b) in a["trous"]:
        if r - l > b - t:                                             # porte dans une cloison horizontale
            md.rectangle([l, y0 + t - 6, r, y0 + b + 6], fill=0)
        else:
            md.rectangle([l - 6, y0 + t, r + 6, y0 + b], fill=0)
    p0, p1 = a["porte"]
    md.rectangle([XC, y0 + p0, XC + 11, y0 + p1], fill=0)            # porte palière
# l'ascenseur et l'escalier sont au palier ; le couloir débouche sur le palier
render_walls(mask)


# ---------------- fenêtres de la façade ouest (vues de dessus) ----------------
FEN = []


def fenetre(t, b, rayee):
    d.rectangle([2, t, XF - 2, b], fill=(206, 210, 214), outline=FRAME)        # dormant
    d.rectangle([6, t + 3, XF - 6, b - 3], fill=GLASS_C, outline=(130, 150, 160))
    m = (t + b) // 2
    d.line([(5, m), (XF - 5, m)], fill=FRAME, width=2)                          # meneau : 2 vantaux
    for yy in (t + 6, m + 5):
        d.line([(8, yy + 6), (11, yy)], fill=GLASS_L)
    d.rectangle([XF, t + 2, XF + 3, b - 2], fill=(244, 244, 240), outline=(160, 160, 156))   # tablette
    bloque([XF, t + 2, XF + 3, b - 2])
    if rayee:                                                                   # rayure : trait clair en zigzag
        y = t + 10
        pts = [(7, y), (9, y + 5), (8, y + 8), (12, y + 14), (11, y + 18), (15, y + 24)]
        d.line([(p[0] + 1, p[1] + 1) for p in pts], fill=(96, 120, 132))
        d.line(pts, fill=(252, 252, 255))
        return 11, y + 12
    return None


for k, a in enumerate(APPARTS):
    for (f0, f1, rayee) in a["fenetres"]:
        r = fenetre(oy(k) + f0, oy(k) + f1, rayee)
        if r:
            RESERVES.append((a["nom"], "fenetre", XF + 26, r[1], r[0], r[1]))


# ---------------- traces sur les murs blancs (faces) ----------------
def trace(x, y_mur):
    y = face_top(x, y_mur)
    rnd = random.Random(x + y)
    for i in range(14):                                           # traînée grise (main sale, roulette)
        px, py = x - 7 + i, y + 6 + round(2 * math.sin(i / 2.2)) + rnd.randint(-1, 1)
        d.point((px, py), fill=(132, 124, 114))
        d.point((px, py + 1), fill=(160, 152, 142))
    for (dx, dy) in [(-3, 3), (-1, 2), (1, 3), (3, 2), (5, 4)]:  # doigts
        d.line([(x + dx, y + dy), (x + dx, y + dy + 3)], fill=(140, 132, 122))
    d.ellipse([x - 3, y + 6, x + 4, y + 11], fill=(150, 142, 132))
    return x, y + 8


for k, a in enumerate(APPARTS):
    tx, tm = a["trace"]
    px, py = trace(tx, oy(k) + tm)
    RESERVES.append((a["nom"], "trace", px, face_bottom(tx, oy(k) + tm) + 6, px, py))


# ---------------- portes palières (ouvertes vers l'intérieur) + plaques ----------------
CH = {"A": ["010", "101", "111", "101", "101"], "0": ["111", "101", "101", "101", "111"],
      "1": ["010", "110", "010", "010", "111"], "2": ["110", "001", "010", "100", "111"],
      "3": ["110", "001", "010", "001", "110"], "4": ["101", "101", "111", "001", "001"],
      "5": ["111", "100", "110", "001", "110"]}


def texte35(x, y, s, col):
    for i, ch in enumerate(s):
        for j, row in enumerate(CH[ch]):
            for ii, v in enumerate(row):
                if v == "1":
                    d.point((x + i * 4 + ii, y + j), fill=col)


DOOR, DOOR_F, DOOR_D = (150, 110, 74), (124, 88, 56), (74, 50, 30)


def porte_palière(k, a):
    y0 = oy(k)
    p0, p1 = a["porte"]
    t, b = y0 + p0, y0 + p1
    d.rectangle([XC, t, XC + 11, b], fill=(176, 176, 172), outline=(120, 120, 116))   # seuil alu
    d.line([(XC + 5, t + 1), (XC + 5, b - 1)], fill=(150, 150, 146))
    # vantail ouvert à 90°, charnière en bas de la baie, côté appartement
    l, r = XC - 52, XC - 1
    box3d([l, b - 3, r, b], 15, DOOR, DOOR_F, outline=DOOR_D, hi=(176, 134, 92))
    d.rectangle([l + 4, b - 13, r - 4, b - 3], outline=(146, 106, 70))            # moulure
    d.line([(l + 5, b - 12), (r - 5, b - 12)], fill=(112, 78, 48))
    d.rectangle([l + 2, b - 9, l + 5, b - 8], fill=(226, 196, 110), outline=(120, 92, 36))   # béquille
    d.line([(r - 1, b - 14), (r - 1, b - 1)], fill=(90, 92, 96))                   # paumelles
    d.line([(l, b + 1), (r, b + 1)], fill=(120, 116, 110))
    # plaque laiton sur le dessus de la cloison, au-dessus de la porte
    pt = t - 16
    d.rectangle([XC, pt, XC + 11, pt + 8], fill=(196, 160, 72), outline=(120, 92, 36))
    texte35(XC + 3, pt + 2, a["nom"][0] + a["nom"][2], (70, 50, 20))


for k, a in enumerate(APPARTS):
    add(oy(k) + a["porte"][1], porte_palière, k, a)


# ======================= CUISINES =======================
def quad3d(pts, h, top, front, outline):
    """Prisme sur une empreinte quelconque (4 coins, sens horaire depuis le haut-gauche)."""
    up = [(x, y - h) for x, y in pts]
    bas = sorted(range(4), key=lambda i: pts[i][1])[2:]          # les deux coins les plus bas
    i, j = sorted(bas, key=lambda i: pts[i][0])
    C.d.polygon([pts[i], pts[j], up[j], up[i]], fill=front, outline=outline)
    C.d.polygon(up, fill=top, outline=outline)
    return up


def cuisine(k, a):
    y0 = oy(k)
    x0, n, ie, ip, it, col = a["cuisine"]
    plan, facade, cont = CUIS[k]
    M, P, h = 38, 36, 12                                         # module 60 cm, profondeur 56 cm
    yb = face_bottom(x0 + 10, y0 - 1)
    droits = [i for i in range(n) if i != it]
    # modules alignés : plan continu par groupes contigus
    groupes, g = [], []
    for i in droits:
        if g and i != g[-1] + 1:
            groupes.append(g)
            g = []
        g.append(i)
    if g:
        groupes.append(g)
    for g in groupes:
        l, r = x0 + g[0] * M, x0 + (g[-1] + 1) * M - 1
        box3d([l, yb, r, yb + P], h, plan, facade, outline=cont, hi=lighter(plan, 10))
        for i in g:                                              # portes des caissons
            xx = x0 + i * M
            C.d.line([(xx + M // 2, yb + P - h + 2), (xx + M // 2, yb + P - 2)], fill=darker(facade, .8))
            C.d.line([(xx + M // 2 - 3, yb + P - h + 3), (xx + M // 2 - 3, yb + P - h + 5)], fill=(190, 192, 196))
            C.d.line([(xx + M // 2 + 3, yb + P - h + 3), (xx + M // 2 + 3, yb + P - h + 5)], fill=(190, 192, 196))
            if i != g[0]:
                C.d.line([(xx, yb + P - h + 1), (xx, yb + P - 1)], fill=darker(facade, .7))
    # évier sale
    ex = x0 + ie * M + M // 2
    et, eb = yb - h + 5, yb + P - h - 5
    C.d.rectangle([ex - 14, et, ex + 14, eb], fill=(186, 192, 198), outline=(96, 102, 108))
    C.d.rectangle([ex - 11, et + 4, ex + 11, eb - 3], fill=(150, 156, 164), outline=(108, 114, 120))
    C.d.rectangle([ex - 1, et - 3, ex + 1, et + 3], fill=(206, 210, 214), outline=(96, 102, 108))   # robinet
    rnd = random.Random(k)
    for _ in range(16):                                          # dépôts de plâtre et de rouille
        px, py = rnd.randint(ex - 10, ex + 10), rnd.randint(et + 5, eb - 4)
        C.d.point((px, py), fill=rnd.choice([(232, 228, 216), (226, 222, 210), (128, 96, 66), (110, 86, 60)]))
    C.d.ellipse([ex - 6, eb - 11, ex + 2, eb - 5], fill=(150, 116, 80))
    C.d.ellipse([ex - 4, eb - 10, ex, eb - 7], fill=(176, 140, 98))
    C.d.line([(ex + 3, et + 6), (ex + 8, eb - 5)], fill=(224, 220, 208))             # coulure d'enduit
    RESERVES.append((a["nom"], "evier", ex, yb + P + 18, ex, (et + eb) // 2))
    # plaque de cuisson
    px = x0 + ip * M + M // 2
    C.d.rectangle([px - 15, et - 1, px + 15, eb + 1], fill=(36, 36, 40), outline=(14, 14, 16))
    for (dx, dy, r) in [(-8, 5, 5), (8, 5, 4), (-8, 15, 4), (8, 15, 5)]:
        C.d.ellipse([px + dx - r, et + dy - r + 1, px + dx + r, et + dy + r + 1], outline=(70, 70, 76))
    # colonne (four + rangement)
    if col:
        cx0 = x0 + n * M + 1 if col == "droite" else x0 - M - 1
        box3d([cx0, yb, cx0 + M - 2, yb + P], 28, plan, facade, outline=cont, hi=lighter(plan, 10))
        C.d.rectangle([cx0 + 5, yb + P - 24, cx0 + M - 7, yb + P - 14], fill=(40, 40, 44), outline=(20, 20, 22))
        C.d.line([(cx0 + 7, yb + P - 26), (cx0 + M - 9, yb + P - 26)], fill=(190, 192, 196))
    # module de travers : tourné de 8° et décollé du mur
    xt = x0 + it * M
    ang = math.radians(8 if it > 0 else -8)
    cxp, cyp = xt + M / 2, yb + P / 2
    coins = [(xt + 1, yb), (xt + M - 2, yb), (xt + M - 2, yb + P), (xt + 1, yb + P)]
    rot = [(cxp + (x - cxp) * math.cos(ang) - (y - cyp) * math.sin(ang) + 2,
            cyp + (x - cxp) * math.sin(ang) + (y - cyp) * math.cos(ang) + 5) for x, y in coins]
    bloque([min(p[0] for p in rot), min(p[1] for p in rot), max(p[0] for p in rot), max(p[1] for p in rot)])
    shadow("rect", [min(p[0] for p in rot) + 3, min(p[1] for p in rot) + 2, max(p[0] for p in rot) + 4,
                    max(p[1] for p in rot) + 4])
    up = quad3d(rot, h, plan, facade, cont)
    bas = sorted(rot, key=lambda p: p[1])[2:]
    (bx0, by0), (bx1, by1) = sorted(bas)
    mx, my = (bx0 + bx1) / 2, (by0 + by1) / 2
    C.d.line([(mx + 4, my - h + 3), (mx + 2, my - 2)], fill=darker(facade, .7))          # porte entrouverte
    C.d.line([(mx - 3, my - h + 4), (mx - 3, my - h + 6)], fill=(190, 192, 196))
    RESERVES.append((a["nom"], "meuble", round(mx), round(my) + 18, round(mx), round(my) - h // 2))


for k, a in enumerate(APPARTS):
    x0, n = a["cuisine"][:2]
    add(face_bottom(x0 + 10, oy(k) - 1) + 40, cuisine, k, a)


# ======================= COULOIR, PALIER =======================
def issue_secours():
    x0, x1 = XK0 + 34, XK0 + 94
    y = face_top(x0, 6)
    C.d.rectangle([x0, y + 2, x1, y + FACE_H - 1], fill=(150, 156, 162), outline=(90, 96, 102))
    C.d.line([((x0 + x1) // 2, y + 3), ((x0 + x1) // 2, y + FACE_H - 2)], fill=(110, 116, 122))
    C.d.line([(x0 + 4, y + 9), ((x0 + x1) // 2 - 4, y + 9)], fill=(200, 204, 208), width=2)    # barre anti-panique
    C.d.rectangle([x1 + 4, y + 2, x1 + 18, y + 8], fill=(30, 150, 80), outline=(10, 80, 40))   # bloc vert
    C.d.point((x1 + 9, y + 4), fill=(255, 255, 255))
    C.d.line([(x1 + 8, y + 5), (x1 + 12, y + 6)], fill=(255, 255, 255))


issue_secours()


def ascenseur():
    x0, x1 = 300, 372
    y = face_top(x0, YP + 6)
    C.d.rectangle([x0 - 4, y, x1 + 4, y + FACE_H - 1], fill=(120, 124, 130), outline=(70, 74, 80))
    C.d.rectangle([x0, y + 1, x1, y + FACE_H - 1], fill=(184, 188, 194), outline=(96, 100, 106))
    C.d.line([((x0 + x1) // 2, y + 1), ((x0 + x1) // 2, y + FACE_H - 1)], fill=(110, 114, 120))
    for xx in range(x0 + 4, x1 - 2, 9):
        C.d.line([(xx, y + 3), (xx, y + FACE_H - 3)], fill=(198, 202, 208))
    C.d.rectangle([x1 + 10, y + 5, x1 + 14, y + 12], fill=(60, 62, 68), outline=(30, 30, 34))  # bouton d'appel
    C.d.point((x1 + 12, y + 7), fill=(250, 190, 60))
    C.d.point((x1 + 12, y + 10), fill=(250, 190, 60))


ascenseur()


def escalier():
    """Escalier droit qui descend vers l'ouest, garde-corps côté palier."""
    l, t, r, b = XF, YP + 14, 210, YB - 1
    for i, x in enumerate(range(r, l, -12)):
        s = 176 - i * 7
        C.d.rectangle([max(l, x - 11), t, x, b], fill=(s, s - 2, s - 6))
        C.d.line([(x, t), (x, b)], fill=(s + 22, s + 20, s + 16))
    C.d.rectangle([l, t, r, t + 3], fill=(90, 94, 100))
    C.d.rectangle([l, b - 3, r, b], fill=(90, 94, 100))
    C.d.rectangle([r + 1, t + 20, r + 4, b], fill=(110, 114, 120), outline=(60, 62, 68))     # garde-corps
    for yy in range(t + 24, b, 10):
        C.d.line([(r + 2, yy), (r + 3, yy)], fill=(150, 154, 160))


add(YB - 1, escalier)


def extincteur(x, y):
    bloque([x - 5, y - 3, x + 5, y + 3], "ellipse")
    shadow("ellipse", [x - 5, y - 1, x + 9, y + 5])
    C.d.rounded_rectangle([x - 5, y - 18, x + 5, y + 2], 3, fill=(204, 40, 36), outline=(110, 16, 14))
    C.d.line([(x - 3, y - 16), (x - 3, y - 1)], fill=(236, 90, 80))
    C.d.rectangle([x - 2, y - 22, x + 2, y - 18], fill=(40, 40, 44))
    C.d.rectangle([x - 4, y - 10, x + 4, y - 6], fill=(240, 240, 236))


def pots_peinture(x, y):
    bloque([x - 10, y - 4, x + 18, y + 4])
    shadow("rect", [x - 9, y - 2, x + 20, y + 6])
    for dx, col in [(0, (200, 60, 50)), (12, (60, 110, 180))]:
        C.d.rectangle([x + dx - 6, y - 10, x + dx + 6, y + 3], fill=(236, 236, 232), outline=(120, 120, 116))
        C.d.ellipse([x + dx - 6, y - 13, x + dx + 6, y - 7], fill=col, outline=darker(col, .6))


def escabeau(x, y):
    bloque([x - 10, y - 6, x + 10, y + 4])
    shadow("rect", [x - 9, y - 3, x + 13, y + 6])
    for yy in range(y - 26, y + 1, 7):
        C.d.line([(x - 8, yy), (x + 8, yy)], fill=(150, 154, 160), width=2)
    C.d.line([(x - 9, y + 2), (x - 7, y - 30)], fill=(110, 114, 120), width=2)
    C.d.line([(x + 9, y + 2), (x + 7, y - 30)], fill=(110, 114, 120), width=2)
    C.d.rectangle([x - 7, y - 33, x + 7, y - 29], fill=(220, 120, 40), outline=(130, 66, 20))


add(1203, extincteur, XK1 - 8, 1200)
add(424, extincteur, XK1 - 8, 420)
add(820, pots_peinture, XK1 - 22, 816)
add(1626, escabeau, XK1 - 14, 1622)
C.capture = True          # chaque objet devient aussi un calque de profondeur pour le jeu
draw_queue()

img = C.img
img.save(OUT / "rosais_map.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "rosais_map_x2.png")

# ======================= IMAGE QUADRILLÉE + RÉSERVES =======================
ROOMS = [(a["nom"], (240, oy(k) + 190)) for k, a in enumerate(APPARTS)]
ROOMS += [("COULOIR", (540, 980)), ("PALIER", (420, 2010)), ("ASCENSEUR", (336, 1960))]
grid = grille(img, ROOMS, OUT / "rosais_grille.png")
from PIL import ImageFont                                                # noqa: E402
gd = ImageDraw.Draw(grid)
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 14)
LETTRE = {"carreau": "C", "trace": "T", "evier": "E", "tache": "S", "fenetre": "F", "meuble": "M"}
for (nom, typ, px, py, dx, dy) in RESERVES:
    X, Y = 56 + dx * 2, 56 + dy * 2
    gd.ellipse([X - 13, Y - 13, X + 13, Y + 13], outline=(255, 30, 30), width=3)
    gd.text((X + 16, Y - 16), LETTRE[typ], fill=(255, 255, 255), font=font, stroke_width=3, stroke_fill=(200, 0, 0))
grid.save(OUT / "rosais_grille.png")

# ======================= DONNÉES DU JEU =======================
# réserves : point photo (x, y : au sol, là où Héléna doit s'approcher) et défaut (gx, gy : gommette)
import numpy as np                                                       # noqa: E402
ordre = {a["nom"]: k for k, a in enumerate(APPARTS)}
C.points["reserves"] = [{"app": n, "type": t, "x": round(px), "y": round(py), "gx": round(dx), "gy": round(dy)}
                        for (n, t, px, py, dx, dy) in sorted(RESERVES, key=lambda r: (ordre[r[0]], r[1]))]
interdit = np.zeros((H, W), bool)
interdit[:, XE + 12:] = True                                             # hors jeu
interdit[YP + 14:YB, XF:215] = True                                      # escalier droit (hors jeu)
export_jeu("rosais", interdit, None, depart=(336, 1996))
print("OK", img.size, len(RESERVES), "réserves")

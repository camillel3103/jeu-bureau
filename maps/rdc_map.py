"""Carte du RDC (v3, vue 3/4), générée à partir du plan d'archi tourné de 90° horaire.

Échelle : 64 px/m  (1 tuile 16 px = 25 cm).
Coordonnées sources : pixels du plan d'origine (image 1452x528, ~2,707 cm/px),
converties par U() / V() vers la carte.
Rendu 3/4 : murs blancs avec face visible sous chaque mur, meubles = dessus décalé vers le haut
de leur hauteur + face avant ; les objets sont dessinés du haut vers le bas de l'écran.
Sorties : rdc_map.png (1x), rdc_map_x2.png, rdc_grille.png (quadrillage 1 m numéroté).
"""
import math
import random
from functools import partial
from pathlib import Path
from PIL import Image, ImageDraw

from rendu3d import *  # noqa: F401,F403  (moteur commun)
from rendu3d import C, set_img, render_walls, draw_queue, grille, capture, bloque, export_jeu

OUT = Path(__file__).parent
random.seed(3)

img = set_img(Image.new("RGB", (W, H), (58, 58, 64)))
d = C.d


# ======================= EXTÉRIEUR =======================
for x in range(0, W):
    for y in range(416, H):
        if (x < 29 or x >= 611) and (x // 8 + y // 8) % 2 == 0:
            img.putpixel((x, y), (64, 64, 71))

GRASS = [(98, 156, 72), (90, 146, 66), (106, 166, 78), (84, 138, 62)]
for y in range(0, 416):
    for x in range(0, W):
        c = GRASS[0]
        r = random.random()
        if r < 0.10:
            c = GRASS[1]
        elif r < 0.16:
            c = GRASS[2]
        elif r < 0.19:
            c = GRASS[3]
        img.putpixel((x, y), c)
for _ in range(900):
    x, y = random.randrange(W), random.randrange(2, 414)
    d.line([(x, y), (x, y - 2)], fill=(74, 126, 56))
for x in range(0, W, 12):
    r = random.randint(9, 13)
    d.ellipse([x - 4, -8, x + 18, 14 + r // 2], fill=(46, 96, 52), outline=(30, 64, 36))
for _ in range(120):
    img.putpixel((random.randrange(W), random.randrange(0, 16)), (66, 122, 70))
d.rectangle([22, 12, 28, 415], fill=(170, 160, 146), outline=(110, 100, 90))
d.rectangle([611, 12, 617, 415], fill=(170, 160, 146), outline=(110, 100, 90))


def bush(cx, cy, r, col=(52, 112, 58)):
    bloque([cx - r * .8, cy - r * .6, cx + r * .8, cy + r * .8], "ellipse")
    shadow("ellipse", [cx - r + 3, cy - r + 6, cx + r + 4, cy + r + 6])
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(28, 66, 34))
    for _ in range(r * 2):
        a, rr = random.random() * 6.28, random.random() * r * 0.8
        img.putpixel((int(cx + rr * math.cos(a)), int(cy + rr * math.sin(a))), (84, 150, 80))


def palm(cx, cy, r):
    bloque([cx - 7, cy - 4, cx + 7, cy + 6], "ellipse")                # tronc
    shadow("ellipse", [cx - r // 2 + 6, cy - r // 3 + 10, cx + r // 2 + 6, cy + r // 3 + 10])
    for k in range(14):
        a = k * 2 * math.pi / 14
        x2, y2 = cx + r * math.cos(a), cy + r * 0.8 * math.sin(a)
        d.line([(cx, cy), (x2, y2)], fill=(40, 96, 48), width=4)
        d.line([(cx, cy), (x2, y2)], fill=(76, 140, 70), width=2)
    d.ellipse([cx - 5, cy - 5, cx + 5, cy + 5], fill=(120, 90, 60), outline=(70, 50, 30))


palm(70, 90, 46)
palm(560, 70, 38)
bush(46, 360, 14)
bush(590, 360, 16)
bush(600, 200, 12, (60, 120, 66))
for _ in range(40):
    x, y = random.randint(40, 84), random.randint(170, 330)
    d.rectangle([x, y, x + 1, y + 1], fill=random.choice([(230, 90, 90), (240, 210, 90), (240, 240, 240)]))

# potager : plants de tomates au fond du jardin, sur la largeur de la table
TX0, TX1 = 214, 438
shadow("rect", [TX0 - 2, 68, TX1 + 10, 76])
bloque([TX0 - 6, 0, TX1 + 6, 70])
d.rectangle([TX0 - 6, 22, TX1 + 6, 70], fill=(96, 64, 40), outline=(60, 38, 22))     # bac en bois
d.rectangle([TX0 - 2, 26, TX1 + 2, 60], fill=(92, 66, 48))                           # terre
d.rectangle([TX0 - 6, 61, TX1 + 6, 70], fill=(128, 88, 54), outline=(60, 38, 22))    # face avant du bac
for x in range(TX0, TX1 + 6, 18):
    d.line([(x, 62), (x, 69)], fill=(104, 70, 42))
for _ in range(160):
    img.putpixel((random.randint(TX0, TX1), random.randint(27, 59)), (74, 52, 36))


def tomato_plant(cx, cy):
    d.line([(cx + 3, cy - 20), (cx + 3, cy + 6)], fill=(196, 170, 110), width=2)     # tuteur
    for (dx, dy, r) in [(-5, -8, 7), (5, -10, 6), (0, -14, 6), (-6, 0, 6), (6, 0, 6), (0, -3, 7)]:
        d.ellipse([cx + dx - r, cy + dy - r, cx + dx + r, cy + dy + r], fill=(56, 120, 52), outline=(30, 74, 32))
    for _ in range(6):
        img.putpixel((cx + random.randint(-8, 8), cy + random.randint(-16, 4)), (96, 160, 80))
    for (dx, dy) in random.sample([(-6, -4), (4, -8), (-2, 2), (7, 1), (0, -12), (-8, -10)], 4):
        c = random.choice([(214, 48, 40), (230, 70, 50), (226, 150, 50)])
        d.ellipse([cx + dx - 2, cy + dy - 2, cx + dx + 2, cy + dy + 2], fill=c, outline=(120, 24, 20))
        img.putpixel((cx + dx - 1, cy + dy - 1), (255, 190, 170))


for row_y in (40, 58):
    for i in range(8):
        tomato_plant(TX0 + 14 + i * 28 + (7 if row_y == 58 else 0), row_y)

# terrasse béton
T = [round(U(391)), round(V(366)), round(U(118)), round(V(514))]
d.rectangle(T, fill=(150, 150, 146), outline=(104, 104, 100))
for x in range(T[0], T[2], 64):
    d.line([(x, T[1]), (x, T[3])], fill=(138, 138, 134))
for y in range(T[1], T[3], 64):
    d.line([(T[0], y), (T[2], y)], fill=(138, 138, 134))
for _ in range(500):
    img.putpixel((random.randint(T[0] + 1, T[2] - 1), random.randint(T[1] + 1, T[3] - 1)),
                 random.choice([(160, 160, 156), (140, 140, 136)]))
d.line([(T[0], T[1] + 1), (T[2], T[1] + 1)], fill=(170, 170, 166))
# pas japonais (s'arrêtent avant le potager)
for i, y in enumerate(range(146, 82, -24)):
    x = 326 + (8 if i % 2 else -8)
    d.ellipse([x - 10, y - 6, x + 10, y + 6], fill=(170, 166, 156), outline=(120, 116, 108))
    d.arc([x - 8, y - 5, x + 6, y + 3], 180, 300, fill=(196, 192, 184))

# trottoir + chaussée
d.rectangle([0, 1920, W, 2047], fill=(176, 172, 164))
for x in range(0, W, 32):
    d.line([(x, 1920), (x, 2047)], fill=(162, 158, 150))
for y in range(1920, 2047, 32):
    d.line([(0, y), (W, y)], fill=(162, 158, 150))
d.rectangle([0, 2044, W, 2049], fill=(200, 198, 192), outline=(120, 118, 112))
d.rectangle([0, 2050, W, H], fill=(70, 72, 76))
for _ in range(400):
    img.putpixel((random.randrange(W), random.randint(2051, H - 1)), (82, 84, 88))
for x in range(8, W, 48):
    d.rectangle([x, 2064, x + 24, 2066], fill=(236, 236, 230))

# ======================= SOLS INTÉRIEURS (gris uni) =======================
FLOOR = (206, 206, 202)
d.rectangle(R(514, 1382, 90, 426), fill=FLOOR)
g = R(1192, 1377, 101, 300)                       # garage : béton
d.rectangle(g, fill=(176, 174, 168))
for _ in range(700):
    img.putpixel((random.randint(g[0], g[2]), random.randint(g[1], g[3])),
                 random.choice([(184, 182, 176), (168, 166, 160)]))
d.ellipse([410, 1760, 450, 1782], fill=(156, 154, 150))   # tache d'huile

# lumière entrant par les baies
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
for box, sens in [((514, 527, 131, 206), 1), ((514, 527, 296, 371), 1),
                  ((1375, 1382, 281, 317), -1), ((1375, 1382, 318, 344), -1),
                  ((1375, 1382, 345, 418), -1)]:
    l, t, r, b = R(*box)
    y0 = b + FACE_H if sens > 0 else t
    ld.polygon([(l, y0), (r, y0), (r + 22, y0 + sens * 120), (l + 22, y0 + sens * 120)], fill=(255, 250, 225, 30))
    ld.polygon([(l + 6, y0), (r - 6, y0), (r + 10, y0 + sens * 60), (l + 18, y0 + sens * 60)],
               fill=(255, 250, 225, 20))
img = set_img(Image.alpha_composite(img.convert("RGBA"), light).convert("RGB"))
d = C.d

# ======================= MURS =======================
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)


def wall(x0, x1, y0, y1, min_px=6):
    l, t, r, b = R(x0, x1, y0, y1)
    if r - l + 1 < min_px:
        c = (l + r) / 2
        l, r = round(c - min_px / 2), round(c + min_px / 2) - 1
    if b - t + 1 < min_px:
        c = (t + b) / 2
        t, b = round(c - min_px / 2), round(c + min_px / 2) - 1
    md.rectangle([l, t, r, b], fill=255)


def hole_v(xa, xb, y0, y1):
    l, t, r, b = R(xa, xb, y0, y1)
    md.rectangle([l, t - 6, r, b + 6], fill=0)


def hole_h(x0, x1, ya, yb):
    l, t, r, b = R(x0, x1, ya, yb)
    md.rectangle([l - 6, t, r + 6, b], fill=0)


# extérieurs
wall(514, 1382, 90, 101)
wall(514, 717, 412, 426)
wall(717, 1382, 419, 426)
wall(514, 527, 90, 426)           # façade jardin
wall(1375, 1382, 90, 426, 12)     # façade boulevard
# cloisons
wall(527, 773, 215, 218)          # salle de pause / pôle chantier
wall(771, 774, 212, 218)
wall(745, 797, 176, 179)          # sous la kitchenette
wall(771, 774, 101, 179)          # kitchenette / sas WC (lave-mains et ballon ECS de l'autre côté)
wall(832, 835, 101, 218)          # bloc sanitaires
wall(835, 900, 136, 139)
wall(835, 900, 181, 184)
wall(897, 900, 101, 200)
wall(835, 881, 215, 218)
wall(1068, 1071, 101, 270)        # rangement / réunion
wall(1068, 1181, 183, 186)
wall(1100, 1181, 309, 312)
wall(1178, 1192, 101, 314)        # réunion / garage
wall(1178, 1256, 300, 314)
wall(1290, 1377, 298, 302)
wall(1213, 1217, 314, 419)        # sas
wall(1217, 1335, 376, 379)        # garde-corps escalier droit
wall(802, 880, 273, 276)          # bureau dirigeant
wall(784, 787, 291, 419)
wall(897, 900, 292, 419)
wall(527, 539, 234, 271)          # gaine / pilier
# arrondis (relevés sur le plan)
cx, cy = P(1100, 270)
rx, ry = 41 * CM_PX * .64, 31 * CM_PX * .64
md.arc([cx - rx, cy - ry, cx + rx, cy + ry], 180, 270, fill=255, width=6)
for (ox, oy, rad, a0, a1) in [(802, 291, 16.5, 270, 360), (880, 292, 18, 0, 90), (881, 200, 17, 90, 180)]:
    cx, cy = P(ox, oy)
    rr = rad * CM_PX * PX_M / 100 + 3
    md.arc([cx - rr, cy - rr, cx + rr, cy + rr], a0, a1, fill=255, width=6)

# ouvertures
SLIDING = [(514, 527, 296, 371), (514, 527, 131, 206)]     # porte-fenêtres coulissantes
for box in SLIDING:
    hole_v(*box)
hole_v(771, 774, 180, 211)        # salle de pause
hole_v(832, 835, 104, 132)        # WC1
hole_v(832, 835, 142, 175)        # WC2
hole_v(832, 835, 187, 212)        # douche
hole_v(1068, 1071, 123, 156)      # rangement
hole_h(1123, 1151, 309, 312)      # réunion
hole_h(1257, 1289, 300, 314)      # garage
hole_v(1213, 1217, 322, 371)      # sas -> entrée
hole_h(1336, 1370, 376, 379)      # escalier droit
hole_h(848, 878, 273, 276)        # bureau dirigeant
hole_v(1375, 1382, 318, 344)      # entrée principale
hole_v(1375, 1382, 140, 244)      # porte de garage
GLASS = []
for box in [(1375, 1382, 281, 317), (1375, 1382, 345, 418), (784, 787, 292, 354), (1068, 1071, 203, 270)]:
    l, t, r, b = R(*box)
    if b - t < 5:
        c = (t + b) // 2
        t, b = c - 2, c + 3
    md.rectangle([l, t, r, b], fill=0)
    GLASS.append((l, t, r, b))
    bloque([l, t, r, b + FACE_H])                     # vitrage + sa face : infranchissables

# rendu : dessus blanc cerné + face blanche avec plinthe (vue 3/4)
render_walls(mask)
mpx, face = C.mpx, C.face
# vitrages (dessus fin + face vitrée)
for l, t, r, b in GLASS:
    d.rectangle([l, t, r, b], fill=(200, 222, 230), outline=FRAME)
    glass_face(l, r, b + 1)
# porte-fenêtres coulissantes : un vantail fixe vitré, l'autre ouvert (glissé derrière)
for box in SLIDING:
    l, t, r, b = R(*box)
    d.rectangle([l, t, r, b], fill=(184, 184, 180), outline=(120, 120, 116))      # seuil / rail
    d.line([(l, (t + b) // 2), (r, (t + b) // 2)], fill=(150, 150, 146))
    mid = (l + r) // 2
    d.rectangle([l, b + 1, mid + 6, b + FACE_H], fill=GLASS_C, outline=FRAME)          # vantails superposés
    d.rectangle([l + 2, b + 3, mid + 4, b + FACE_H - 2], outline=(140, 170, 184))
    d.line([(mid - 4, b + 2), (mid - 4, b + FACE_H - 1)], fill=FRAME)
    for xx in (l + 6, l + 30):
        d.line([(xx, b + FACE_H - 4), (xx + 7, b + 3)], fill=GLASS_L)
    d.rectangle([mid - 8, b + 8, mid - 6, b + 12], fill=(80, 80, 84))                 # poignée
    d.rectangle([r - 2, b + 1, r, b + FACE_H], fill=FRAME)                              # dormant
# porte de garage sectionnelle (fermée), vue de la rue
l, t, r, b = R(1375, 1382, 140, 244)
d.rectangle([l, t, r, b], fill=(150, 156, 162), outline=(80, 86, 92))
d.rectangle([l, b + 1, r, b + FACE_H + 6], fill=(166, 172, 178), outline=(80, 86, 92))
for yy in range(b + 4, b + FACE_H + 6, 4):
    d.line([(l + 1, yy), (r - 1, yy)], fill=(136, 142, 148))
# entrée principale : seuil + encadrement vu de la rue
l, t, r, b = R(1375, 1382, 318, 344)
d.rectangle([l, t, r, b], fill=(160, 156, 150), outline=(110, 106, 100))
d.rectangle([l, b + 1, r, b + FACE_H + 6], fill=(120, 118, 114))
d.rectangle([l + 2, b + 1, r - 2, b + FACE_H + 4], fill=(184, 182, 176))
d.rectangle([l, b + 1, l + 2, b + FACE_H + 6], fill=FRAME)
d.rectangle([r - 2, b + 1, r, b + FACE_H + 6], fill=FRAME)

# ======================= OBJETS (3/4) =======================


# ---------------- pôle chantier ----------------
DESKS = [((578, 633, 221, 295), True), ((684, 711, 221, 295), False),
         ((578, 633, 335, 410), True), ((684, 739, 335, 410), True)]
SEATS = [(556, 579, 247, 270, "+x"), (634, 655, 247, 270, "-x"), (661, 684, 247, 270, "+x"),
         (556, 579, 362, 385, "+x"), (634, 655, 362, 385, "-x"), (661, 684, 362, 385, "+x"),
         (740, 761, 360, 382, "-x")]


def desk_with_stuff(box, double, seats_on):
    white_desk(R(*box), double)
    for (cx, cy, f, k) in seats_on:
        clutter(cx, cy, f, k)


desk_seats = {i: [] for i in range(len(DESKS))}
for k, (x0, x1, y0, y1, f) in enumerate(SEATS):
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    face_ = FACING[f]
    add(cy + 12, office_chair, cx, cy, face_)
    fx, fy = vec(face_)
    tx, ty = cx + 30 * fx, cy + 30 * fy
    for i, (box, _) in enumerate(DESKS):
        l, t, r, b = R(*box)
        if l <= tx <= r and t <= ty <= b:
            desk_seats[i].append((cx, cy, face_, k))
    bx, by = cx - 22 * (-fy) + 4 * fx, cy - 22 * fx + 4 * fy
    add(by + 2, bin3d, bx, by)
for i, (box, dbl) in enumerate(DESKS):
    add(R(*box)[3], desk_with_stuff, box, dbl, desk_seats[i])


# ---------------- salle de pause ----------------
def pause_table():
    l, t, r, b = oak3d(R(576, 686, 144, 175))
    cx, cy = (l + r) // 2, (t + b) // 2
    d.ellipse([cx - 9, cy - 9, cx + 9, cy + 7], fill=(230, 226, 214), outline=(120, 110, 96))
    for (dx, dy, c) in [(-4, -4, (220, 70, 50)), (3, -3, (240, 200, 50)), (0, 2, (120, 180, 70)), (-4, 2, (240, 150, 40))]:
        d.ellipse([cx + dx - 3, cy + dy - 3, cx + dx + 3, cy + dy + 3], fill=c, outline=(80, 50, 30))
    for (dx, dy, i) in [(-12, 30, 0), (12, 58, 1), (-10, 150, 3), (11, 120, 2)]:
        mug(cx + dx, t + dy, MUGS[i])
    C.points["table_pause"] = {"x": cx - 12, "y": t + 80, "sol": t + 80 + 8}     # où poser la tasse
    d.rectangle([cx - 13, b - 34, cx + 13, b - 14], fill=(236, 220, 190), outline=(140, 110, 70))
    d.ellipse([cx - 9, b - 30, cx - 1, b - 24], fill=(214, 160, 80), outline=(140, 96, 40))
    d.ellipse([cx + 1, b - 26, cx + 9, b - 18], fill=(214, 160, 80), outline=(140, 96, 40))


add(R(576, 686, 144, 175)[3], pause_table)
for xc in (587.5, 609, 631, 652.5, 675):
    cx, cy = P(xc, 136)
    add(cy + 10, dining_chair, cx, cy, FACING["+y"])
    cx, cy = P(xc, 183)
    add(cy + 10, dining_chair, cx, cy, FACING["-y"])
cx, cy = P(569, 159.5)
add(cy + 10, dining_chair, cx, cy, FACING["+x"])
cx, cy = P(693, 159.5)
add(cy + 10, dining_chair, cx, cy, FACING["-x"])
x, y = P(535, 110)
add(y + 4, plant3d, x, y)


# kitchenette noire, évier à gauche (adossée à la cloison du sas WC)
def kitchenette():
    l, t, r, b = R(747, 771, 128, 176)
    top = box3d([l, t, r, b], 10, BLACK, BLACK_F, outline=(12, 12, 14), hi=BLACK_L)
    for xx in range(l + 20, r, 20):                                   # portes de placards
        d.line([(xx, b - 9), (xx, b - 1)], fill=(60, 60, 66))
        d.line([(xx - 3, b - 6), (xx - 3, b - 4)], fill=(170, 172, 178))
    tl, tt, tr, tb = top
    d.rectangle([tl + 4, tt + 5, tl + 34, tb - 5], fill=(176, 184, 190), outline=(90, 96, 102))   # évier inox
    d.rectangle([tl + 7, tt + 8, tl + 31, tb - 8], fill=(140, 148, 156), outline=(100, 106, 112))
    d.ellipse([tl + 17, tt + 2, tl + 21, tt + 6], fill=(200, 204, 210), outline=(90, 96, 102))  # robinet
    d.line([(tl + 19, tt + 4), (tl + 19, tt + 12)], fill=(200, 204, 210), width=2)
    mx = tl + 46                                                       # machine à café
    C.points["machine_cafe"] = {"x": mx, "y": tt - 2, "sol": tb + 12}    # niveau 10 : Camille y prend un café
    d.rectangle([mx - 6, tt + 4, mx + 6, tb - 6], fill=(24, 24, 26), outline=(8, 8, 10))
    d.rectangle([mx - 6, tt - 8, mx + 6, tt + 4], fill=(36, 36, 40), outline=(8, 8, 10))
    d.rectangle([mx - 3, tt - 5, mx + 1, tt - 2], fill=(220, 60, 50))
    mug(mx + 14, tb - 6, MUGS[2])
    l2, t2, r2, b2 = R(747, 771, 101, 127)                             # réfrigérateur noir
    box3d([l2, t2, r2, b2], 26, (40, 40, 44), (28, 28, 32), outline=(10, 10, 12), hi=(70, 70, 78))
    d.line([(l2 + 1, b2 - 14), (r2 - 1, b2 - 14)], fill=(54, 54, 60))
    d.rectangle([l2 + 4, b2 - 22, l2 + 6, b2 - 16], fill=(160, 164, 170))
    d.rectangle([l2 + 4, b2 - 11, l2 + 6, b2 - 4], fill=(160, 164, 170))


add(R(747, 771, 101, 176)[3], kitchenette)


# sas WC : lave-mains et placard du ballon ECS, au pied de la cloison


def sanitaires_sas():
    yb = face_bottom(round(U(117)), round(V(772)))
    l, _, r, _ = R(772, 793, 101, 133)
    top = box3d([l, yb, r, yb + 24], 9, WHITE, WHITE_F, hi=(255, 255, 255))
    tl, tt, tr, tb = top
    d.ellipse([tl + 8, tt + 4, tr - 8, tb - 3], fill=(236, 242, 246), outline=(120, 130, 136))
    d.ellipse([tl + 12, tt + 7, tr - 12, tb - 6], fill=(196, 216, 226))
    d.rectangle([(tl + tr) // 2 - 1, tt, (tl + tr) // 2 + 1, tt + 4], fill=(170, 176, 182))
    l, _, r, _ = R(772, 793, 137, 176)                                 # placard du ballon d'eau chaude
    box3d([l, yb, r, yb + 30], 28, (240, 240, 236), (222, 222, 216), hi=(255, 255, 255))
    d.line([((l + r) // 2, yb + 4), ((l + r) // 2, yb + 30)], fill=WHITE_D)
    d.rectangle([(l + r) // 2 - 4, yb + 14, (l + r) // 2 - 3, yb + 19], fill=(130, 130, 128))
    d.rectangle([(l + r) // 2 + 3, yb + 14, (l + r) // 2 + 4, yb + 19], fill=(130, 130, 128))


add(R(772, 793, 101, 176)[3] + 30, sanitaires_sas)


# ---------------- sanitaires ----------------
WC_C, WC_F, WC_L, WC_D = (84, 86, 92), (64, 66, 72), (112, 114, 120), (34, 36, 40)    # céramique gris foncé


def toilet(cx, yb):
    """WC suspendu gris foncé (x1,5), réservoir adossé au mur du bas (yb = premier pixel du mur)."""
    cx, yb = round(cx), round(yb)
    bloque([cx - 13, yb - 32, cx + 13, yb - 1])
    shadow("ellipse", [cx - 11, yb - 30, cx + 16, yb + 1])
    d.rectangle([cx - 14, yb - 15, cx + 14, yb - 1], fill=WC_F, outline=WC_D)          # réservoir
    d.rectangle([cx - 14, yb - 22, cx + 14, yb - 14], fill=WC_C, outline=WC_D)         # dessus du réservoir
    d.line([(cx - 12, yb - 21), (cx + 12, yb - 21)], fill=WC_L)
    d.rectangle([cx - 3, yb - 19, cx + 3, yb - 17], fill=(170, 174, 180), outline=WC_D)  # bouton de chasse
    d.ellipse([cx - 12, yb - 46, cx + 12, yb - 16], fill=WC_C, outline=WC_D)           # cuvette
    d.ellipse([cx - 8, yb - 41, cx + 8, yb - 21], fill=(150, 170, 180), outline=WC_D)  # eau
    d.arc([cx - 11, yb - 45, cx + 11, yb - 17], 200, 290, fill=WC_L)                     # reflet


for yc in (118, 158):
    cx, cy = P(872, yc)
    cx, cy = round(cx), round(cy)
    while not C.mpx[cx, cy]:                   # descend jusqu'au mur du bas
        cy += 1
    add(cy, toilet, cx, cy)


def shower():
    """Douche à l'italienne : le receveur couvre toute la pièce (angle arrondi compris)."""
    l, t, r, b = R(835, 897, 184, 215)
    t = max(face_bottom(l + 1, t - 4), face_bottom(r - 1, t - 4))   # sous les faces des jambages
    sol = set()
    pile = [((l + r) // 2, (t + b) // 2)]
    while pile:                                # remplissage de la pièce, bordé par les murs et leurs faces
        x, y = pile.pop()
        if (x, y) in sol or not (l - 4 <= x <= r + 4 and t <= y <= b + 4) or C.mpx[x, y] or C.face[x][y]:
            continue
        sol.add((x, y))
        pile += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    for (x, y) in sol:
        bord = any((x + dx, y + dy) not in sol for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        c = (110, 120, 126) if bord else ((204, 218, 224) if (y - t) % 6 == 4 else (226, 236, 240))
        C.img.putpixel((x, y), c)
    xs = [x for x, _ in sol]
    ys = [y for _, y in sol]
    cx, cy = (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2 + 8
    d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(120, 130, 136))           # bonde


add(0, shower)


# ---------------- accueil ----------------
def accueil():
    oak3d(R(954, 1012, 114, 200))
    for (x0, x1, y0, y1, f, k) in [(927, 950, 150, 171, "+x", 7), (1015, 1037, 151, 172, "-x", 8)]:
        cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
        clutter(cx, cy, FACING[f], k, reach=38, chantier=False, tasse="tasse" if k == 7 else None)


def comptoir():
    l, t, r, b = oak3d(R(939, 1027, 200, 216), h=14)
    for i in range(3):
        d.rectangle([l + 4, t + 10 + i * 9, l + 12, t + 16 + i * 9],
                    fill=[(90, 140, 200), (230, 180, 60), (120, 180, 110)][i], outline=(60, 60, 60))
    d.ellipse([l + 3, b - 22, l + 15, b - 12], fill=(240, 240, 236), outline=(120, 120, 120))
    for (dx, dy, c) in [(7, -18, (220, 60, 60)), (10, -16, (60, 160, 220)), (6, -15, (240, 200, 40))]:
        d.point((l + dx, b + dy), fill=c)


cx, cy = P(938.5, 160.5)
add(cy + 12, office_chair, cx, cy, "down")
add(R(954, 1012, 114, 200)[3], accueil)
cx, cy = P(1026, 161.5)
add(cy + 12, office_chair, cx, cy, "up")
add(R(939, 1027, 200, 216)[3], comptoir)


# long meuble chêne clair le long de la façade (cases 18.10 à 22.10), collé au bureau d'accueil
def meuble_accueil():
    x0 = R(954, 1012, 114, 200)[2] + 1
    x1 = round(U(101)) - 1
    y0 = face_bottom(x1 - 4, round(V(899)))
    y1 = round(V(1068)) - 1
    l, t, r, b = oak3d([x0, y0, x1, y1], h=10)
    y = t + 6
    for c in [(180, 50, 46), (50, 90, 150), (50, 90, 150), (230, 180, 50), (60, 120, 70), (180, 50, 46)]:
        d.rectangle([l + 3, y, r - 3, y + 4], fill=c, outline=(40, 30, 30))     # classeurs
        d.line([(l + 6, y + 2), (l + 8, y + 2)], fill=(240, 240, 236))
        y += 5
    papers((l + r) // 2, t + 56, 14, 16)
    papers((l + r) // 2 + 1, t + 60, 14, 16)
    plant3d((l + r) // 2, t + 98, 8)
    d.rectangle([l + 5, t + 120, r - 5, t + 132], fill=(60, 50, 40), outline=(30, 24, 20))       # cadre photo
    d.rectangle([l + 7, t + 122, r - 7, t + 130], fill=(140, 190, 220))
    d.polygon([(l + 8, t + 130), (l + 12, t + 125), (r - 8, t + 130)], fill=(90, 150, 90))
    lamp((l + r) // 2 - 2, t + 170)
    papers((l + r) // 2, t + 205, 12, 14)
    mug((l + r) // 2, t + 232, MUGS[4])
    plan_roll((l + r) // 2, t + 256, horizontal=False)


add(round(V(1068)), meuble_accueil)

# ---------------- rangement : rayonnages + baie serveur ----------------
add(R(1071, 1178, 163, 182)[3], shelf3d, R(1071, 1178, 163, 182), 24, "y")
add(R(1071, 1138, 101, 120)[3], shelf3d, R(1071, 1138, 101, 120), 24, "y")


def baie_serveur():
    r = round(U(101)) - 1
    b = round(V(1178)) - 1
    l, t = r - 38, b - 62
    top = box3d([l, t, r, b], 30, (40, 42, 48), (24, 26, 30), outline=(8, 8, 10), hi=(70, 72, 80))
    tl, tt, tr, tb = top
    for yy in range(tt + 4, tb - 2, 4):                             # grilles d'aération du dessus
        d.line([(tl + 4, yy), (tr - 4, yy)], fill=(56, 58, 66))
    for k, yy in enumerate(range(b - 28, b - 2, 5)):                # serveurs (face avant)
        d.rectangle([l + 3, yy, r - 3, yy + 3], fill=(54, 56, 64), outline=(14, 14, 16))
        d.point((l + 6, yy + 1), fill=(90, 230, 110))
        d.point((l + 9, yy + 1), fill=(240, 180, 60) if k % 2 else (90, 230, 110))
        d.line([(l + 14, yy + 1), (r - 6, yy + 1)], fill=(84, 86, 96))


add(round(V(1178)), baie_serveur)


# ---------------- salle de réunion : 4 chaises ----------------
def reunion_table():
    cx, cy = P(1131, 246)
    table_round(cx, cy, 52)
    cy -= 8
    for (dx, dy) in [(-26, -14), (20, 18)]:
        d.rectangle([cx + dx - 9, cy + dy - 4, cx + dx + 9, cy + dy + 6], fill=(180, 184, 190), outline=(70, 72, 78))
        d.rectangle([cx + dx - 9, cy + dy - 12, cx + dx + 9, cy + dy - 4], fill=(40, 44, 56), outline=(20, 20, 24))
        d.line([(cx + dx - 7, cy + dy - 10), (cx + dx + 3, cy + dy - 10)], fill=(90, 130, 170))
    d.rectangle([cx - 3, cy - 10, cx + 3, cy + 2], fill=(170, 210, 236), outline=(70, 100, 130))
    for (dx, dy) in [(-34, 8), (34, -6), (6, -36), (-8, 36)]:
        d.rectangle([cx + dx - 2, cy + dy - 4, cx + dx + 2, cy + dy + 1], fill=(214, 236, 246), outline=(110, 140, 160))
    papers(cx + 28, cy - 28, 10, 12)


cx, cy = P(1131, 246)
for (dx, dy, f) in [(0, -70, "down"), (-70, 0, "right"), (70, 0, "left"), (0, 70, "up")]:
    add(cy + dy + 12, office_chair, cx + dx, cy + dy, f)
add(cy + 52, reunion_table)


def tv():
    cx, cy = P(1131, 246)
    x = round(U(186)) - 8
    d.rectangle([x, cy - 44, x + 5, cy + 24], fill=(26, 28, 34), outline=(10, 10, 12))
    d.line([(x + 1, cy - 40), (x + 1, cy)], fill=(70, 80, 100))


add(0, tv)


# ---------------- bureau du dirigeant ----------------
def bd_desk():
    oak3d(R(789, 865, 332, 360))
    cx, cy = P(829, 372.5)
    clutter(cx, cy, "right", 1, chantier=False)
    lamp(cx + 34, cy + 30 - 8)
    papers(cx + 36, cy - 38, 12, 15)


def credence():
    l, t, r, b = oak3d(R(789, 897, 401, 418), h=10)
    y = t + 30
    while y < t + 95:
        hh = random.randint(3, 5)
        d.rectangle([l + 4, y, r - 4, y + hh], fill=random.choice([(150, 50, 40), (50, 80, 130), (200, 180, 120), (60, 110, 70)]),
                    outline=(50, 40, 30))
        y += hh + 1
    d.ellipse([l + 6, b - 30, r - 6, b - 16], fill=(210, 170, 60), outline=(120, 90, 30))


add(R(789, 897, 401, 418)[3], credence)
cx, cy = P(829, 372.5)
add(cy + 12, office_chair, cx, cy, "right", seat=(74, 52, 40), back=(52, 34, 24))
add(R(789, 865, 332, 360)[3], bd_desk)
for (x0, x1, y0, y1) in [(804, 824, 311, 331), (836, 856, 310, 330)]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    add(cy + 12, office_chair, cx, cy, "left")
x, y = P(890, 285)
add(y + 4, plant3d, x, y)

# ---------------- entrée / attente ----------------
DX = -64                                                    # fauteuils en 20.2 et 21.2, table à côté
for (x0, x1, y0, y1) in [(980, 1010, 350, 382), (1020, 1052, 342, 375)]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    add(cy + 14, club_armchair, cx + DX, cy)
cx, cy = P(1007, 331)
add(cy + 26, table_round, cx + DX, cy, 26, 6)


def console():
    l, t, r, b = oak3d(R(1092, 1184, 405, 418), h=10)
    plant3d((l + r) // 2, t + 30, 7)
    papers((l + r) // 2, t + 70, 12, 14)
    d.rectangle([l + 4, t + 100, r - 4, t + 118], fill=(90, 120, 170), outline=(40, 50, 70))   # brochures
    d.rectangle([l + 6, t + 104, r - 6, t + 108], fill=(240, 240, 236))


add(R(1092, 1184, 405, 418)[3], console)


def copieur():
    """Copieur multifonction (case 26.2), contre la cloison du sas."""
    yb = round(V(1213)) - 1
    l, r, t = 74, 118, yb - 34
    top = box3d([l, t, r, yb], 20, (236, 236, 232), (204, 206, 204), hi=(250, 250, 248))
    tl, tt, tr, tb = top
    d.rectangle([tl + 3, tt + 3, tr - 14, tb - 3], fill=(214, 216, 214), outline=(140, 140, 140))   # capot
    d.rectangle([tr - 12, tt + 4, tr - 3, tt + 12], fill=(60, 64, 72), outline=(30, 30, 34))     # écran tactile
    d.rectangle([tr - 10, tt + 6, tr - 5, tt + 9], fill=(110, 190, 230))
    for yy in (yb - 16, yb - 9):                                                                    # bacs à papier
        d.rectangle([l + 4, yy, r - 4, yy + 5], fill=(214, 216, 214), outline=(140, 140, 140))
        d.line([(l + 18, yy + 2), (r - 18, yy + 2)], fill=(100, 100, 100))
    d.rectangle([l - 6, tt + 10, l, tt + 22], fill=(250, 250, 248), outline=(150, 150, 150))   # bac de sortie


add(round(V(1213)), copieur)


add(0, helicoidal, *P(936, 381), 36 * CM_PX * .64)


# ---------------- sas : escalier droit, placards, porte d'entrée ----------------
def sas():
    l, t, r, b = R(1217, 1372, 380, 418)
    bloque([l, t, r, b])                                   # escalier droit : hors carte
    d.rectangle([l, t, r, b], fill=(160, 156, 150), outline=(60, 58, 56))
    for k, y in enumerate(range(t + 2, b, 9)):
        v = 196 - k * 4
        d.rectangle([l + 1, y, r - 1, y + 8], fill=(v, v - 4, v - 10), outline=(110, 104, 96))
    d.line([(r - 1, t), (r - 1, b)], fill=(90, 70, 50), width=3)
    for box in [(1302, 1332, 302, 316), (1334, 1352, 302, 316), (1354, 1372, 302, 316)]:
        l2, t2, r2, b2 = R(*box)
        box3d([l2, t2, r2, b2], 12, WHITE, WHITE_F, hi=(255, 255, 255))
        d.line([(l2 + 2, b2 - 6), (l2 + 4, b2 - 6)], fill=(130, 130, 128))
    hx, hy = P(1374, 344)                                  # vantail de la porte d'entrée, ouvert
    hx, hy = round(hx), round(hy)
    d.rectangle([hx - 2, hy - 45, hx + 1, hy], fill=(170, 214, 232), outline=(96, 90, 82))


add(0, sas)

# ---------------- garage ----------------
for box in [(1192, 1207, 101, 147), (1234, 1265, 101, 147), (1294, 1322, 101, 147),
            (1350, 1365, 101, 147), (1192, 1207, 250, 299), (1234, 1250, 250, 299)]:
    add(R(*box)[3], shelf3d, R(*box), 24, "x")
# niveau 10 : rayonnages d'archives que le jeu vide peu à peu ([l, t, r, b, hauteur] en px de carte)
C.points["rayonnages"] = [R(*box) + [24] for box in [(1192, 1207, 101, 147), (1234, 1265, 101, 147),
                          (1294, 1322, 101, 147), (1350, 1365, 101, 147), (1192, 1207, 250, 299), (1234, 1250, 250, 299)]]


def cartons():
    l, t, r, b = R(1300, 1340, 262, 292)
    for (dx, dy) in [(0, 0), (22, 0), (0, 22), (24, 26), (10, 50)]:
        box3d([l + dx, t + dy, l + dx + 20, t + dy + 18], 8, (196, 160, 110), (164, 128, 84), hi=(214, 184, 136))
        d.line([(l + dx + 4, t + dy + 1), (l + dx + 16, t + dy + 1)], fill=(120, 90, 60))


add(R(1300, 1340, 262, 292)[3] + 30, cartons)


def extincteur(x, y):
    x, y = round(x), round(y)
    shadow("ellipse", [x - 3, y, x + 6, y + 4])
    d.rectangle([x - 3, y - 12, x + 3, y + 1], fill=(210, 40, 36), outline=(110, 10, 10))
    d.rectangle([x - 2, y - 15, x + 2, y - 12], fill=(30, 30, 30))
    d.line([(x - 1, y - 10), (x - 1, y - 3)], fill=(250, 140, 130))


for (ox, oy) in [(1206, 318)]:
    x, y = P(ox, oy)
    add(y, extincteur, x, y)
add(1630, extincteur, 368, 1628)


# ---------------- décor sur les faces de murs ----------------


on_face(52, 108, round(V(520)), "gantt")
on_face(262, 292, round(V(520)), "plan")
on_face(560, 572, round(V(520)), "clock")
on_face(552, 580, round(V(772)), "mirror")
on_face(455, 518, round(V(898.5)), "board")
on_face(200, 250, round(V(898.5)), "frame")
on_face(60, 84, round(V(785.5)), "frame")
on_face(350, 470, round(V(1186)), "pegboard")
yr = face_bottom(80, round(V(520))) + 1                           # radiateur façade pôle chantier
d.rectangle([52, yr, 108, yr + 5], fill=(240, 240, 236), outline=(140, 140, 140))
for xx in range(55, 108, 4):
    d.line([(xx, yr + 1), (xx, yr + 4)], fill=(200, 200, 196))

# ---------------- dessin dans l'ordre de profondeur ----------------
C.capture = True          # chaque objet devient aussi un calque de profondeur pour le jeu
draw_queue()

# ======================= 2CV CHARLESTON =======================
RED, RED_L, RED_D = (150, 28, 38), (190, 52, 60), (104, 16, 24)
BLK, BLK_L = (30, 30, 34), (64, 64, 72)
CHROME, CHROME_D = (214, 218, 222), (140, 146, 152)


def deux_cv(x0, y0):
    car = Image.new("RGBA", (95, 245), (0, 0, 0, 0))
    c = ImageDraw.Draw(car)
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
    c.rectangle([6, 230, 14, 236], fill=(230, 60, 50), outline=(120, 20, 20))
    c.rectangle([80, 230, 88, 236], fill=(230, 60, 50), outline=(120, 20, 20))
    sh = Image.new("RGBA", car.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 80), (0, 0), car)
    base = img.convert("RGBA")
    base.alpha_composite(sh, (x0 + 4, y0 + 5))
    base.alpha_composite(car, (x0, y0))
    return base.convert("RGB")


bloque([389, 1666, 479, 1888])
GARAGE_VIDE = (384, 1648, 490, 1906)       # niveau 7 : la 2CV part, le jeu recouvre la carte du sol nu
sol_sous_2cv = C.img.crop(GARAGE_VIDE)
capture(1652 + 240, lambda: set_img(deux_cv(387, 1652)))
calque_2cv = C.sprites[-1]
img = C.img
d = C.d

# ======================= TERRASSE / RUE =======================
tx0, ty0 = 326 - 112, 288 - 29
for k in range(4):
    capture(ty0 - 2, partial(dining_chair, tx0 + 28 + k * 56, ty0 - 12, "down"))
capture(ty0 + 41, partial(dining_chair, tx0 - 14, ty0 + 31, "right"))
capture(ty0 + 41, partial(dining_chair, tx0 + 224 + 14, ty0 + 31, "left"))


def table_terrasse():
    l, t, r, b = box3d([tx0, ty0, tx0 + 223, ty0 + 57], 8, GREEN, darker(GREEN, .8), hi=GREEN_L)
    for x in range(l + 6, r - 1, 8):
        d.line([(x, t + 3), (x, b - 2)], fill=(34, 82, 52))


capture(ty0 + 57, table_terrasse)
for k in range(4):
    capture(ty0 + 85, partial(dining_chair, tx0 + 28 + k * 56, ty0 + 57 + 18, "up"))


def jardiniere(x, y):
    box3d([x, y, x + 40, y + 16], 6, (150, 104, 66), (120, 82, 50), hi=(178, 130, 88))
    for i in range(5):
        d.ellipse([x + 3 + i * 7, y - 10, x + 12 + i * 7, y - 1], fill=(70, 140, 72), outline=(36, 84, 40))


for (x, y) in [(T[0] + 6, T[1] + 10), (T[2] - 46, T[1] + 10)]:
    capture(y + 16, partial(jardiniere, x, y))
for (x, y) in [(110, 404), (272, 404)]:
    capture(y + 4, partial(plant3d, x, y, 11))
for x in (150, 236):                                    # potelets
    bloque([x - 3, 2032, x + 3, 2038])
    shadow("ellipse", [x - 3, 2036, x + 7, 2042])
    d.rectangle([x - 3, 2024, x + 3, 2038], fill=(60, 64, 70), outline=(30, 30, 34))
    d.ellipse([x - 3, 2021, x + 3, 2027], fill=(90, 94, 100), outline=(30, 30, 34))
bloque([87, 2016, 93, 2022])
shadow("ellipse", [86, 2016, 104, 2024])                # candélabre
d.line([(90, 2020), (90, 1984)], fill=(60, 64, 70), width=3)
d.ellipse([80, 1976, 100, 1988], fill=(250, 240, 190), outline=(90, 90, 70))
bloque([548, 1968, 584, 2004])
d.rectangle([548, 1968, 584, 2004], fill=(90, 86, 80), outline=(50, 48, 44))   # arbre d'alignement
for i in range(5):
    d.line([(550 + i * 8, 1970), (550 + i * 8, 2002)], fill=(70, 66, 60))
bush(566, 1966, 26, (64, 128, 68))

img.save(OUT / "rdc_map.png")
# sol du garage sans la 2CV : pixels de la carte finale, sauf ceux de la voiture (calque capturé),
# repris d'avant son dessin -> ../jeu/donnees/rdc_garage_vide.png (posé en GARAGE_VIDE[:2])
vide = img.crop(GARAGE_VIDE).convert("RGBA")
_, cl, ct, calque, _ = calque_2cv
masque = Image.new("L", vide.size, 0)
masque.paste(calque.getchannel("A"), (cl - GARAGE_VIDE[0], ct - GARAGE_VIDE[1]))
vide.paste(sol_sous_2cv.convert("RGBA"), (0, 0), masque)
vide.save(Path(__file__).parent.parent / "jeu" / "donnees" / "rdc_garage_vide.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "rdc_map_x2.png")

# ======================= IMAGE QUADRILLÉE =======================
ROOMS = [("JARDIN", (320, 100)), ("POTAGER", (326, 12)), ("TERRASSE", (326, 190)),
         ("PÔLE CHANTIER", P(655, 316)), ("SALLE DE PAUSE", P(640, 120)),
         ("CUISINE", P(735, 140)), ("WC", P(866, 118)), ("WC", P(866, 158)),
         ("DOUCHE", P(866, 200)), ("DGT", P(814, 197)), ("ACCUEIL", P(990, 232)),
         ("RANGT", P(1124, 142)), ("RÉUNION", P(1131, 295)),
         ("DIRIGEANT", P(842, 300)), ("ATTENTE", P(1035, 280)), ("ENTRÉE", P(1110, 392)),
         ("GARAGE", P(1330, 215)), ("SAS", P(1295, 345)), ("BOULEVARD", (320, 1990))]
grid = grille(img, ROOMS, OUT / "rdc_grille.png")

# ======================= DONNÉES DU JEU =======================
import numpy as np                                                       # noqa: E402
interdit = np.zeros((H, W), bool)
interdit[:1920, :29] = interdit[:1920, 611:] = True                      # clôtures, zones hors jeu
interdit[:16, :] = True                                                  # haie du fond du jardin
interdit[2040:, :] = True                                                # bordure et chaussée
l, t, r, b = R(1375, 1382, 140, 244)                                     # porte de garage fermée
interdit[t - 6:b + 7, l:r + 1] = True
export_jeu("rdc", interdit, (*P(936, 381), 36 * CM_PX * .64), depart=(180, 1330))
print("OK", img.size, grid.size)

"""Carte prototype du RDC, générée à partir du plan (tourné de 90° horaire).

Échelle : 64 px/m  (1 tuile 16 px = 25 cm).
Coordonnées sources : pixels du plan d'origine (image 1452x528, ~2,707 cm/px),
converties par U() / V() vers la carte.
Sorties : rdc_map.png (1x), rdc_map_x2.png, rdc_grille.png (quadrillage 1 m numéroté).
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).parent
PX_M = 64
CM_PX = 2.707            # cm par pixel du plan d'origine
W, H = 640, 2080         # 10 m x 32,5 m
random.seed(3)


# ---------- conversion plan -> carte ----------
def U(y):  # ordonnée plan -> abscisse carte
    return (45 + 910 - (y - 90) * CM_PX) * PX_M / 100


def V(x):  # abscisse plan -> ordonnée carte
    return (650 + (x - 514) * CM_PX) * PX_M / 100


def R(x0, x1, y0, y1):
    """Rectangle du plan -> boîte carte [l, t, r, b] (entiers)."""
    return [round(U(y1)), round(V(x0)), round(U(y0)) - 1, round(V(x1)) - 1]


def P(x, y):
    return U(y), V(x)


FACING = {"+x": "down", "-x": "up", "+y": "left", "-y": "right"}

img = Image.new("RGB", (W, H), (58, 58, 64))
d = ImageDraw.Draw(img)

# ======================= EXTÉRIEUR =======================
# voisins (hors jeu) le long des murs mitoyens
for x in range(0, W):
    for y in range(416, H):
        if (x < 29 or x >= 611) and (x // 8 + y // 8) % 2 == 0:
            img.putpixel((x, y), (64, 64, 71))

# jardin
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
# brins d'herbe
for _ in range(900):
    x, y = random.randrange(W), random.randrange(2, 414)
    d.line([(x, y), (x, y - 2)], fill=(74, 126, 56))
# haie en fond de jardin
for x in range(0, W, 12):
    r = random.randint(9, 13)
    d.ellipse([x - 4, -8, x + 18, 14 + r // 2], fill=(46, 96, 52), outline=(30, 64, 36))
for _ in range(120):
    x, y = random.randrange(W), random.randrange(0, 16)
    img.putpixel((x, y), (66, 122, 70))
# murets de limite de propriété
d.rectangle([22, 12, 28, 415], fill=(170, 160, 146), outline=(110, 100, 90))
d.rectangle([611, 12, 617, 415], fill=(170, 160, 146), outline=(110, 100, 90))


def bush(cx, cy, r, col=(52, 112, 58)):
    d.ellipse([cx - r + 2, cy - r + 4, cx + r + 2, cy + r + 4], fill=(60, 100, 50))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(28, 66, 34))
    for _ in range(r * 2):
        a, rr = random.random() * 6.28, random.random() * r * 0.8
        img.putpixel((int(cx + rr * math.cos(a)), int(cy + rr * math.sin(a))), (84, 150, 80))


def palm(cx, cy, r):
    d.ellipse([cx - r // 2 + 6, cy - r // 3 + 10, cx + r // 2 + 6, cy + r // 3 + 10], fill=(70, 120, 56))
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
# massif de fleurs
for _ in range(40):
    x, y = random.randint(40, 130), random.randint(170, 330)
    if not (90 <= x):
        d.rectangle([x, y, x + 1, y + 1], fill=random.choice([(230, 90, 90), (240, 210, 90), (240, 240, 240)]))

# terrasse béton
T = [round(U(391)), round(V(366)), round(U(118)), round(V(514))]
d.rectangle(T, fill=(150, 150, 146), outline=(104, 104, 100))
for x in range(T[0], T[2], 64):
    d.line([(x, T[1]), (x, T[3])], fill=(136, 136, 132))
for y in range(T[1], T[3], 64):
    d.line([(T[0], y), (T[2], y)], fill=(136, 136, 132))
for _ in range(500):
    x, y = random.randint(T[0] + 1, T[2] - 1), random.randint(T[1] + 1, T[3] - 1)
    img.putpixel((x, y), random.choice([(160, 160, 156), (140, 140, 136)]))
d.line([(T[0], T[1] + 1), (T[2], T[1] + 1)], fill=(170, 170, 166))

# trottoir + chaussée (boulevard)
d.rectangle([0, 1920, W, 2047], fill=(176, 172, 164))
for x in range(0, W, 32):
    d.line([(x, 1920), (x, 2047)], fill=(160, 156, 148))
for y in range(1920, 2047, 32):
    d.line([(0, y), (W, y)], fill=(160, 156, 148))
d.rectangle([0, 2044, W, 2049], fill=(200, 198, 192), outline=(120, 118, 112))
d.rectangle([0, 2050, W, H], fill=(70, 72, 76))
for _ in range(400):
    img.putpixel((random.randrange(W), random.randint(2051, H - 1)), (82, 84, 88))

# ======================= SOLS INTÉRIEURS =======================
FLOOR, JOINT = (206, 206, 202), (194, 194, 190)
inner = R(514, 1382, 90, 426)
for tx in range(inner[0], inner[2] + 1, 32):
    for ty in range(inner[1], inner[3] + 1, 32):
        dv = random.choice([0, 0, 0, 0, 0, -3, 3, -5, 2])
        d.rectangle([tx, ty, min(tx + 31, inner[2]), min(ty + 31, inner[3])],
                    fill=tuple(v + dv for v in FLOOR))
        sx, sy = tx + random.randint(3, 28), ty + random.randint(3, 28)
        if random.random() < .5 and sx < inner[2] and sy < inner[3]:
            img.putpixel((sx, sy), (214, 214, 210))
for x in range(inner[0], inner[2], 32):
    d.line([(x, inner[1]), (x, inner[3])], fill=JOINT)
for y in range(inner[1], inner[3], 32):
    d.line([(inner[0], y), (inner[2], y)], fill=JOINT)
# sanitaires : petits carreaux
for box in [(797, 832, 101, 176), (835, 897, 101, 217)]:
    l, t, r, b = R(*box)
    d.rectangle([l, t, r, b], fill=(224, 228, 228))
    for x in range(l, r, 8):
        d.line([(x, t), (x, b)], fill=(204, 210, 210))
    for y in range(t, b, 8):
        d.line([(l, y), (r, y)], fill=(204, 210, 210))
# garage : béton
g = R(1192, 1377, 101, 300)
d.rectangle(g, fill=(176, 174, 168))
for _ in range(700):
    img.putpixel((random.randint(g[0], g[2]), random.randint(g[1], g[3])),
                 random.choice([(186, 184, 178), (166, 164, 158)]))
d.ellipse([410, 1760, 450, 1782], fill=(150, 148, 144))   # tache d'huile

# lumière entrant par les vitrages
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
for box, sens in [((514, 527, 131, 206), 1), ((514, 527, 296, 371), 1),
                  ((1375, 1382, 281, 317), -1), ((1375, 1382, 318, 344), -1),
                  ((1375, 1382, 345, 418), -1)]:
    l, t, r, b = R(*box)
    y0 = b if sens > 0 else t
    ld.polygon([(l, y0), (r, y0), (r + 22, y0 + sens * 120), (l + 22, y0 + sens * 120)],
               fill=(255, 250, 225, 34))
    ld.polygon([(l + 6, y0), (r - 6, y0), (r + 10, y0 + sens * 60), (l + 18, y0 + sens * 60)],
               fill=(255, 250, 225, 22))
img = Image.alpha_composite(img.convert("RGBA"), light).convert("RGB")
d = ImageDraw.Draw(img)


def rug(box, base, border, pattern=None, round_=False):
    l, t, r, b = [round(v) for v in box]
    if round_:
        d.ellipse([l, t, r, b], fill=border)
        d.ellipse([l + 4, t + 4, r - 4, b - 4], fill=base)
        d.ellipse([l + 9, t + 9, r - 9, b - 9], outline=border)
    else:
        d.rectangle([l, t, r, b], fill=border)
        d.rectangle([l + 4, t + 4, r - 4, b - 4], fill=base)
        d.rectangle([l + 8, t + 8, r - 8, b - 8], outline=pattern or border)
    for _ in range((r - l) * (b - t) // 40):
        x, y = random.randint(l + 5, r - 5), random.randint(t + 5, b - 5)
        if img.getpixel((x, y)) == base:
            img.putpixel((x, y), tuple(max(0, c - 8) for c in base))


cx, cy = P(1131, 246)
rug([cx - 84, cy - 84, cx + 84, cy + 84], (108, 124, 150), (78, 92, 118), (140, 154, 178))
cx, cy = P(1012, 345)
rug([cx - 62, cy - 58, cx + 62, cy + 58], (176, 112, 84), (132, 78, 56), round_=True)
l, t, r, b = R(795, 872, 300, 395)
rug([l, t, r, b], (96, 112, 98), (68, 82, 70), (126, 140, 126))
l, t, r, b = R(1352, 1373, 318, 345)
rug([l, t, r, b], (96, 96, 100), (70, 70, 74))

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
    """ouverture dans un mur 'vertical du plan' (x constant) entre y0 et y1"""
    l, t, r, b = R(xa, xb, y0, y1)
    md.rectangle([l, t - 6, r, b + 6], fill=0)


def hole_h(x0, x1, ya, yb):
    l, t, r, b = R(x0, x1, ya, yb)
    md.rectangle([l - 6, t, r + 6, b], fill=0)


# extérieurs
wall(514, 1382, 90, 101)          # façade nord-ouest -> droite
wall(514, 717, 412, 426)          # mitoyen -> gauche
wall(717, 1382, 419, 426)
wall(514, 527, 90, 426)           # façade jardin -> haut
wall(1375, 1382, 90, 426, 12)     # façade boulevard -> bas
# cloisons
wall(527, 773, 215, 218)          # salle de pause / pôle chantier
wall(771, 774, 212, 218)
wall(745, 797, 176, 179)          # sous la kitchenette
wall(794, 797, 101, 179)
wall(832, 835, 101, 218)          # bloc sanitaires
wall(835, 900, 136, 139)
wall(835, 900, 181, 184)
wall(897, 900, 101, 200)          # (angle arrondi en bas, voir plus loin)
wall(835, 881, 215, 218)
wall(1068, 1071, 101, 270)        # rangement / réunion
wall(1068, 1181, 183, 186)
wall(1100, 1181, 309, 312)
wall(1178, 1192, 101, 314)        # réunion / garage
wall(1178, 1256, 300, 314)
wall(1290, 1377, 298, 302)
wall(1213, 1217, 314, 419)        # sas
wall(1217, 1335, 376, 379)        # garde-corps escalier droit
wall(802, 880, 273, 276)          # bureau dirigeant (angles arrondis plus loin)
wall(784, 787, 291, 419)
wall(897, 900, 292, 419)
wall(527, 539, 234, 271)          # gaine / pilier
# angle arrondi de la salle de réunion
cx, cy = P(1100, 270)
rx, ry = 41 * CM_PX * .64, 31 * CM_PX * .64
md.arc([cx - rx, cy - ry, cx + rx, cy + ry], 180, 270, fill=255, width=6)
# angles arrondis du bureau du dirigeant et de la douche (relevés sur le plan)
for (ox, oy, rad, a0, a1) in [(802, 291, 16.5, 270, 360), (880, 292, 18, 0, 90),
                              (881, 200, 17, 90, 180)]:
    cx, cy = P(ox, oy)
    rr = rad * CM_PX * PX_M / 100 + 3
    md.arc([cx - rr, cy - rr, cx + rr, cy + rr], a0, a1, fill=255, width=6)

# ouvertures (portes)
hole_v(514, 527, 296, 371)        # porte-fenêtre pôle chantier -> terrasse
hole_v(771, 774, 180, 211)        # salle de pause
hole_h(797, 831, 176, 179)        # dégagement -> sas WC
hole_v(832, 835, 104, 132)        # WC1
hole_v(832, 835, 142, 175)        # WC2
hole_v(832, 835, 187, 212)        # douche
hole_v(1068, 1071, 123, 156)      # rangement
hole_h(1123, 1151, 309, 312)      # réunion
hole_h(1257, 1289, 300, 314)      # garage
hole_v(1213, 1217, 322, 371)      # sas -> entrée (double porte)
hole_h(1336, 1370, 376, 379)      # escalier droit
hole_h(848, 878, 273, 276)        # bureau dirigeant
hole_v(1375, 1382, 318, 344)      # entrée principale (boulevard)
hole_v(1375, 1382, 140, 244)      # porte de garage
# vitrages (dans le masque : ce ne sont pas des murs pleins)
GLASS = []
for box, axis in [((514, 527, 131, 206), "h"),      # fenêtre salle de pause
                  ((1375, 1382, 281, 317), "h"),    # vitrine sas
                  ((1375, 1382, 345, 418), "h"),
                  ((784, 787, 292, 354), "h"),      # bureau dirigeant
                  ((1068, 1071, 203, 270), "h")]:   # salle de réunion
    l, t, r, b = R(*box)
    if r - l < 5:
        c = (l + r) // 2
        l, r = c - 2, c + 3
    md.rectangle([l, t, r, b], fill=0)
    GLASS.append((l, t, r, b))

# rendu des murs : dessus sombre + face visible (vue 3/4) sous chaque mur
WALL_TOP, WALL_EDGE = (69, 64, 59), (98, 92, 84)
FACE, FACE_DARK, FACE_EXT = (216, 210, 198), (163, 154, 140), (228, 220, 204)
mpx = mask.load()
ipx = img.load()
FACE_H = 10
for x in range(W):
    for y in range(H):
        if mpx[x, y]:
            ipx[x, y] = WALL_TOP
            if y > 0 and not mpx[x, y - 1]:
                ipx[x, y] = WALL_EDGE
for x in range(W):
    y = 0
    while y < H - 1:
        if mpx[x, y] and not mpx[x, y + 1]:
            outside = y + 1 >= 1920
            for k in range(1, FACE_H + (6 if outside else 0) + 1):
                yy = y + k
                if yy >= H or mpx[x, yy]:
                    break
                last = k == FACE_H + (6 if outside else 0)
                ipx[x, yy] = FACE_DARK if last or k == FACE_H + (5 if outside else -1) else (
                    FACE_EXT if outside else FACE)
        y += 1

# vitrages
for l, t, r, b in GLASS:
    d.rectangle([l, t, r, b], fill=(160, 208, 226), outline=(96, 116, 124))
    for yy in range(t + 3, b - 2, 9):
        d.line([(l + 1, yy), (r - 1, yy + 2)], fill=(226, 244, 250))

# porte de garage sectionnelle (fermée)
l, t, r, b = R(1375, 1382, 140, 244)
d.rectangle([l, t - 2, r, b + 4], fill=(150, 156, 162), outline=(80, 86, 92))
for x in range(l + 4, r, 8):
    d.line([(x, t), (x, b + 3)], fill=(126, 132, 138))
# seuils
for box in [(514, 527, 296, 371), (1375, 1382, 318, 344)]:
    l, t, r, b = R(*box)
    d.rectangle([l, t, r, b], fill=(150, 146, 138))
# paillasson entrée
l, t, r, b = R(1385, 1405, 316, 346)
d.rectangle([l, t, r, b], fill=(120, 84, 56), outline=(80, 54, 34))

# ======================= MOBILIER =======================
OUTL = (60, 56, 54)
OAK, OAK_L, OAK_D = (214, 178, 122), (232, 204, 154), (178, 140, 88)
WHITE, WHITE_D = (244, 244, 240), (206, 206, 200)


def furn(box, top, light, dark, edge=3, grain=False):
    l, t, r, b = box
    d.rectangle([l + 2, t + 3, r + 2, b + 3], fill=(150, 150, 146))   # ombre portée
    d.rectangle([l, t, r, b], fill=dark, outline=OUTL)
    d.rectangle([l + 1, t + 1, r - 1, b - edge], fill=top)
    d.line([(l + 1, t + 1), (r - 1, t + 1)], fill=light)
    if grain:
        for yy in range(t + 4, b - edge, 5):
            x0 = random.randint(l + 2, max(l + 3, r - 12))
            d.line([(x0, yy), (min(r - 2, x0 + random.randint(6, 18)), yy)], fill=dark)


def oak(box, **k):
    furn(box, OAK, OAK_L, OAK_D, grain=True, **k)


def white(box, **k):
    furn(box, WHITE, (255, 255, 255), WHITE_D, **k)


def chair(cx, cy, facing, seat=(70, 74, 84), back=(44, 46, 54), s=13):
    cx, cy = round(cx), round(cy)
    d.ellipse([cx - s + 2, cy - s + 3, cx + s + 2, cy + s + 3], fill=(160, 160, 156))
    d.rounded_rectangle([cx - s, cy - s, cx + s, cy + s], 5, fill=seat, outline=(30, 30, 36))
    d.line([(cx - s + 3, cy - s + 2), (cx + s - 3, cy - s + 2)], fill=tuple(min(255, c + 30) for c in seat))
    bw = 6
    if facing == "down":
        box = [cx - s, cy - s - 3, cx + s, cy - s + bw]
    elif facing == "up":
        box = [cx - s, cy + s - bw, cx + s, cy + s + 3]
    elif facing == "right":
        box = [cx - s - 3, cy - s, cx - s + bw, cy + s]
    else:
        box = [cx + s - bw, cy - s, cx + s + 3, cy + s]
    d.rounded_rectangle(box, 3, fill=back, outline=(20, 20, 26))


def chair_plan(x0, x1, y0, y1, face, **k):
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    chair(cx, cy, FACING[face], **k)


def monitor(cx, cy, facing):
    """écran + clavier, l'écran est côté opposé à 'facing' (vers qui regarde l'utilisateur)."""
    cx, cy = round(cx), round(cy)
    if facing in ("down", "up"):
        sy = 1 if facing == "down" else -1
        d.rectangle([cx - 12, cy + sy * 8 - 2, cx + 12, cy + sy * 8 + 2], fill=(34, 36, 44), outline=(20, 20, 24))
        d.rectangle([cx - 8, cy - sy * 4 - 2, cx + 8, cy - sy * 4 + 2], fill=(190, 192, 196), outline=(120, 120, 126))
    else:
        sx = 1 if facing == "right" else -1
        d.rectangle([cx + sx * 8 - 2, cy - 12, cx + sx * 8 + 2, cy + 12], fill=(34, 36, 44), outline=(20, 20, 24))
        d.rectangle([cx - sx * 4 - 2, cy - 8, cx - sx * 4 + 2, cy + 8], fill=(190, 192, 196), outline=(120, 120, 126))


def plant(cx, cy, r=9):
    cx, cy = round(cx), round(cy)
    d.ellipse([cx - r + 2, cy - r + 3, cx + r + 2, cy + r + 3], fill=(150, 150, 146))
    d.ellipse([cx - r + 3, cy - r + 3, cx + r - 3, cy + r - 3], fill=(150, 96, 60), outline=(90, 56, 34))
    for k in range(9):
        a = k * 2 * math.pi / 9
        d.ellipse([cx + r * .6 * math.cos(a) - 4, cy + r * .6 * math.sin(a) - 4,
                   cx + r * .6 * math.cos(a) + 4, cy + r * .6 * math.sin(a) + 4],
                  fill=(64, 138, 70), outline=(34, 84, 42))
    d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(92, 168, 90))


def shelves(box, horizontal=True):
    l, t, r, b = box
    d.rectangle([l, t, r, b], fill=(120, 124, 130), outline=(60, 62, 68))
    cols = [(196, 170, 120), (180, 150, 104), (90, 120, 170), (210, 200, 180), (160, 70, 60)]
    if horizontal:
        x = l + 2
        while x < r - 3:
            w = random.randint(4, 7)
            d.rectangle([x, t + 2, min(x + w, r - 2), b - 2], fill=random.choice(cols), outline=(70, 60, 50))
            x += w + 1
    else:
        y = t + 2
        while y < b - 3:
            h = random.randint(4, 7)
            d.rectangle([l + 2, y, r - 2, min(y + h, b - 2)], fill=random.choice(cols), outline=(70, 60, 50))
            y += h + 1


# --- pôle chantier (bureaux blancs) ---
for box in [(578, 633, 221, 295), (684, 711, 221, 295),
            (578, 633, 335, 410), (684, 739, 335, 410)]:
    l, t, r, b = R(*box)
    white([l, t, r, b])
    if box[1] - box[0] > 40:                       # double bureau : séparation
        mid = (t + b) // 2
        d.line([(l + 1, mid), (r - 1, mid)], fill=WHITE_D)
for (x0, x1, y0, y1, f) in [(556, 579, 247, 270, "+x"), (634, 655, 247, 270, "-x"),
                            (661, 684, 247, 270, "+x"),
                            (556, 579, 362, 385, "+x"), (634, 655, 362, 385, "-x"),
                            (661, 684, 362, 385, "+x"), (740, 761, 360, 382, "-x")]:
    chair_plan(x0, x1, y0, y1, f)
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    off = 30 if FACING[f] == "down" else -30
    monitor(cx, cy + off, FACING[f])
# --- salle de pause : grande table chêne clair + 12 chaises ---
oak(R(576, 686, 144, 175))
for xc in (587.5, 609, 631, 652.5, 675):
    chair(*P(xc, 136), FACING["+y"], seat=(86, 140, 150), back=(56, 104, 114), s=11)
    chair(*P(xc, 183), FACING["-y"], seat=(86, 140, 150), back=(56, 104, 114), s=11)
chair(*P(569, 159.5), FACING["+x"], seat=(86, 140, 150), back=(56, 104, 114), s=11)
chair(*P(693, 159.5), FACING["-x"], seat=(86, 140, 150), back=(56, 104, 114), s=11)
plant(*P(535, 110))
# kitchenette : plan de travail, évier, machine à café, frigo
l, t, r, b = R(771, 794, 101, 176)
furn([l, t, r, b], (226, 224, 218), (244, 242, 238), (186, 184, 178))
sx = R(773, 792, 104, 126)
d.rectangle(sx, fill=(176, 184, 190), outline=(100, 106, 112))
d.rectangle([sx[0] + 4, sx[1] + 4, sx[2] - 4, sx[3] - 4], fill=(140, 148, 156), outline=(100, 106, 112))
cm = R(776, 786, 128, 136)
d.rectangle(cm, fill=(40, 40, 44), outline=(16, 16, 18))
d.rectangle([cm[0] + 3, cm[1] + 3, cm[0] + 7, cm[1] + 6], fill=(200, 60, 50))
fr = R(771, 794, 140, 175)
d.rectangle([fr[0] + 2, fr[1] + 3, fr[2] + 2, fr[3] + 3], fill=(150, 150, 146))
d.rectangle(fr, fill=(238, 240, 242), outline=OUTL)
d.line([(fr[0] + 4, fr[3] - 3), (fr[2] - 4, fr[3] - 3)], fill=(170, 172, 176))
# --- sanitaires ---
for yc in (118, 158):
    cx, cy = P(878, yc)
    d.rectangle([cx - 9, cy - 5, cx + 9, cy + 2], fill=(236, 240, 242), outline=(110, 116, 120))   # réservoir
    d.ellipse([cx - 8, cy, cx + 8, cy + 20], fill=(248, 250, 252), outline=(110, 116, 120))
    d.ellipse([cx - 4, cy + 5, cx + 4, cy + 15], fill=(196, 216, 226))
sh = R(838, 894, 186, 213)
d.rectangle(sh, fill=(226, 236, 240), outline=(110, 120, 126))
for yy in range(sh[1] + 4, sh[3], 6):
    d.line([(sh[0] + 3, yy), (sh[2] - 3, yy)], fill=(204, 218, 224))
d.ellipse([(sh[0] + sh[2]) // 2 - 3, (sh[1] + sh[3]) // 2 - 3, (sh[0] + sh[2]) // 2 + 3,
           (sh[1] + sh[3]) // 2 + 3], fill=(120, 130, 136))
# lave-mains dans le sas WC
lm = R(814, 830, 103, 120)
d.rectangle(lm, fill=(248, 250, 252), outline=(110, 116, 120))
# --- accueil (chêne clair) ---
oak(R(954, 1012, 114, 200))
oak(R(939, 1027, 200, 216))
chair_plan(927, 950, 150, 171, "+x")
chair_plan(1015, 1037, 151, 172, "-x")
plant(*P(1055, 110))
# --- rangement ---
shelves(R(1071, 1178, 101, 120), horizontal=False)
shelves(R(1071, 1178, 163, 182), horizontal=False)
# --- salle de réunion : table ronde chêne clair ---
cx, cy = P(1131, 246)
rt = 52
for k in range(8):
    a = k * 2 * math.pi / 8
    ax, ay = cx + (rt + 16) * math.cos(a), cy + (rt + 16) * math.sin(a)
    if abs(math.cos(a)) > .7:
        f = "left" if math.cos(a) > 0 else "right"
    else:
        f = "up" if math.sin(a) > 0 else "down"
    chair(ax, ay, f)
d.ellipse([cx - rt + 3, cy - rt + 4, cx + rt + 3, cy + rt + 4], fill=(150, 150, 146))
d.ellipse([cx - rt, cy - rt, cx + rt, cy + rt], fill=OAK_D, outline=OUTL)
d.ellipse([cx - rt + 1, cy - rt + 1, cx + rt - 1, cy + rt - 4], fill=OAK)
for k in range(9):
    yy = cy - rt + 10 + k * 10
    half = math.sqrt(max(0, rt ** 2 - (yy - cy) ** 2)) - 6
    if half > 8:
        x0 = cx - half + random.uniform(0, half)
        d.line([(x0, yy), (min(cx + half, x0 + random.uniform(10, 30)), yy)], fill=OAK_D)
d.ellipse([cx - 10, cy - 10, cx + 10, cy + 10], outline=OAK_D)
# --- bureau du dirigeant (chêne clair) ---
oak(R(789, 865, 332, 360))
oak(R(789, 897, 401, 418))          # crédence le long du mur
chair_plan(819, 839, 361, 384, "-y", seat=(52, 40, 34), back=(34, 24, 20), s=15)
chair_plan(804, 824, 311, 331, "+y")
chair_plan(836, 856, 310, 330, "+y")
mx, my = P(827, 346)
monitor(mx - 8, my, "right")
plant(*P(890, 285))
# --- attente ---
for (x0, x1, y0, y1) in [(980, 1010, 350, 382), (1020, 1052, 342, 375)]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    d.ellipse([cx - 17, cy - 15, cx + 19, cy + 19], fill=(160, 160, 156))
    d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(36, 36, 40), outline=(12, 12, 14))
    d.ellipse([cx - 10, cy - 10, cx + 12, cy + 12], fill=(62, 62, 70))
    d.arc([cx - 16, cy - 16, cx + 16, cy + 16], 200, 290, fill=(96, 96, 104), width=2)
cx, cy = P(1007, 331)
d.ellipse([cx - 27, cy - 25, cx + 29, cy + 31], fill=(160, 160, 156))
d.ellipse([cx - 28, cy - 28, cx + 28, cy + 28], fill=(236, 236, 232), outline=OUTL)
d.ellipse([cx - 25, cy - 25, cx + 25, cy + 22], fill=(250, 250, 248))
d.rectangle([cx - 8, cy - 4, cx + 6, cy + 6], fill=(200, 80, 70), outline=(120, 40, 36))   # magazines
plant(*P(990, 298), 11)
# console d'entrée
white(R(1092, 1184, 405, 418))
# --- escalier hélicoïdal ---
cx, cy = P(936, 381)
rs = round(36 * CM_PX * .64)
d.ellipse([cx - rs + 3, cy - rs + 4, cx + rs + 3, cy + rs + 4], fill=(150, 150, 146))
d.ellipse([cx - rs, cy - rs, cx + rs, cy + rs], fill=(150, 150, 154), outline=(40, 40, 44), width=2)
for k in range(14):
    a = k * 2 * math.pi / 14
    shade = 120 + k * 7
    a2 = (k + 1) * 2 * math.pi / 14
    d.pieslice([cx - rs + 2, cy - rs + 2, cx + rs - 2, cy + rs - 2],
               math.degrees(a), math.degrees(a2), fill=(shade, shade, shade + 6), outline=(70, 70, 76))
d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(60, 60, 66), outline=(30, 30, 34))
# --- sas : escalier droit + placards ---
l, t, r, b = R(1217, 1372, 380, 418)
d.rectangle([l, t, r, b], fill=(160, 156, 150), outline=(60, 58, 56))
for k, y in enumerate(range(t + 2, b, 9)):
    v = 196 - k * 4
    d.rectangle([l + 1, y, r - 1, y + 8], fill=(v, v - 4, v - 10), outline=(110, 104, 96))
d.line([(r - 1, t), (r - 1, b)], fill=(90, 70, 50), width=3)     # main courante
for box in [(1302, 1332, 302, 316), (1334, 1352, 302, 316), (1354, 1372, 302, 316)]:
    white(R(*box), edge=2)
# --- garage : archives ---
for box in [(1192, 1207, 101, 147), (1234, 1265, 101, 147), (1294, 1322, 101, 147),
            (1350, 1365, 101, 147), (1192, 1207, 250, 299), (1234, 1250, 250, 299)]:
    shelves(R(*box), horizontal=True)

# --- 2CV Charleston ---
RED, RED_L, RED_D = (150, 28, 38), (190, 52, 60), (104, 16, 24)
BLK, BLK_L = (30, 30, 34), (64, 64, 72)
CHROME, CHROME_D = (214, 218, 222), (140, 146, 152)


def deux_cv(x0, y0):
    car = Image.new("RGBA", (95, 245), (0, 0, 0, 0))
    c = ImageDraw.Draw(car)
    # ailes avant / arrière (noires)
    c.rounded_rectangle([1, 14, 30, 84], 12, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([64, 14, 93, 84], 12, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([2, 168, 28, 236], 10, fill=BLK, outline=(10, 10, 12))
    c.rounded_rectangle([66, 168, 92, 236], 10, fill=BLK, outline=(10, 10, 12))
    for (a, b_) in [((6, 20), (12, 70)), ((70, 20), (76, 70))]:
        c.line([a, b_], fill=BLK_L, width=2)
    # caisse rouge
    c.rounded_rectangle([12, 70, 82, 238], 10, fill=RED, outline=(60, 8, 12))
    c.line([(14, 76), (14, 230)], fill=RED_L, width=2)
    c.line([(80, 76), (80, 230)], fill=RED_D, width=2)
    # capot (rouge, nervure centrale) + calandre
    c.rounded_rectangle([26, 6, 68, 88], 10, fill=RED, outline=(60, 8, 12))
    c.line([(47, 10), (47, 86)], fill=RED_L, width=1)
    c.line([(36, 14), (36, 84)], fill=RED_D)
    c.line([(58, 14), (58, 84)], fill=RED_D)
    c.rectangle([31, 6, 63, 12], fill=(40, 40, 44), outline=CHROME_D)
    c.polygon([(43, 9), (47, 7), (51, 9)], outline=CHROME)
    # phares
    for hx in (15, 79):
        c.ellipse([hx - 8, 12, hx + 8, 28], fill=CHROME, outline=CHROME_D)
        c.ellipse([hx - 5, 15, hx + 5, 25], fill=(250, 240, 190))
    # pare-chocs
    c.rounded_rectangle([14, 0, 80, 5], 2, fill=CHROME, outline=CHROME_D)
    c.rounded_rectangle([14, 239, 80, 244], 2, fill=CHROME, outline=CHROME_D)
    # pare-brise
    c.polygon([(20, 90), (74, 90), (78, 108), (16, 108)], fill=(150, 196, 214), outline=(50, 60, 66))
    c.line([(26, 94), (36, 104)], fill=(230, 244, 250), width=2)
    # toit capote (noir, nervures)
    c.rounded_rectangle([18, 108, 76, 214], 6, fill=BLK, outline=(10, 10, 12))
    for y in range(116, 212, 12):
        c.line([(20, y), (74, y)], fill=BLK_L)
    c.rectangle([30, 200, 64, 212], fill=(120, 150, 166), outline=(40, 46, 50))   # lunette arrière
    # rétroviseurs, feux arrière
    c.rectangle([8, 94, 14, 99], fill=CHROME, outline=CHROME_D)
    c.rectangle([80, 94, 86, 99], fill=CHROME, outline=CHROME_D)
    c.rectangle([6, 230, 14, 236], fill=(230, 60, 50), outline=(120, 20, 20))
    c.rectangle([80, 230, 88, 236], fill=(230, 60, 50), outline=(120, 20, 20))
    # ombre portée
    sh = Image.new("RGBA", car.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 80), (0, 0), car)
    base = img.convert("RGBA")
    base.alpha_composite(sh, (x0 + 4, y0 + 5))
    base.alpha_composite(car, (x0, y0))
    return base.convert("RGB")



# ======================= DÉTAILS =======================
def vec(f):
    return {"down": (0, 1), "up": (0, -1), "right": (1, 0), "left": (-1, 0)}[f]


MUGS = [(200, 60, 50), (60, 110, 180), (240, 240, 236), (230, 170, 40), (70, 150, 90), (150, 90, 170)]
HELMETS = [(240, 200, 40), (245, 245, 240), (230, 110, 40), (60, 120, 200)]


def mug(x, y, col):
    x, y = round(x), round(y)
    d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=col, outline=(50, 40, 40))
    d.ellipse([x - 1, y - 1, x + 1, y + 1], fill=(70, 40, 24))
    d.point((x + 4, y), fill=(50, 40, 40))


def papers(x, y, w=10, h=13):
    x, y = round(x), round(y)
    d.rectangle([x - w // 2 + 2, y - h // 2 + 1, x + w // 2 + 2, y + h // 2 + 1], fill=(225, 225, 220),
                outline=(150, 150, 150))
    d.rectangle([x - w // 2, y - h // 2, x + w // 2, y + h // 2], fill=(252, 252, 250), outline=(150, 150, 150))
    for yy in range(y - h // 2 + 3, y + h // 2 - 1, 3):
        d.line([(x - w // 2 + 2, yy), (x + w // 2 - 3, yy)], fill=(170, 170, 176))


def plan_roll(x, y, horizontal):
    x, y = round(x), round(y)
    if horizontal:
        d.rectangle([x - 14, y - 3, x + 14, y + 3], fill=(200, 220, 236), outline=(90, 110, 130))
        d.line([(x - 13, y - 1), (x + 13, y - 1)], fill=(230, 240, 248))
        d.ellipse([x + 11, y - 3, x + 16, y + 3], fill=(236, 244, 250), outline=(90, 110, 130))
    else:
        d.rectangle([x - 3, y - 14, x + 3, y + 14], fill=(200, 220, 236), outline=(90, 110, 130))
        d.line([(x - 1, y - 13), (x - 1, y + 13)], fill=(230, 240, 248))
        d.ellipse([x - 3, y + 11, x + 3, y + 16], fill=(236, 244, 250), outline=(90, 110, 130))


def helmet(x, y, col):
    x, y = round(x), round(y)
    d.ellipse([x - 8, y - 6, x + 8, y + 10], fill=tuple(int(c * .72) for c in col), outline=(40, 40, 40))
    d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=col, outline=(40, 40, 40))
    d.line([(x, y - 5), (x, y + 5)], fill=tuple(min(255, c + 30) for c in col))
    d.point((x - 3, y - 3), fill=(255, 255, 255))


def phone(x, y):
    x, y = round(x), round(y)
    d.rectangle([x - 5, y - 4, x + 5, y + 4], fill=(50, 52, 58), outline=(20, 20, 24))
    d.rectangle([x - 4, y - 3, x - 1, y + 3], fill=(84, 86, 94))
    d.point((x + 2, y - 1), fill=(120, 220, 120))


def mouse(x, y):
    x, y = round(x), round(y)
    d.ellipse([x - 2, y - 3, x + 2, y + 3], fill=(60, 62, 68), outline=(20, 20, 24))


def lamp(x, y):
    x, y = round(x), round(y)
    d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=(40, 40, 44))
    d.line([(x, y), (x + 7, y - 7)], fill=(70, 70, 76), width=2)
    d.ellipse([x + 3, y - 12, x + 13, y - 2], fill=(250, 232, 160), outline=(110, 96, 50))


def bin_(x, y, col=(120, 124, 130)):
    x, y = round(x), round(y)
    d.ellipse([x - 6, y - 5, x + 8, y + 9], fill=(150, 150, 146))
    d.ellipse([x - 7, y - 7, x + 7, y + 7], fill=col, outline=(50, 50, 54))
    d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=tuple(int(c * .6) for c in col))
    d.rectangle([x - 2, y - 1, x + 1, y + 1], fill=(240, 240, 236))


def clutter(cx, cy, facing, k, reach=30, chantier=True):
    fx, fy = vec(facing)
    lx, ly = -fy, fx

    def at(a, b):
        return cx + (reach + b) * fx + a * lx, cy + (reach + b) * fy + a * ly
    mouse(*at(13, -4))
    mug(*at(-19, -1), MUGS[k % len(MUGS)])
    papers(*at(24, 3))
    if chantier and k % 3 == 0:
        helmet(*at(-34, 8), HELMETS[k % len(HELMETS)])
    if chantier and k % 3 == 1:
        plan_roll(*at(-38, 6), horizontal=(fx == 0))
    if k % 2 == 0:
        phone(*at(36, -2))
    bx, by = cx - 22 * lx + 4 * fx, cy - 22 * ly + 4 * fy      # corbeille à côté de la chaise
    bin_(bx, by)


# postes du pôle chantier
k = 0
for (x0, x1, y0, y1, f) in [(556, 579, 247, 270, "+x"), (634, 655, 247, 270, "-x"),
                            (661, 684, 247, 270, "+x"),
                            (556, 579, 362, 385, "+x"), (634, 655, 362, 385, "-x"),
                            (661, 684, 362, 385, "+x"), (740, 761, 360, 382, "-x")]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    clutter(cx, cy, FACING[f], k)
    k += 1
# accueil
for (x0, x1, y0, y1, f) in [(927, 950, 150, 171, "+x"), (1015, 1037, 151, 172, "-x")]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    fx, fy = vec(FACING[f])
    monitor(cx + 38 * fx, cy + 38 * fy, FACING[f])
    clutter(cx, cy, FACING[f], k, reach=38, chantier=False)
    k += 1
l, t, r, b = R(939, 1027, 200, 216)                 # comptoir : dépliants + coupelle de bonbons
for i in range(3):
    d.rectangle([l + 4, t + 10 + i * 9, l + 12, t + 16 + i * 9],
                fill=[(90, 140, 200), (230, 180, 60), (120, 180, 110)][i], outline=(60, 60, 60))
d.ellipse([l + 4, b - 22, l + 16, b - 10], fill=(240, 240, 236), outline=(120, 120, 120))
for (dx, dy, c) in [(8, -17, (220, 60, 60)), (11, -14, (60, 160, 220)), (7, -13, (240, 200, 40))]:
    d.point((l + dx, b + dy), fill=c)
# bureau du dirigeant
cx, cy = P(829, 372.5)
clutter(cx, cy, "right", 1, chantier=False)
fx, fy = vec("right")
lamp(cx + 34, cy + 34)
papers(cx + 36, cy - 30, 12, 15)
l, t, r, b = R(789, 897, 401, 418)                  # livres sur la crédence
y = t + 30
while y < t + 95:
    h = random.randint(3, 5)
    d.rectangle([l + 6, y, r - 8, y + h], fill=random.choice([(150, 50, 40), (50, 80, 130), (200, 180, 120),
                                                              (60, 110, 70)]), outline=(50, 40, 30))
    y += h + 1
d.ellipse([l + 8, b - 30, r - 10, b - 14], fill=(210, 170, 60), outline=(120, 90, 30))   # coupe (trophée ?)
# salle de pause : table garnie, poubelles de tri
l, t, r, b = R(576, 686, 144, 175)
cx = (l + r) // 2
d.ellipse([cx - 9, (t + b) // 2 - 9, cx + 9, (t + b) // 2 + 9], fill=(230, 226, 214), outline=(120, 110, 96))
for (dx, dy, c) in [(-4, -3, (220, 70, 50)), (3, -2, (240, 200, 50)), (0, 4, (120, 180, 70)), (-4, 3, (240, 150, 40))]:
    d.ellipse([cx + dx - 3, (t + b) // 2 + dy - 3, cx + dx + 3, (t + b) // 2 + dy + 3], fill=c, outline=(80, 50, 30))
for (dx, dy, i) in [(-12, 30, 0), (12, 58, 1), (-10, 150, 3), (11, 120, 2)]:
    mug(cx + dx, t + dy, MUGS[i])
d.rectangle([cx - 13, b - 34, cx + 13, b - 14], fill=(236, 220, 190), outline=(140, 110, 70))   # boîte de viennoiseries
d.ellipse([cx - 9, b - 30, cx - 1, b - 24], fill=(214, 160, 80), outline=(140, 96, 40))
d.ellipse([cx + 1, b - 26, cx + 9, b - 18], fill=(214, 160, 80), outline=(140, 96, 40))
bx, by = P(752, 207)
bin_(bx + 4, by - 6, (110, 116, 124))
bin_(bx + 20, by - 6, (226, 190, 50))
# salle de réunion : portables, carafe, verres, écran mural
cx, cy = P(1131, 246)
for (dx, dy) in [(-26, -14), (20, 18)]:
    d.rectangle([cx + dx - 9, cy + dy - 6, cx + dx + 9, cy + dy + 6], fill=(180, 184, 190), outline=(70, 72, 78))
    d.rectangle([cx + dx - 9, cy + dy - 6, cx + dx + 9, cy + dy - 3], fill=(40, 44, 56))
d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=(170, 210, 236), outline=(70, 100, 130))
for (dx, dy) in [(-34, 8), (34, -6), (6, -36), (-8, 36)]:
    d.ellipse([cx + dx - 2, cy + dy - 2, cx + dx + 2, cy + dy + 2], fill=(214, 236, 246), outline=(110, 140, 160))
papers(cx + 28, cy + 22 - 50, 10, 12)
tvx = round(U(186)) - 8
d.rectangle([tvx, cy - 34, tvx + 5, cy + 34], fill=(26, 28, 34), outline=(10, 10, 12))
d.line([(tvx + 1, cy - 30), (tvx + 1, cy + 10)], fill=(70, 80, 100))
# rangement : traceur de plans
l, t, r, b = R(1100, 1165, 145, 158)
d.rectangle([l + 2, t + 3, r + 2, b + 3], fill=(150, 150, 146))
d.rectangle([l, t, r, b], fill=(70, 72, 80), outline=(30, 30, 34))
d.rectangle([l + 3, t + 3, r - 3, b - 3], fill=(96, 100, 110))
d.rectangle([l - 10, t + 12, l, b - 12], fill=(250, 250, 248), outline=(150, 150, 150))   # plan qui sort
for yy in range(t + 16, b - 14, 6):
    d.line([(l - 9, yy), (l - 2, yy)], fill=(80, 120, 200))
d.rectangle([l + 4, t + 6, l + 10, t + 12], fill=(120, 220, 140))
# garage : cartons d'archives, établi mural
l, t, r, b = R(1300, 1340, 262, 292)
for (dx, dy) in [(0, 0), (22, 0), (0, 22), (24, 26), (10, 50)]:
    furn([l + dx, t + dy, l + dx + 20, t + dy + 20], (196, 160, 110), (214, 184, 136), (160, 126, 82), edge=2)
    d.line([(l + dx + 4, t + dy + 9), (l + dx + 16, t + dy + 9)], fill=(120, 90, 60))
# extincteurs
for (ox, oy) in [(1206, 318), (764, 211), (1203, 230)]:
    x, y = P(ox, oy)
    x, y = round(x), round(y)
    d.rectangle([x - 3, y - 5, x + 3, y + 5], fill=(210, 40, 36), outline=(110, 10, 10))
    d.rectangle([x - 2, y - 7, x + 2, y - 5], fill=(30, 30, 30))
    d.point((x - 1, y - 2), fill=(250, 140, 130))
# portemanteau d'entrée
x, y = P(1200, 398)
x, y = round(x), round(y)
for (dx, dy, c) in [(-7, -2, (60, 70, 110)), (6, -5, (140, 60, 50)), (2, 7, (70, 70, 70)), (-5, 8, (180, 150, 90))]:
    d.ellipse([x + dx - 6, y + dy - 6, x + dx + 6, y + dy + 6], fill=c, outline=(30, 30, 30))
d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(110, 80, 50), outline=(50, 34, 20))
# main courante de l'escalier hélicoïdal
cx, cy = P(936, 381)
d.arc([cx - rs - 1, cy - rs - 1, cx + rs + 1, cy + rs + 1], 20, 340, fill=(120, 80, 50), width=3)

# ---------- décor sur les faces de murs ----------
def face_y(x, y_in_wall):
    y = y_in_wall
    while y < H - 1 and mpx[x, y]:
        y += 1
    return y          # première ligne de face


def on_face(x0, x1, y_in_wall, kind):
    y = face_y((x0 + x1) // 2, y_in_wall)
    if kind == "gantt":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(250, 250, 246), outline=(90, 90, 90))
        for i, c in enumerate([(200, 70, 60), (60, 120, 200), (240, 180, 40)]):
            a = x0 + 4 + i * 9
            d.line([(a, y + 3 + i * 2), (a + 14, y + 3 + i * 2)], fill=c, width=1)
    elif kind == "plan":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(236, 242, 250), outline=(90, 100, 120))
        d.rectangle([x0 + 3, y + 3, x1 - 3, y + 6], outline=(70, 110, 190))
        d.point((x0 + 1, y + 1), fill=(220, 40, 40))
    elif kind == "clock":
        c = (x0 + x1) // 2
        d.ellipse([c - 4, y + 1, c + 4, y + 9], fill=(250, 250, 248), outline=(40, 40, 40))
        d.line([(c, y + 5), (c, y + 2)], fill=(20, 20, 20))
        d.line([(c, y + 5), (c + 2, y + 5)], fill=(20, 20, 20))
    elif kind == "mirror":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(190, 220, 232), outline=(120, 130, 136))
        d.line([(x0 + 3, y + 6), (x0 + 7, y + 2)], fill=(250, 250, 255))
    elif kind == "board":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(196, 150, 100), outline=(110, 80, 50))
        for i in range(5):
            d.rectangle([x0 + 3 + i * 12, y + 2 + (i % 2) * 2, x0 + 10 + i * 12, y + 5 + (i % 2) * 2],
                        fill=[(250, 240, 140), (250, 250, 248), (160, 220, 240), (250, 190, 200), (250, 250, 248)][i])
    elif kind == "frame":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(90, 70, 50), outline=(50, 36, 24))
        d.rectangle([x0 + 2, y + 2, x1 - 2, y + 7], fill=(120, 170, 200))
        d.polygon([(x0 + 3, y + 7), (x0 + 9, y + 3), (x1 - 3, y + 7)], fill=(90, 140, 90))
    elif kind == "pegboard":
        d.rectangle([x0, y + 1, x1, y + 8], fill=(190, 160, 120), outline=(110, 84, 56))
        for xx in range(x0 + 4, x1 - 2, 9):
            d.line([(xx, y + 2), (xx + 2, y + 7)], fill=random.choice([(200, 40, 40), (40, 40, 44), (220, 180, 40)]),
                   width=2)


on_face(52, 108, round(V(520)), "gantt")
on_face(262, 292, round(V(520)), "plan")
on_face(556, 566, round(V(520)), "clock")
on_face(556, 582, round(V(795.5)), "mirror")
on_face(455, 518, round(V(898.5)), "board")
on_face(200, 250, round(V(898.5)), "frame")
on_face(60, 84, round(V(785.5)), "frame")
on_face(350, 470, round(V(1186)), "pegboard")

# radiateurs sous la fenêtre de la salle de pause et le long de la façade du pôle chantier
for (x0, x1, y) in [(R(514, 527, 131, 206)[0] + 8, R(514, 527, 131, 206)[2] - 8, round(V(527)) + 2),
                    (52, 108, face_y(80, round(V(520))) + 11)]:
    d.rectangle([x0, y, x1, y + 4], fill=(240, 240, 236), outline=(140, 140, 140))
    for xx in range(x0 + 3, x1, 4):
        d.line([(xx, y + 1), (xx, y + 3)], fill=(200, 200, 196))

# ---------- portes ouvertes ----------
def leaf(ox, oy, sens, long_cm, glass=False):
    hx, hy = P(ox, oy)
    hx, hy = round(hx), round(hy)
    n = round(long_cm * PX_M / 100)
    box = {"up": [hx - 2, hy - n, hx + 1, hy], "down": [hx - 2, hy, hx + 1, hy + n],
           "left": [hx - n, hy - 2, hx, hy + 1], "right": [hx, hy - 2, hx + n, hy + 1]}[sens]
    fill = (170, 214, 232) if glass else (244, 242, 236)
    d.rectangle([box[0] + 1, box[1] + 2, box[2] + 1, box[3] + 2], fill=(150, 150, 146))
    d.rectangle(box, fill=fill, outline=(96, 90, 82))
    hxm, hym = (box[0] + box[2]) // 2, (box[1] + box[3]) // 2
    d.point((hxm, hym), fill=(70, 70, 70))


for args in [(771, 180, "up", 83), (830, 177, "left", 83), (834, 103, "down", 73), (834, 142, "down", 83),
             (1069, 123, "up", 83), (1123, 312, "left", 73), (1257, 302, "right", 83),
             (1213, 322, "up", 63), (1213, 371, "up", 63), (1371, 378, "right", 83),
             (879, 277, "left", 80), (1374, 344, "up", 70)]:
    leaf(*args)
leaf(514, 296, "up", 95, glass=True)
leaf(514, 371, "up", 95, glass=True)

img = deux_cv(387, 1652)
d = ImageDraw.Draw(img)

# --- terrasse : table 3,50 m vert foncé + chaises ---
GREEN, GREEN_L, GREEN_D = (40, 92, 60), (62, 122, 84), (26, 64, 40)
tx0, ty0 = 326 - 112, 288 - 29
for k in range(4):
    xc = tx0 + 28 + k * 56
    chair(xc, ty0 - 14, "down", seat=GREEN_L, back=GREEN_D, s=11)
    chair(xc, ty0 + 58 + 14, "up", seat=GREEN_L, back=GREEN_D, s=11)
chair(tx0 - 14, ty0 + 29, "right", seat=GREEN_L, back=GREEN_D, s=11)
chair(tx0 + 224 + 14, ty0 + 29, "left", seat=GREEN_L, back=GREEN_D, s=11)
furn([tx0, ty0, tx0 + 223, ty0 + 57], GREEN, GREEN_L, GREEN_D)
for x in range(tx0 + 6, tx0 + 222, 8):
    d.line([(x, ty0 + 3), (x, ty0 + 52)], fill=(34, 82, 52))


# jardinières et pots sur la terrasse
for (x, y) in [(T[0] + 6, T[1] + 6), (T[2] - 46, T[1] + 6)]:
    furn([x, y, x + 40, y + 16], (150, 104, 66), (178, 130, 88), (110, 74, 44), edge=3)
    for i in range(5):
        d.ellipse([x + 3 + i * 7, y + 1, x + 12 + i * 7, y + 10], fill=(70, 140, 72), outline=(36, 84, 40))
for (x, y) in [(112, 398), (268, 398)]:
    plant(x, y, 11)
# pas japonais dans le jardin
for i, y in enumerate(range(146, 20, -24)):
    x = 326 + (8 if i % 2 else -8)
    d.ellipse([x - 10, y - 6, x + 10, y + 6], fill=(170, 166, 156), outline=(120, 116, 108))
    d.arc([x - 8, y - 5, x + 6, y + 3], 180, 300, fill=(196, 192, 184))
# rue : marquage, candélabre, arbre, potelets
for x in range(8, W, 48):
    d.rectangle([x, 2064, x + 24, 2066], fill=(236, 236, 230))
for x in (150, 236):
    d.ellipse([x - 4, 2032, x + 4, 2040], fill=(60, 64, 70), outline=(30, 30, 34))
    d.point((x - 1, 2034), fill=(120, 124, 130))
d.rectangle([84, 2010, 96, 2022], fill=(70, 74, 80), outline=(30, 30, 34))
d.ellipse([80, 1996, 100, 2006], fill=(250, 240, 190), outline=(90, 90, 70))
d.line([(90, 2006), (90, 2010)], fill=(60, 60, 64), width=2)
d.rectangle([548, 1968, 584, 2004], fill=(90, 86, 80), outline=(50, 48, 44))
for i in range(5):
    d.line([(550 + i * 8, 1970), (550 + i * 8, 2002)], fill=(70, 66, 60))
bush(566, 1978, 26, (64, 128, 68))

img.save(OUT / "rdc_map.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "rdc_map_x2.png")

# ======================= IMAGE QUADRILLÉE =======================
S, M = 2, 56
gw, gh = W * S + 2 * M, H * S + 2 * M
grid = Image.new("RGB", (gw, gh), (250, 250, 248))
grid.paste(img.resize((W * S, H * S), Image.NEAREST), (M, M))
gd = ImageDraw.Draw(grid, "RGBA")
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
    fsmall = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 15)
except OSError:
    font = fsmall = ImageFont.load_default()
step = PX_M * S                       # 1 m
ncol, nrow = math.ceil(W / PX_M), math.ceil(H / PX_M)
for i in range(ncol + 1):
    x = M + i * step
    gd.line([(x, M), (x, M + H * S)], fill=(255, 0, 90, 150), width=2)
for j in range(nrow + 1):
    y = M + min(j * step, H * S)
    gd.line([(M, y), (M + W * S, y)], fill=(255, 0, 90, 150), width=2)
for i in range(ncol):
    x = M + i * step + step // 2
    for y, anchor in ((M // 2, "mm"), (gh - M // 2, "mm")):
        gd.text((x, y), str(i + 1), fill=(200, 0, 70), font=font, anchor=anchor)
for j in range(nrow):
    y = M + j * step + step // 2
    gd.text((M // 2, y), str(j + 1), fill=(200, 0, 70), font=font, anchor="mm")
    gd.text((gw - M // 2, y), str(j + 1), fill=(200, 0, 70), font=font, anchor="mm")
    # rappel L/C dans chaque case, discret
    for i in range(ncol):
        gd.text((M + i * step + 4, M + j * step + 3), f"{j + 1}.{i + 1}",
                fill=(255, 255, 255, 170), font=fsmall, stroke_width=2, stroke_fill=(0, 0, 0, 110))
# noms des pièces
ROOMS = [("JARDIN", (320, 60)), ("TERRASSE", (326, 190)),
         ("PÔLE CHANTIER", P(655, 316)), ("SALLE DE PAUSE", P(631, 205)),
         ("CUISINE", P(760, 140)), ("WC", P(866, 118)), ("WC", P(866, 158)),
         ("DOUCHE", P(866, 200)), ("DGT", P(814, 197)), ("ACCUEIL", P(990, 232)),
         ("RANGT", P(1124, 142)), ("RÉUNION", P(1131, 295)),
         ("DIRIGEANT", P(842, 300)), ("ATTENTE", P(1035, 300)), ("ENTRÉE", P(1110, 392)),
         ("GARAGE", P(1330, 215)), ("SAS", P(1295, 345)), ("BOULEVARD", (320, 1990))]
for name, (x, y) in ROOMS:
    gd.text((M + x * S, M + y * S), name, fill=(255, 255, 255), font=font, anchor="mm",
            stroke_width=3, stroke_fill=(20, 20, 60))
grid.save(OUT / "rdc_grille.png")
print("OK", img.size, grid.size)

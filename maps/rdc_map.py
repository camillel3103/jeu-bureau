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
d.rectangle(inner, fill=FLOOR)
for x in range(inner[0], inner[2], 32):
    d.line([(x, inner[1]), (x, inner[3])], fill=JOINT)
for y in range(inner[1], inner[3], 32):
    d.line([(inner[0], y), (inner[2], y)], fill=JOINT)
# garage : béton
g = R(1192, 1377, 101, 300)
d.rectangle(g, fill=(176, 174, 168))
for _ in range(700):
    img.putpixel((random.randint(g[0], g[2]), random.randint(g[1], g[3])),
                 random.choice([(186, 184, 178), (166, 164, 158)]))
d.ellipse([410, 1760, 450, 1782], fill=(150, 148, 144))   # tache d'huile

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
wall(897, 900, 101, 218)
wall(835, 900, 215, 218)
wall(1068, 1071, 101, 270)        # rangement / réunion
wall(1068, 1181, 183, 186)
wall(1100, 1181, 309, 312)
wall(1178, 1192, 101, 314)        # réunion / garage
wall(1178, 1256, 300, 314)
wall(1290, 1377, 298, 302)
wall(1213, 1217, 314, 419)        # sas
wall(1217, 1335, 376, 379)        # garde-corps escalier droit
wall(784, 900, 273, 276)          # bureau dirigeant
wall(784, 787, 273, 419)
wall(897, 900, 273, 419)
wall(527, 539, 234, 271)          # gaine / pilier
# angle arrondi de la salle de réunion
cx, cy = P(1100, 270)
rx, ry = 41 * CM_PX * .64, 31 * CM_PX * .64
md.arc([cx - rx, cy - ry, cx + rx, cy + ry], 180, 270, fill=255, width=6)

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
mx, my = P(983, 160)
monitor(mx - 14, my - 2, "left")
monitor(mx + 14, my + 2, "right")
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

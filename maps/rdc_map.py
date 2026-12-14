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
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

OUT = Path(__file__).parent
PX_M = 64
CM_PX = 2.707            # cm par pixel du plan d'origine
W, H = 640, 2080         # 10 m x 32,5 m
FACE_H = 18              # hauteur apparente des murs (vue 3/4)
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


def vec(f):
    return {"down": (0, 1), "up": (0, -1), "right": (1, 0), "left": (-1, 0)}[f]


img = Image.new("RGB", (W, H), (58, 58, 64))
d = ImageDraw.Draw(img)


def shadow(shape, box, k=0.78):
    """Assombrit le sol sous un objet (ombre portée)."""
    l, t, r, b = [int(round(v)) for v in box]
    l, t = max(l, 0), max(t, 0)
    r, b = min(r, W - 1), min(b, H - 1)
    if r <= l or b <= t:
        return
    m = Image.new("L", (r - l + 1, b - t + 1), 0)
    md_ = ImageDraw.Draw(m)
    if shape == "ellipse":
        md_.ellipse([0, 0, r - l, b - t], fill=255)
    else:
        md_.rounded_rectangle([0, 0, r - l, b - t], 3, fill=255)
    reg = img.crop((l, t, r + 1, b + 1))
    img.paste(ImageEnhance.Brightness(reg).enhance(k), (l, t), m)


def darker(c, k=0.75):
    return tuple(int(v * k) for v in c)


def lighter(c, a=28):
    return tuple(min(255, v + a) for v in c)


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
    shadow("ellipse", [cx - r + 3, cy - r + 6, cx + r + 4, cy + r + 6])
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=(28, 66, 34))
    for _ in range(r * 2):
        a, rr = random.random() * 6.28, random.random() * r * 0.8
        img.putpixel((int(cx + rr * math.cos(a)), int(cy + rr * math.sin(a))), (84, 150, 80))


def palm(cx, cy, r):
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
img = Image.alpha_composite(img.convert("RGBA"), light).convert("RGB")
d = ImageDraw.Draw(img)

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

# rendu : dessus blanc cerné + face blanche avec plinthe (vue 3/4)
CAP, CAP_HI, CAP_OUT = (236, 234, 228), (250, 249, 245), (96, 90, 82)
FACE_A, FACE_B, BASE, BASE_D, FACE_EDGE = (246, 244, 239), (226, 223, 215), (176, 166, 150), (120, 112, 100), (196, 192, 184)
mpx = mask.load()
ipx = img.load()
face = [[False] * H for _ in range(W)]
for x in range(W):
    for y in range(H - 1):
        if mpx[x, y] and not mpx[x, y + 1]:
            for k in range(1, FACE_H + 1):
                yy = y + k
                if yy >= H or mpx[x, yy]:
                    break
                face[x][yy] = True
                if k == 1:
                    c = (206, 202, 194)
                elif k >= FACE_H - 1:
                    c = BASE_D if k == FACE_H else BASE
                else:
                    tt = (k - 2) / (FACE_H - 4)
                    c = tuple(int(a + (b_ - a) * tt) for a, b_ in zip(FACE_A, FACE_B))
                ipx[x, yy] = c
# arêtes verticales des faces
for x in range(W):
    for y in range(H):
        if face[x][y]:
            for nx in (x - 1, x + 1):
                if 0 <= nx < W and not face[nx][y] and not mpx[nx, y]:
                    ipx[x, y] = FACE_EDGE
                    break
# dessus des murs
for x in range(W):
    for y in range(H):
        if mpx[x, y]:
            edge = any(not (0 <= x + dx < W and 0 <= y + dy < H and mpx[x + dx, y + dy])
                       for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            ipx[x, y] = CAP_OUT if edge else CAP
            if not edge and y > 1 and not mpx[x, y - 2]:
                ipx[x, y] = CAP_HI

GLASS_C, GLASS_L, FRAME = (164, 210, 228), (226, 244, 250), (120, 128, 134)


def glass_face(l, r, y0, h=FACE_H):
    d.rectangle([l, y0, r, y0 + h - 1], fill=GLASS_C, outline=FRAME)
    for xx in range(l + 32, r - 4, 32):
        d.line([(xx, y0), (xx, y0 + h - 1)], fill=FRAME)
    for xx in range(l + 4, r - 6, 32):
        d.line([(xx, y0 + h - 4), (xx + 6, y0 + 3)], fill=GLASS_L)
    d.line([(l, y0 + h - 1), (r, y0 + h - 1)], fill=BASE_D)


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
Q = []          # file de dessin : (clé = bas de l'empreinte, fonction)


def add(key, fn, *a, **k):
    Q.append((key, len(Q), partial(fn, *a, **k)))


OUTL = (64, 60, 56)
OAK, OAK_L, OAK_D, OAK_F = (220, 184, 128), (238, 210, 160), (182, 144, 92), (196, 156, 100)
WHITE, WHITE_F, WHITE_D = (246, 246, 242), (214, 214, 208), (168, 168, 162)
BLACK, BLACK_F, BLACK_L = (46, 46, 50), (30, 30, 34), (80, 80, 88)
GREEN, GREEN_L, GREEN_D = (44, 98, 64), (66, 128, 88), (28, 68, 42)


def box3d(box, h, top, front, outline=OUTL, hi=None, grain=None, sh=True):
    """Meuble parallélépipédique : empreinte box, hauteur h (px). Renvoie le dessus (l, t, r, b)."""
    l, t, r, b = [round(v) for v in box]
    if sh:
        shadow("rect", [l + 3, t + 2, r + 4, b + 4])
    d.rectangle([l, b - h, r, b], fill=front, outline=outline)
    d.rectangle([l, t - h, r, b - h], fill=top, outline=outline)
    d.line([(l + 1, t - h + 1), (r - 1, t - h + 1)], fill=hi or lighter(top, 14))
    if grain:
        for yy in range(t - h + 4, b - h - 1, 5):
            x0 = random.randint(l + 2, max(l + 3, r - 14))
            d.line([(x0, yy), (min(r - 2, x0 + random.randint(6, 20)), yy)], fill=grain)
    return l, t - h, r, b - h


def oak3d(box, h=8, **k):
    return box3d(box, h, OAK, OAK_F, hi=OAK_L, grain=OAK_D, **k)


def white_desk(box, double=False, h=8):
    l, t, r, b = [round(v) for v in box]
    top = box3d(box, h, WHITE, WHITE_F, hi=(255, 255, 255))
    for xx in (r - 22, r - 2):                         # caisson à tiroirs (face avant)
        d.line([(xx, b - h + 1), (xx, b - 1)], fill=WHITE_D)
    d.line([(r - 21, b - h // 2), (r - 3, b - h // 2)], fill=WHITE_D)
    d.rectangle([r - 14, b - h + 2, r - 10, b - h + 3], fill=(130, 130, 128))
    if double:                                          # séparateur central
        mid = (t + b) // 2 - h
        d.rectangle([l + 4, mid - 6, r - 4, mid], fill=(196, 202, 210), outline=(110, 116, 124))
        d.line([(l + 5, mid - 5), (r - 5, mid - 5)], fill=(220, 226, 232))
    return top


def office_chair(cx, cy, facing, seat=(58, 60, 68), back=(44, 46, 52)):
    cx, cy = round(cx), round(cy)
    shadow("ellipse", [cx - 12, cy + 2, cx + 14, cy + 12])
    for (dx, dy) in [(-9, 8), (9, 8), (-5, 11), (5, 11), (0, 5)]:     # piètement étoile
        d.line([(cx, cy + 7), (cx + dx, cy + dy)], fill=(40, 40, 44), width=2)
        d.point((cx + dx, cy + dy + 1), fill=(20, 20, 22))
    d.line([(cx, cy + 1), (cx, cy + 7)], fill=(70, 72, 78), width=2)

    def backrest(box):
        d.rounded_rectangle(box, 4, fill=back, outline=(16, 16, 18))
        d.line([(box[0] + 3, box[1] + 2), (box[2] - 3, box[1] + 2)], fill=lighter(back, 30))

    def seat_():
        d.rounded_rectangle([cx - 11, cy - 7, cx + 11, cy + 3], 4, fill=seat, outline=(16, 16, 18))
        d.line([(cx - 8, cy - 6), (cx + 8, cy - 6)], fill=lighter(seat, 30))
    if facing == "down":
        backrest([cx - 10, cy - 24, cx + 10, cy - 6])
        seat_()
    elif facing == "up":
        seat_()
        backrest([cx - 10, cy - 17, cx + 10, cy + 2])
    elif facing == "right":
        seat_()
        backrest([cx - 14, cy - 22, cx - 7, cy + 2])
    else:
        seat_()
        backrest([cx + 7, cy - 22, cx + 14, cy + 2])


def dining_chair(cx, cy, facing, col=GREEN_L, dark=GREEN_D):
    cx, cy = round(cx), round(cy)
    shadow("rect", [cx - 9, cy + 1, cx + 12, cy + 10])
    for dx in (-8, 7):
        d.line([(cx + dx, cy + 1), (cx + dx, cy + 8)], fill=dark, width=2)

    def seat_():
        d.rounded_rectangle([cx - 10, cy - 7, cx + 10, cy + 2], 2, fill=col, outline=darker(dark, .7))
        d.line([(cx - 8, cy - 6), (cx + 8, cy - 6)], fill=lighter(col, 26))
        d.rectangle([cx - 10, cy + 2, cx + 10, cy + 4], fill=dark)

    def back_(box):
        d.rounded_rectangle(box, 2, fill=col, outline=darker(dark, .7))
        for yy in range(box[1] + 3, box[3] - 1, 4):
            d.line([(box[0] + 2, yy), (box[2] - 2, yy)], fill=dark)
    if facing == "down":
        back_([cx - 10, cy - 22, cx + 10, cy - 7])
        seat_()
    elif facing == "up":
        seat_()
        back_([cx - 10, cy - 15, cx + 10, cy + 2])
    elif facing == "right":
        seat_()
        back_([cx - 13, cy - 20, cx - 7, cy + 3])
    else:
        seat_()
        back_([cx + 7, cy - 20, cx + 13, cy + 3])


CAMEL, CAMEL_L, CAMEL_D = (190, 134, 74), (216, 164, 100), (142, 94, 46)


def club_armchair(cx, cy):
    """Fauteuil club rétro « Charleston », cuir camel, tourné vers la droite."""
    cx, cy = round(cx), round(cy)
    shadow("ellipse", [cx - 18, cy + 2, cx + 22, cy + 18])
    for (fx, fy) in [(-14, 13), (14, 13)]:
        d.rectangle([cx + fx - 1, cy + fy - 2, cx + fx + 1, cy + fy + 2], fill=(70, 46, 26))
    # accoudoir arrière (nord)
    d.rounded_rectangle([cx - 16, cy - 22, cx + 16, cy - 8], 6, fill=CAMEL_D, outline=(80, 50, 24))
    d.line([(cx - 12, cy - 20), (cx + 12, cy - 20)], fill=CAMEL)
    # dossier (ouest)
    d.rounded_rectangle([cx - 20, cy - 26, cx - 6, cy + 10], 7, fill=CAMEL, outline=(80, 50, 24))
    d.line([(cx - 17, cy - 22), (cx - 17, cy + 4)], fill=CAMEL_L)
    for yy in range(cy - 18, cy + 6, 7):
        d.point((cx - 12, yy), fill=CAMEL_D)
    # assise
    d.rounded_rectangle([cx - 9, cy - 12, cx + 15, cy + 4], 5, fill=CAMEL_L, outline=(80, 50, 24))
    d.line([(cx - 5, cy - 10), (cx + 11, cy - 10)], fill=(232, 186, 124))
    # accoudoir avant (sud) + face avant capitonnée
    d.rounded_rectangle([cx - 16, cy - 2, cx + 16, cy + 12], 6, fill=CAMEL, outline=(80, 50, 24))
    d.line([(cx - 12, cy), (cx + 12, cy)], fill=CAMEL_L)
    for xx in range(cx - 10, cx + 12, 6):
        d.point((xx, cy + 7), fill=CAMEL_D)


def monitor3d(x, y, facing):
    """Écran en vue 3/4 ; (x, y) = pied de l'écran sur le plan de travail."""
    x, y = round(x), round(y)
    d.rectangle([x - 5, y - 1, x + 5, y + 2], fill=(60, 62, 68), outline=(24, 24, 28))
    if facing in ("up", "down"):
        d.rectangle([x - 1, y - 7, x + 1, y], fill=(70, 72, 78))
        if facing == "up":          # on voit l'écran
            d.rectangle([x - 15, y - 21, x + 15, y - 6], fill=(36, 38, 44), outline=(14, 14, 16))
            d.rectangle([x - 13, y - 19, x + 13, y - 9], fill=(58, 96, 136))
            d.line([(x - 11, y - 17), (x + 2, y - 17)], fill=(150, 196, 230))
            d.line([(x - 11, y - 14), (x + 7, y - 14)], fill=(110, 160, 200))
            d.line([(x - 11, y - 11), (x - 2, y - 11)], fill=(110, 160, 200))
            d.point((x + 11, y - 8), fill=(120, 230, 140))
        else:                       # on voit le dos de l'écran
            d.rectangle([x - 15, y - 21, x + 15, y - 6], fill=(196, 198, 204), outline=(70, 72, 78))
            d.rectangle([x - 6, y - 16, x + 6, y - 10], fill=(176, 178, 186), outline=(130, 132, 140))
            d.line([(x - 13, y - 19), (x + 13, y - 19)], fill=(220, 222, 228))
    else:                           # de profil
        sx = 1 if facing == "right" else -1
        d.line([(x, y - 7), (x, y)], fill=(70, 72, 78), width=2)
        d.rectangle([x + sx * 3 - 2, y - 22, x + sx * 3 + 1, y - 5], fill=(40, 42, 48), outline=(14, 14, 16))
        d.line([(x + sx * 3 - 1, y - 20), (x + sx * 3 - 1, y - 8)], fill=(90, 120, 150))


def keyboard(x, y, facing):
    x, y = round(x), round(y)
    if facing in ("up", "down"):
        d.rectangle([x - 9, y - 2, x + 9, y + 2], fill=(212, 214, 218), outline=(120, 122, 128))
        for xx in range(x - 7, x + 8, 3):
            d.point((xx, y), fill=(150, 152, 158))
    else:
        d.rectangle([x - 2, y - 9, x + 2, y + 9], fill=(212, 214, 218), outline=(120, 122, 128))
        for yy in range(y - 7, y + 8, 3):
            d.point((x, yy), fill=(150, 152, 158))


MUGS = [(200, 60, 50), (60, 110, 180), (240, 240, 236), (230, 170, 40), (70, 150, 90), (150, 90, 170)]
HELMETS = [(240, 200, 40), (245, 245, 240), (230, 110, 40), (60, 120, 200)]


def mug(x, y, col):
    x, y = round(x), round(y)
    d.rectangle([x - 3, y - 4, x + 3, y + 2], fill=col, outline=(50, 40, 40))
    d.ellipse([x - 3, y - 6, x + 3, y - 2], fill=lighter(col, 20), outline=(50, 40, 40))
    d.ellipse([x - 2, y - 5, x + 2, y - 3], fill=(70, 40, 24))
    d.line([(x + 4, y - 3), (x + 4, y)], fill=(50, 40, 40))


def papers(x, y, w=10, h=13):
    x, y = round(x), round(y)
    d.rectangle([x - w // 2 + 2, y - h // 2 + 1, x + w // 2 + 2, y + h // 2 + 1], fill=(225, 225, 220), outline=(150, 150, 150))
    d.rectangle([x - w // 2, y - h // 2, x + w // 2, y + h // 2], fill=(252, 252, 250), outline=(150, 150, 150))
    for yy in range(y - h // 2 + 3, y + h // 2 - 1, 3):
        d.line([(x - w // 2 + 2, yy), (x + w // 2 - 3, yy)], fill=(170, 170, 176))


def plan_roll(x, y, horizontal):
    x, y = round(x), round(y)
    if horizontal:
        d.rectangle([x - 14, y - 4, x + 14, y + 2], fill=(200, 220, 236), outline=(90, 110, 130))
        d.line([(x - 13, y - 2), (x + 13, y - 2)], fill=(236, 244, 250))
        d.ellipse([x + 11, y - 4, x + 16, y + 2], fill=(236, 244, 250), outline=(90, 110, 130))
    else:
        d.rectangle([x - 3, y - 14, x + 3, y + 14], fill=(200, 220, 236), outline=(90, 110, 130))
        d.line([(x - 1, y - 13), (x - 1, y + 13)], fill=(236, 244, 250))
        d.ellipse([x - 3, y + 11, x + 3, y + 17], fill=(236, 244, 250), outline=(90, 110, 130))


def helmet(x, y, col):
    x, y = round(x), round(y)
    d.ellipse([x - 9, y - 2, x + 9, y + 4], fill=darker(col, .72), outline=(40, 40, 40))       # visière
    d.chord([x - 7, y - 10, x + 7, y + 4], 180, 360, fill=col, outline=(40, 40, 40))
    d.line([(x, y - 9), (x, y - 3)], fill=lighter(col, 30))
    d.point((x - 3, y - 6), fill=(255, 255, 255))


def phone(x, y):
    x, y = round(x), round(y)
    d.rectangle([x - 5, y - 4, x + 5, y + 3], fill=(50, 52, 58), outline=(20, 20, 24))
    d.rectangle([x - 4, y - 6, x - 1, y - 2], fill=(84, 86, 94), outline=(20, 20, 24))
    d.point((x + 2, y - 1), fill=(120, 220, 120))


def mouse(x, y):
    x, y = round(x), round(y)
    d.ellipse([x - 2, y - 3, x + 2, y + 2], fill=(60, 62, 68), outline=(20, 20, 24))


def lamp(x, y):
    x, y = round(x), round(y)
    d.ellipse([x - 4, y - 2, x + 4, y + 2], fill=(40, 40, 44))
    d.line([(x, y), (x + 3, y - 14)], fill=(70, 70, 76), width=2)
    d.chord([x - 3, y - 22, x + 11, y - 10], 180, 360, fill=(250, 232, 160), outline=(110, 96, 50))


def bin3d(x, y, col=(120, 124, 130)):
    x, y = round(x), round(y)
    shadow("ellipse", [x - 5, y - 1, x + 9, y + 6])
    d.rectangle([x - 6, y - 9, x + 6, y + 2], fill=darker(col, .85), outline=(50, 50, 54))
    d.ellipse([x - 6, y - 12, x + 6, y - 6], fill=col, outline=(50, 50, 54))
    d.ellipse([x - 4, y - 11, x + 4, y - 7], fill=darker(col, .55))
    d.rectangle([x - 2, y - 10, x + 1, y - 9], fill=(240, 240, 236))


def plant3d(cx, cy, r=9):
    cx, cy = round(cx), round(cy)
    shadow("ellipse", [cx - 6, cy - 1, cx + 10, cy + 6])
    d.polygon([(cx - 6, cy - 8), (cx + 6, cy - 8), (cx + 5, cy + 3), (cx - 5, cy + 3)], fill=(176, 104, 62), outline=(96, 54, 30))
    d.rectangle([cx - 7, cy - 10, cx + 7, cy - 7], fill=(196, 124, 78), outline=(96, 54, 30))
    for k in range(9):
        a = k * 2 * math.pi / 9
        lx, ly = cx + r * .7 * math.cos(a), cy - 16 + r * .6 * math.sin(a)
        d.ellipse([lx - 5, ly - 4, lx + 5, ly + 4], fill=(64, 138, 70), outline=(34, 84, 42))
    d.ellipse([cx - 4, cy - 20, cx + 4, cy - 13], fill=(96, 172, 92), outline=(40, 96, 48))


def shelf3d(box, h=24, along="x"):
    """Rayonnage métallique chargé d'archives (dessus + face avant garnie)."""
    l, t, r, b = [round(v) for v in box]
    shadow("rect", [l + 3, t + 2, r + 4, b + 4])
    cols = [(196, 170, 120), (180, 150, 104), (90, 120, 170), (210, 200, 180), (160, 70, 60)]
    d.rectangle([l, b - h, r, b], fill=(110, 114, 120), outline=(50, 52, 58))
    for yy in range(b - h + 2, b - 2, 7):                           # étagères + boîtes vues de face
        x = l + 2
        while x < r - 3:
            w = random.randint(4, 7)
            d.rectangle([x, yy, min(x + w, r - 2), yy + 5], fill=random.choice(cols), outline=(70, 60, 50))
            x += w + 1
        d.line([(l + 1, yy + 6), (r - 1, yy + 6)], fill=(150, 154, 160))
    d.rectangle([l, t - h, r, b - h], fill=(150, 154, 160), outline=(50, 52, 58))   # dessus
    if along == "x":
        x = l + 2
        while x < r - 3:
            w = random.randint(4, 7)
            d.rectangle([x, t - h + 2, min(x + w, r - 2), b - h - 2], fill=random.choice(cols), outline=(70, 60, 50))
            x += w + 1
    else:
        y = t - h + 2
        while y < b - h - 3:
            hh = random.randint(4, 7)
            d.rectangle([l + 2, y, r - 2, min(y + hh, b - h - 2)], fill=random.choice(cols), outline=(70, 60, 50))
            y += hh + 1


def table_round(cx, cy, r, h=8, top=OAK, side=OAK_F):
    cx, cy = round(cx), round(cy)
    shadow("ellipse", [cx - r + 4, cy - r + 6, cx + r + 6, cy + r + 8])
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=side, outline=OUTL)
    d.ellipse([cx - r, cy - r - h, cx + r, cy + r - h], fill=top, outline=OUTL)
    d.arc([cx - r + 3, cy - r - h + 3, cx + r - 3, cy + r - h - 3], 200, 290, fill=OAK_L, width=2)
    for k in range(max(2, r // 6)):
        yy = cy - h - r + 8 + k * 9
        half = math.sqrt(max(0, r ** 2 - (yy - cy + h) ** 2)) - 6
        if half > 8:
            x0 = cx - half + random.uniform(0, half)
            d.line([(x0, yy), (min(cx + half, x0 + random.uniform(10, 26)), yy)], fill=OAK_D)


def clutter(cx, cy, facing, k, reach=30, dh=8, chantier=True):
    """Matériel d'un poste de travail ; (cx, cy) = chaise, l'utilisateur regarde 'facing'."""
    fx, fy = vec(facing)
    lx, ly = -fy, fx

    def at(a, b):
        return cx + (reach + b) * fx + a * lx, cy + (reach + b) * fy + a * ly - dh
    keyboard(*at(0, -4), facing)
    mouse(*at(13, -4))
    papers(*at(24, 3))
    if chantier and k % 3 == 0:
        helmet(*at(-34, 8), HELMETS[k % len(HELMETS)])
    if chantier and k % 3 == 1:
        plan_roll(*at(-38, 6), horizontal=(fx == 0))
    if k % 2 == 0:
        phone(*at(36, -2))
    mug(*at(-19, -1), MUGS[k % len(MUGS)])
    monitor3d(*at(0, 8), facing)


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
bx, by = P(752, 207)
add(by, bin3d, bx + 4, by - 6, (110, 116, 124))
add(by, bin3d, bx + 20, by - 6, (226, 190, 50))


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
def face_bottom(x, y_in_wall):
    y = y_in_wall
    while y < H - 1 and mpx[x, y]:
        y += 1
    while y < H - 1 and face[x][y]:
        y += 1
    return y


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
def toilet(cx, cy):
    cx, cy = round(cx), round(cy)
    shadow("ellipse", [cx - 8, cy - 8, cx + 11, cy + 14])
    d.ellipse([cx - 8, cy - 16, cx + 8, cy + 4], fill=(248, 250, 252), outline=(110, 116, 120))   # cuvette
    d.ellipse([cx - 5, cy - 12, cx + 5, cy], fill=(196, 216, 226))
    d.rectangle([cx - 9, cy + 1, cx + 9, cy + 12], fill=(236, 240, 242), outline=(110, 116, 120))  # réservoir
    d.rectangle([cx - 9, cy - 4, cx + 9, cy + 1], fill=(250, 252, 252), outline=(110, 116, 120))
    d.rectangle([cx - 2, cy - 3, cx + 2, cy - 2], fill=(170, 176, 182))


for yc in (118, 158):
    cx, cy = P(872, yc)
    add(cy + 12, toilet, cx, cy)


def shower():
    l, t, r, b = R(838, 894, 186, 213)
    t = face_bottom((l + r) // 2, t - 4)
    d.rectangle([l, t, r, b], fill=(226, 236, 240), outline=(110, 120, 126))
    for yy in range(t + 4, b, 6):
        d.line([(l + 3, yy), (r - 3, yy)], fill=(204, 218, 224))
    d.ellipse([(l + r) // 2 - 3, (t + b) // 2 - 3, (l + r) // 2 + 3, (t + b) // 2 + 3], fill=(120, 130, 136))
    d.rectangle([r - 3, t, r, b], fill=GLASS_C, outline=FRAME)        # paroi vitrée


add(0, shower)


# ---------------- accueil ----------------
def accueil():
    oak3d(R(954, 1012, 114, 200))
    for (x0, x1, y0, y1, f, k) in [(927, 950, 150, 171, "+x", 7), (1015, 1037, 151, 172, "-x", 8)]:
        cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
        clutter(cx, cy, FACING[f], k, reach=38, chantier=False)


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
DX = 64                                                     # décalage demandé (≈ 1 case vers la droite)
for (x0, x1, y0, y1) in [(980, 1010, 350, 382), (1020, 1052, 342, 375)]:
    cx, cy = P((x0 + x1) / 2, (y0 + y1) / 2)
    add(cy + 14, club_armchair, cx + DX, cy)
cx, cy = P(1007, 331)
add(cy + 26, table_round, cx + DX, cy, 26, 6)
x, y = P(990, 298)
add(y + 4, plant3d, x + DX, y, 11)


def console():
    l, t, r, b = oak3d(R(1092, 1184, 405, 418), h=10)
    plant3d((l + r) // 2, t + 30, 7)
    papers((l + r) // 2, t + 70, 12, 14)
    d.rectangle([l + 4, t + 100, r - 4, t + 118], fill=(90, 120, 170), outline=(40, 50, 70))   # brochures
    d.rectangle([l + 6, t + 104, r - 6, t + 108], fill=(240, 240, 236))


add(R(1092, 1184, 405, 418)[3], console)


def portemanteau(x, y):
    shadow("ellipse", [x - 10, y - 2, x + 14, y + 8])
    d.line([(x, y), (x, y - 30)], fill=(110, 80, 50), width=3)
    for (dx, c) in [(-8, (60, 70, 110)), (7, (140, 60, 50)), (-2, (70, 70, 70))]:
        d.rounded_rectangle([x + dx - 5, y - 30, x + dx + 5, y - 12], 3, fill=c, outline=(30, 30, 30))
    d.ellipse([x - 3, y - 34, x + 3, y - 28], fill=(130, 96, 60), outline=(60, 40, 24))
    d.ellipse([x - 8, y - 2, x + 8, y + 3], fill=(90, 64, 40))


add(1446, portemanteau, 96, 1440)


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


def helicoidal():
    cx, cy = P(936, 381)
    rs = round(36 * CM_PX * .64)
    shadow("ellipse", [cx - rs + 3, cy - rs + 4, cx + rs + 5, cy + rs + 7])
    d.ellipse([cx - rs, cy - rs, cx + rs, cy + rs], fill=(150, 150, 154), outline=(40, 40, 44), width=2)
    for k in range(14):
        a, a2 = k * 2 * math.pi / 14, (k + 1) * 2 * math.pi / 14
        s = 120 + k * 7
        d.pieslice([cx - rs + 2, cy - rs + 2, cx + rs - 2, cy + rs - 2], math.degrees(a), math.degrees(a2),
                   fill=(s, s, s + 6), outline=(70, 70, 76))
    d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(60, 60, 66), outline=(30, 30, 34))
    d.arc([cx - rs - 1, cy - rs - 1, cx + rs + 1, cy + rs + 1], 20, 340, fill=(120, 80, 50), width=3)


add(0, helicoidal)


# ---------------- sas : escalier droit, placards, porte d'entrée ----------------
def sas():
    l, t, r, b = R(1217, 1372, 380, 418)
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


for (ox, oy) in [(1206, 318), (764, 211)]:
    x, y = P(ox, oy)
    add(y, extincteur, x, y)
add(1630, extincteur, 368, 1628)


# ---------------- décor sur les faces de murs ----------------
def face_top(x, y_in_wall):
    y = y_in_wall
    while y < H - 1 and mpx[x, y]:
        y += 1
    return y


def on_face(x0, x1, y_in_wall, kind):
    y = face_top((x0 + x1) // 2, y_in_wall) + 3
    if kind == "gantt":
        d.rectangle([x0, y, x1, y + 10], fill=(250, 250, 246), outline=(90, 90, 90))
        for i, c in enumerate([(200, 70, 60), (60, 120, 200), (240, 180, 40), (90, 160, 90)]):
            a = x0 + 4 + i * 9
            d.line([(a, y + 2 + i * 2), (a + 16, y + 2 + i * 2)], fill=c, width=1)
    elif kind == "plan":
        d.rectangle([x0, y, x1, y + 10], fill=(236, 242, 250), outline=(90, 100, 120))
        d.rectangle([x0 + 3, y + 2, x1 - 3, y + 8], outline=(70, 110, 190))
        d.line([(x0 + 3, y + 5), (x1 - 3, y + 5)], fill=(70, 110, 190))
        d.point((x0 + 1, y + 1), fill=(220, 40, 40))
    elif kind == "clock":
        c = (x0 + x1) // 2
        d.ellipse([c - 5, y, c + 5, y + 10], fill=(250, 250, 248), outline=(40, 40, 40))
        d.line([(c, y + 5), (c, y + 2)], fill=(20, 20, 20))
        d.line([(c, y + 5), (c + 3, y + 5)], fill=(20, 20, 20))
    elif kind == "board":
        d.rectangle([x0, y, x1, y + 10], fill=(196, 150, 100), outline=(110, 80, 50))
        for i in range(5):
            d.rectangle([x0 + 3 + i * 12, y + 2 + (i % 2) * 2, x0 + 10 + i * 12, y + 6 + (i % 2) * 2],
                        fill=[(250, 240, 140), (250, 250, 248), (160, 220, 240), (250, 190, 200), (250, 250, 248)][i])
    elif kind == "frame":
        d.rectangle([x0, y, x1, y + 10], fill=(90, 70, 50), outline=(50, 36, 24))
        d.rectangle([x0 + 2, y + 2, x1 - 2, y + 8], fill=(120, 170, 200))
        d.polygon([(x0 + 3, y + 8), (x0 + 9, y + 3), (x1 - 3, y + 8)], fill=(90, 140, 90))
    elif kind == "pegboard":
        d.rectangle([x0, y, x1, y + 10], fill=(190, 160, 120), outline=(110, 84, 56))
        for xx in range(x0 + 4, x1 - 2, 9):
            d.line([(xx, y + 2), (xx + 2, y + 8)], fill=random.choice([(200, 40, 40), (40, 40, 44), (220, 180, 40)]), width=2)
    elif kind == "mirror":
        d.rectangle([x0, y - 1, x1, y + 8], fill=(190, 220, 232), outline=(120, 130, 136))
        d.line([(x0 + 3, y + 6), (x0 + 8, y + 1)], fill=(250, 250, 255))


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
for _, _, fn in sorted(Q, key=lambda q: (q[0], q[1])):
    fn()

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


img = deux_cv(387, 1652)
d = ImageDraw.Draw(img)

# ======================= TERRASSE / RUE =======================
tx0, ty0 = 326 - 112, 288 - 29
for k in range(4):
    dining_chair(tx0 + 28 + k * 56, ty0 - 12, "down")
dining_chair(tx0 - 14, ty0 + 31, "right")
dining_chair(tx0 + 224 + 14, ty0 + 31, "left")
l, t, r, b = box3d([tx0, ty0, tx0 + 223, ty0 + 57], 8, GREEN, darker(GREEN, .8), hi=GREEN_L)
for x in range(l + 6, r - 1, 8):
    d.line([(x, t + 3), (x, b - 2)], fill=(34, 82, 52))
for k in range(4):
    dining_chair(tx0 + 28 + k * 56, ty0 + 57 + 18, "up")
for (x, y) in [(T[0] + 6, T[1] + 10), (T[2] - 46, T[1] + 10)]:
    box3d([x, y, x + 40, y + 16], 6, (150, 104, 66), (120, 82, 50), hi=(178, 130, 88))
    for i in range(5):
        d.ellipse([x + 3 + i * 7, y - 10, x + 12 + i * 7, y - 1], fill=(70, 140, 72), outline=(36, 84, 40))
for (x, y) in [(110, 404), (272, 404)]:
    plant3d(x, y, 11)
for x in (150, 236):                                    # potelets
    shadow("ellipse", [x - 3, 2036, x + 7, 2042])
    d.rectangle([x - 3, 2024, x + 3, 2038], fill=(60, 64, 70), outline=(30, 30, 34))
    d.ellipse([x - 3, 2021, x + 3, 2027], fill=(90, 94, 100), outline=(30, 30, 34))
shadow("ellipse", [86, 2016, 104, 2024])                # candélabre
d.line([(90, 2020), (90, 1984)], fill=(60, 64, 70), width=3)
d.ellipse([80, 1976, 100, 1988], fill=(250, 240, 190), outline=(90, 90, 70))
d.rectangle([548, 1968, 584, 2004], fill=(90, 86, 80), outline=(50, 48, 44))   # arbre d'alignement
for i in range(5):
    d.line([(550 + i * 8, 1970), (550 + i * 8, 2002)], fill=(70, 66, 60))
bush(566, 1966, 26, (64, 128, 68))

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
step = PX_M * S
ncol, nrow = math.ceil(W / PX_M), math.ceil(H / PX_M)
for i in range(ncol + 1):
    x = M + i * step
    gd.line([(x, M), (x, M + H * S)], fill=(255, 0, 90, 150), width=2)
for j in range(nrow + 1):
    y = M + min(j * step, H * S)
    gd.line([(M, y), (M + W * S, y)], fill=(255, 0, 90, 150), width=2)
for i in range(ncol):
    x = M + i * step + step // 2
    for y in (M // 2, gh - M // 2):
        gd.text((x, y), str(i + 1), fill=(200, 0, 70), font=font, anchor="mm")
for j in range(nrow):
    y = M + j * step + step // 2
    gd.text((M // 2, y), str(j + 1), fill=(200, 0, 70), font=font, anchor="mm")
    gd.text((gw - M // 2, y), str(j + 1), fill=(200, 0, 70), font=font, anchor="mm")
    for i in range(ncol):
        gd.text((M + i * step + 4, M + j * step + 3), f"{j + 1}.{i + 1}",
                fill=(255, 255, 255, 170), font=fsmall, stroke_width=2, stroke_fill=(0, 0, 0, 110))
ROOMS = [("JARDIN", (320, 100)), ("POTAGER", (326, 12)), ("TERRASSE", (326, 190)),
         ("PÔLE CHANTIER", P(655, 316)), ("SALLE DE PAUSE", P(640, 120)),
         ("CUISINE", P(735, 140)), ("WC", P(866, 118)), ("WC", P(866, 158)),
         ("DOUCHE", P(866, 200)), ("DGT", P(814, 197)), ("ACCUEIL", P(990, 232)),
         ("RANGT", P(1124, 142)), ("RÉUNION", P(1131, 295)),
         ("DIRIGEANT", P(842, 300)), ("ATTENTE", P(1035, 280)), ("ENTRÉE", P(1110, 392)),
         ("GARAGE", P(1330, 215)), ("SAS", P(1295, 345)), ("BOULEVARD", (320, 1990))]
for name, (x, y) in ROOMS:
    gd.text((M + x * S, M + y * S), name, fill=(255, 255, 255), font=font, anchor="mm",
            stroke_width=3, stroke_fill=(20, 20, 60))
grid.save(OUT / "rdc_grille.png")
print("OK", img.size, grid.size)

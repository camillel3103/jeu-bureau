"""Carte de l'étage (vue 3/4), même design et même repère que la carte du RDC.

Plan d'étage d'origine : image 963x643, ~1,536 cm/px, même orientation que le plan RDC.
Calage vérifié sur les velux, communs aux deux plans : XE() / YE() convertissent un point du plan
d'étage en point du plan RDC, puis R() / P() du moteur commun donnent les coordonnées carte.
Les deux cartes se superposent donc au pixel près (escalier hélicoïdal au même endroit).

Le fond est la carte du RDC estompée (lancer rdc_map.py avant) : elle apparaît dans le vide
au-dessus de l'accueil, dans la trémie de l'escalier et à l'extérieur. Les faux-plafonds du RDC
vus d'en haut (WC, bureau du dirigeant) sont en blanc. La partie basse (autres bureaux, hors jeu)
est en damier sombre, comme les zones non jouables du RDC.
Sorties : etage_map.png (1x), etage_map_x2.png, etage_grille.png.
"""
import random
from pathlib import Path
from PIL import Image, ImageDraw

from rendu3d import *  # noqa: F401,F403  (moteur commun)
from rendu3d import C, set_img, render_walls, draw_queue, grille, bloque, export_jeu

OUT = Path(__file__).parent
random.seed(7)

K = 1.536 / CM_PX                      # px plan RDC par px plan étage


def XE(x):
    return 514 + (x - 116) * K


def YE(y):
    return 90 + (y - 13) * K


def E(x0, x1, y0, y1):
    return R(XE(x0), XE(x1), YE(y0), YE(y1))


def PE(x, y):
    return P(XE(x), YE(y))


# ======================= FOND : RDC ESTOMPÉ =======================
rdc = Image.open(OUT / "rdc_map.png").convert("RGB")
img = set_img(Image.blend(rdc, Image.new("RGB", rdc.size, (214, 222, 228)), 0.55))
d = C.d

# partie basse : autres bureaux à l'étage (accès par l'escalier droit du sas), hors carte.
# Même damier sombre que les zones non jouables du RDC ; la carte garde la taille du RDC.
HORS = [29, round(V(XE(935))), 610, round(V(1382)) - 1]
for y in range(HORS[1], HORS[3] + 1):
    for x in range(HORS[0], HORS[2] + 1):
        img.putpixel((x, y), (64, 64, 71) if (x // 8 + y // 8) % 2 == 0 else (58, 58, 64))

# ======================= SOLS : MOQUETTE BLEU-VERT =======================
floor = Image.new("L", (W, H), 0)
fd = ImageDraw.Draw(floor)
fd.rectangle(E(140, 727, 32, 600), fill=255)          # pôle structure, bureaux, repro, circulation
fd.rectangle(E(727, 921, 372, 460), fill=255)         # passerelle vers l'escalier
MOQ = (54, 120, 124)
carpet = Image.new("RGB", (W, H), MOQ)
cpx = carpet.load()
l, t, r, b = floor.getbbox()
for y in range(t, b):
    for x in range(l, r):
        q = random.random()
        if q < 0.06:
            cpx[x, y] = (49, 112, 116)
        elif q < 0.10:
            cpx[x, y] = (60, 128, 132)
        elif q < 0.104:
            cpx[x, y] = (150, 156, 158)       # rares petits pixels gris
img.paste(carpet, (0, 0), floor)

# lumière de la fenêtre de façade
light = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ld = ImageDraw.Draw(light)
l, t, r, b = E(116, 140, 83, 215)
y0 = b + FACE_H
ld.polygon([(l, y0), (r, y0), (r + 22, y0 + 120), (l + 22, y0 + 120)], fill=(255, 250, 225, 26))
ld.polygon([(l + 6, y0), (r - 6, y0), (r + 10, y0 + 60), (l + 18, y0 + 60)], fill=(255, 250, 225, 18))
img = set_img(Image.alpha_composite(img.convert("RGBA"), light).convert("RGB"))
d = C.d

# ======================= FAUX-PLAFONDS DU RDC (blancs) =======================
FP, FP_O = (246, 246, 242), (190, 188, 182)
r_wc = round(17 * CM_PX * PX_M / 100)
r_bd = round(18 * CM_PX * PX_M / 100)
d.rounded_rectangle(E(730, 792, 32, 237), r_wc, fill=FP, outline=FP_O, corners=(False, False, False, True))
d.rounded_rectangle(E(730, 792, 335, 371), r_bd, fill=FP, outline=FP_O, corners=(False, False, True, False))
d.rectangle(E(731, 800, 460, 590), fill=FP, outline=FP_O)

# escalier hélicoïdal : même dessin et même position qu'au RDC
helicoidal(*P(936, 381), 36 * CM_PX * .64)

# ======================= MURS =======================
mask = Image.new("L", (W, H), 0)
md = ImageDraw.Draw(mask)


def wall(x0, x1, y0, y1, min_px=6):
    l, t, r, b = E(x0, x1, y0, y1)
    if r - l + 1 < min_px:
        c = (l + r) / 2
        l, r = round(c - min_px / 2), round(c + min_px / 2) - 1
    if b - t + 1 < min_px:
        c = (t + b) / 2
        t, b = round(c - min_px / 2), round(c + min_px / 2) - 1
    md.rectangle([l, t, r, b], fill=255)


wall(116, 935, 13, 32)            # façade nord (droite de la carte)
wall(116, 140, 13, 600)           # façade jardin
wall(116, 150, 285, 322)          # pilier
wall(116, 480, 578, 600)          # façade sud
wall(480, 935, 590, 610)
wall(921, 935, 13, 610)           # mur côté boulevard (fin de l'étage)
wall(141, 160, 386, 391)          # bureaux 01 / 02 (porte du bureau 02 entre 160 et 217)
wall(217, 233, 386, 391)
wall(447, 545, 386, 391)
wall(338, 344, 388, 578)          # cloison bureau 02 / bureau 01
wall(543, 547, 447, 590)          # bureau 01 / repro (porte du bureau 01 entre 392 et 447)
wall(545, 618, 455, 460)          # repro (porte entre 618 et 672)
wall(672, 731, 455, 460)
wall(725, 731, 455, 590)

GLASS = []
for box, epais in [((116, 140, 83, 215), True), ((233, 447, 386, 391), False)]:
    l, t, r, b = E(*box)
    if r - l < 5:
        c = (l + r) // 2
        l, r = c - 2, c + 3
    md.rectangle([l, t, r, b], fill=0)
    GLASS.append((l, t, r, b, epais))
    bloque([l, t, r, b + FACE_H])                     # vitrage + sa face : infranchissables

render_walls(mask)
for l, t, r, b, epais in GLASS:
    if epais:                                   # fenêtre dans le mur de façade
        d.rectangle([l, t, r, b], fill=(214, 214, 210), outline=CAP_OUT)
        m = (t + b) // 2
        d.rectangle([l + 1, m - 2, r - 1, m + 2], fill=(200, 222, 230), outline=FRAME)
    else:                                       # cloison vitrée des bureaux
        d.rectangle([l, t, r, b], fill=(200, 222, 230), outline=FRAME)
    glass_face(l, r, b + 1)


# garde-corps vitrés autour du vide et de la trémie
def garde_corps(box, face=True):
    l, t, r, b = box
    if face:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ly = ImageDraw.Draw(lay)
        ly.rectangle([l, b + 1, r, b + FACE_H], fill=(186, 222, 236, 90))
        for xx in range(l + 6, r - 4, 24):
            ly.line([(xx, b + FACE_H - 4), (xx + 6, b + 3)], fill=(240, 250, 255, 160))
        C.img.paste(Image.alpha_composite(C.img.convert("RGBA"), lay).convert("RGB"))
        for xx in list(range(l, r, 48)) + [r]:
            C.d.line([(xx, b + 1), (xx, b + FACE_H)], fill=(110, 116, 122))       # potelets
        C.d.line([(l, b + FACE_H), (r, b + FACE_H)], fill=(120, 126, 132))
    C.d.rectangle([l, t, r, b], fill=(176, 182, 188), outline=(90, 96, 102))       # main courante
    C.d.line([(l + 1, t + 1), (r - 1, t + 1)], fill=(222, 226, 230))


garde_corps(E(727, 730, 32, 372))               # long du vide (face visible)
garde_corps(E(727, 921, 368, 372), face=False)  # passerelle, côté vide
garde_corps(E(731, 800, 460, 463), face=False)  # passerelle, côté faux-plafond

# ======================= MOBILIER =======================
GRIS, GRIS_F = (150, 154, 160), (120, 124, 130)


def white_low(box, h=10, deco=()):
    top = box3d(box, h, WHITE, WHITE_F, hi=(255, 255, 255))
    l, t, r, b = [round(v) for v in box]
    for yy in range(t + 30, b - 4, 30):           # modules / portes
        d.line([(l + 1, yy - h), (r - 1, yy - h)], fill=(226, 226, 222))
    for fn in deco:
        fn(*top)
    return top


def etagere_blanche(box, h=26):
    l, t, r, b = box3d(box, h, WHITE, WHITE_F, hi=(255, 255, 255))
    y = t + 3                                     # classeurs, dos vers la pièce
    while y < b - 3:
        hh = random.randint(3, 5)
        d.rectangle([r - 9, y, r - 2, min(y + hh, b - 3)],
                    fill=random.choice([(180, 50, 46), (50, 90, 150), (230, 180, 50), (60, 120, 70), (240, 240, 236)]),
                    outline=(60, 50, 50))
        y += hh + 1
    d.rectangle([l + 3, t + 4, r - 12, t + 14], fill=(236, 220, 190), outline=(140, 110, 70))   # boîte
    plant3d((l + r) // 2 - 4, b - 6, 6)


def desserte(box):
    l, t, r, b = [round(v) for v in box]
    for wx in (l + 3, r - 3):
        d.point((wx, b + 1), fill=(30, 30, 34))
    box3d(box, 14, GRIS, GRIS_F, hi=(176, 180, 186))
    for yy in (b - 10, b - 5):                    # tiroirs
        d.line([(l + 1, yy), (r - 1, yy)], fill=(96, 100, 106))
        d.line([((l + r) // 2 - 3, yy + 2), ((l + r) // 2 + 3, yy + 2)], fill=(200, 204, 210))
    papers((l + r) // 2, t - 8, 9, 11)


def traceur(box):
    l, t, r, b = [round(v) for v in box]
    bloque([l, t, r, b])
    for xx in (l + 4, r - 4):                     # pieds
        d.line([(xx, b - 10), (xx, b + 2)], fill=(40, 40, 44), width=2)
    tl, tt, tr, tb = box3d([l, t + 18, r, b - 12], 16, (210, 212, 216), (70, 72, 78), outline=(30, 30, 34))
    d.rectangle([tl + 3, tt + 3, tr - 3, tt + 9], fill=(240, 240, 236), outline=(150, 150, 150))   # rouleau
    d.rectangle([tr - 14, tb - 9, tr - 4, tb - 3], fill=(50, 54, 62), outline=(20, 20, 24))       # écran
    d.rectangle([tr - 12, tb - 8, tr - 6, tb - 5], fill=(110, 190, 230))
    d.rectangle([l + 8, b - 12, r - 8, b - 2], fill=(250, 250, 248), outline=(150, 150, 150))     # plan qui sort
    for xx in range(l + 12, r - 10, 6):
        d.line([(xx, b - 10), (xx, b - 4)], fill=(120, 150, 210))


def plieuse(box):
    l, t, r, b = box3d(box, 14, (226, 228, 230), (180, 184, 190), hi=(244, 246, 248))
    for yy in range(t + 6, b - 4, 10):
        d.line([(l + 4, yy), (r - 4, yy)], fill=(160, 164, 170))
    d.rectangle([l + 4, b - 12, r - 4, b - 4], fill=(250, 250, 248), outline=(150, 150, 150))
    d.point((r - 5, t + 4), fill=(90, 230, 110))


def decoupeuse(box):
    l, t, r, b = box3d(box, 10, (236, 236, 232), (190, 192, 194), hi=(250, 250, 248))
    d.rectangle([l + 3, t + 3, r - 8, b - 3], fill=(70, 130, 90), outline=(40, 80, 54))     # tapis de coupe
    for yy in range(t + 8, b - 3, 8):
        d.line([(l + 4, yy), (r - 9, yy)], fill=(96, 156, 116))
    d.rectangle([r - 7, t + 2, r - 3, b - 2], fill=(160, 164, 170), outline=(80, 84, 90))   # rail de coupe
    papers((l + r) // 2 - 4, (t + b) // 2, 12, 16)


# ---------------- pôle structure ----------------
DESKS = [((258, 352, 42, 170), True), ((258, 352, 170, 302), True),
         ((522, 614, 42, 170), True)]           # îlot de droite : décalé d'env. 80 cm
SEATS = [(237, 105, "+x"), (237, 237, "+x"), (370, 105, "-x"), (370, 237, "-x"),
         (499, 105, "+x"), (634, 105, "-x")]


def desk_with_stuff(box, double, seats_on):
    white_desk(E(*box), double)
    for (cx, cy, f, k) in seats_on:
        clutter(cx, cy, f, k)


desk_seats = {i: [] for i in range(len(DESKS))}
for k, (x, y, f) in enumerate(SEATS):
    cx, cy = PE(x, y)
    face_ = FACING[f]
    add(cy + 12, office_chair, cx, cy, face_)
    fx, fy = vec(face_)
    tx, ty = cx + 30 * fx, cy + 30 * fy
    for i, (box, _) in enumerate(DESKS):
        l, t, r, b = E(*box)
        if l <= tx <= r and t <= ty <= b:
            desk_seats[i].append((cx, cy, face_, k + 3))
    bx, by = cx - 22 * (-fy) + 4 * fx, cy - 22 * fx + 4 * fy
    add(by + 2, bin3d, bx, by)
for i, (box, dbl) in enumerate(DESKS):
    add(E(*box)[3], desk_with_stuff, box, dbl, desk_seats[i])

# meubles bas blancs le long de la façade nord (contre les bureaux)
LOW = [(141, 258, 58), (258, 352, 42), (352, 522, 58), (522, 614, 42), (614, 690, 58)]
DECO = {
    0: [lambda l, t, r, b: plant3d((l + r) // 2, t + 24, 8),
        lambda l, t, r, b: papers((l + r) // 2, t + 60, 12, 15),
        lambda l, t, r, b: mug((l + r) // 2 + 4, t + 96, MUGS[1])],
    2: [lambda l, t, r, b: [d.rectangle([l + 3, y, r - 3, y + 4], fill=c, outline=(40, 30, 30))
                            for y, c in zip(range(t + 10, t + 40, 5), [(50, 90, 150)] * 3 + [(180, 50, 46)] * 3)],
        lambda l, t, r, b: plan_roll((l + r) // 2, t + 70, horizontal=False),
        lambda l, t, r, b: plant3d((l + r) // 2, t + 130, 8),
        lambda l, t, r, b: papers((l + r) // 2, t + 155, 12, 14)],
    4: [lambda l, t, r, b: d.rectangle([l + 3, t + 8, r - 3, t + 30], fill=(60, 62, 68), outline=(20, 20, 24)),  # imprimante
        lambda l, t, r, b: d.rectangle([l + 6, t + 12, r - 6, t + 16], fill=(250, 250, 248)),
        lambda l, t, r, b: plant3d((l + r) // 2, t + 60, 8)],
}
for i, (x0, x1, y1) in enumerate(LOW):
    box = E(x0, x1, 32, y1)
    add(box[3], white_low, box, 10, DECO.get(i, ()))


# meuble bas chêne clair le long du garde-corps
def meuble_chene():
    l, t, r, b = oak3d(E(690, 725, 32, 372), h=10)
    cy = (t + b) // 2                          # le meuble est long dans le sens x de la carte
    plant3d(l + 22, cy + 6, 9)
    for i, x in enumerate(range(l + 48, l + 78, 5)):                       # classeurs debout
        d.rectangle([x, cy - 12, x + 4, cy + 4], fill=[(180, 50, 46), (50, 90, 150), (230, 180, 50)][i % 3],
                    outline=(40, 30, 30))
        d.line([(x + 1, cy - 9), (x + 3, cy - 9)], fill=(240, 240, 236))
    mug(l + 98, cy + 4, MUGS[3])
    papers(l + 130, cy + 1, 16, 14)
    x0, x1 = l + 160, l + 200                                                # maquette de portique
    d.rectangle([x0, cy - 2, x1, cy + 7], fill=(120, 126, 134), outline=(50, 56, 62))
    for xx in (x0 + 5, x1 - 5):
        d.line([(xx, cy + 2), (xx, cy - 18)], fill=(200, 70, 50), width=2)
    d.line([(x0 + 3, cy - 18), (x1 - 3, cy - 18)], fill=(200, 70, 50), width=3)
    d.line([(x0 + 5, cy - 6), (x0 + 14, cy - 17)], fill=(200, 70, 50))
    d.line([(x1 - 5, cy - 6), (x1 - 14, cy - 17)], fill=(200, 70, 50))
    plan_roll(l + 236, cy + 1, horizontal=True)
    papers(l + 272, cy, 12, 14)
    plant3d(r - 20, cy + 6, 8)


add(E(690, 725, 32, 372)[3], meuble_chene)
for (x, y) in [(165, 352), (700, 395)]:
    px_, py_ = PE(x, y)
    add(py_ + 4, plant3d, px_, py_, 10)

# ---------------- bureaux 01 et 02 ----------------
for (box, seat, k) in [((202, 333, 459, 507), (260, 532), 11), ((350, 480, 459, 507), (420, 532), 12)]:
    cx, cy = PE(*seat)
    add(cy + 12, office_chair, cx, cy, FACING["-y"])
    add(E(*box)[3], desk_with_stuff, box, False, [(cx, cy, FACING["-y"], k)])
    add(cy + 14, bin3d, cx - 6, cy + 24)
for box in [(142, 199, 555, 577), (482, 541, 562, 589)]:
    add(E(*box)[3], etagere_blanche, E(*box))
for box in [(306, 334, 538, 574), (347, 375, 538, 574)]:
    add(E(*box)[3], desserte, E(*box))
for (x, y) in [(152, 405), (358, 405)]:
    px_, py_ = PE(x, y)
    add(py_ + 4, plant3d, px_, py_, 9)

# ---------------- repro ----------------
add(E(546, 608, 462, 553)[3], traceur, E(546, 608, 462, 553))
add(E(686, 724, 465, 548)[3], plieuse, E(686, 724, 465, 548))
add(E(607, 725, 553, 587)[3], decoupeuse, E(607, 725, 553, 587))
x, y = PE(575, 575)
add(y + 2, bin3d, x, y, (60, 120, 200))

C.capture = True          # chaque objet devient aussi un calque de profondeur pour le jeu
draw_queue()

# ---------------- décor sur les faces de murs ----------------
yf = round(V(XE(128)))                                   # dans le mur de façade jardin
on_face(564, 578, yf, "clock")
on_face(348, 404, yf, "tableau")
on_face(80, 112, yf, "plan")
on_face(150, 180, yf, "frame")
on_face(100, 150, round(V(XE(341))), "board")            # cloison bureau 02 / 01, côté bureau 01
on_face(110, 160, round(V(XE(545))), "plan")             # côté repro
on_face(64, 100, round(V(XE(545))), "gantt")

img.save(OUT / "etage_map.png")
img.resize((W * 2, H * 2), Image.NEAREST).save(OUT / "etage_map_x2.png")

# ======================= IMAGE QUADRILLÉE =======================
ROOMS = [("JARDIN", (320, 100)), ("TERRASSE (RDC)", (326, 190)),
         ("PÔLE STRUCTURE", PE(430, 330)), ("BUREAU 02", PE(270, 420)), ("BUREAU 01", PE(445, 420)),
         ("REPRO", PE(640, 505)), ("VIDE", PE(860, 300)), ("PASSERELLE", PE(830, 416)),
         ("HORS CARTE", (320, 1560)), ("BOULEVARD", (320, 1990))]
grid = grille(img, ROOMS, OUT / "etage_grille.png")

# ======================= DONNÉES DU JEU =======================
import numpy as np                                                       # noqa: E402
interdit = np.asarray(floor) == 0                                        # vide, hors carte, extérieur
export_jeu("etage", interdit, (*P(936, 381), 36 * CM_PX * .64))
print("OK", img.size, grid.size)

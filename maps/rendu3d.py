"""Moteur de rendu commun des cartes (vue 3/4, pixel art généré par script).

Partagé par rdc_map.py et etage_map.py : conversion plan -> carte, murs blancs à face visible,
mobilier en volume, ombres, file de dessin triée par profondeur.
Le canevas courant est dans C (C.img, C.d) : appeler set_img() après chaque remplacement de l'image.
"""
import math
import random
from functools import partial
from PIL import Image, ImageDraw, ImageEnhance


PX_M = 64
CM_PX = 2.707            # cm par pixel du plan RDC d'origine (référence des deux niveaux)
W, H = 640, 2080         # 10 m x 32,5 m
FACE_H = 18              # hauteur apparente des murs (vue 3/4)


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



class C:
    img = None
    d = None
    mpx = None
    face = None
    mask = None
    obst = None          # masque des obstacles au sol (collisions du jeu)
    ref = None           # copie de l'image avant le dessin d'un objet (capture des calques)
    capture = False      # True : chaque objet de la file est aussi mémorisé comme calque
    sprites = []         # calques capturés : (clé de profondeur, x, y, image RGBA, volume)
    volumes = []         # pendant une capture : (haut d'empreinte, hauteur) des box3d dessinés
    points = {}          # points d'intérêt exportés pour le jeu (objets amovibles, actions)


def taille(w, h):
    """Change la taille des cartes (par défaut 640 x 2080) : à appeler avant tout dessin."""
    global W, H
    W, H = w, h


def set_img(im):
    C.img = im
    C.d = ImageDraw.Draw(im)
    return im


def bloque(box, shape="rect"):
    """Déclare un obstacle au sol (empreinte box) pour les collisions du jeu."""
    if C.obst is None:
        C.obst = Image.new("L", (W, H), 0)
    dr = ImageDraw.Draw(C.obst)
    box = [round(v) for v in box]
    if shape == "ellipse":
        dr.ellipse(box, fill=255)
    else:
        dr.rectangle(box, fill=255)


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
    reg = C.img.crop((l, t, r + 1, b + 1))
    C.img.paste(ImageEnhance.Brightness(reg).enhance(k), (l, t), m)
    if C.ref is not None:           # capture : l'ombre reste dans la carte, pas dans le calque
        reg = C.ref.crop((l, t, r + 1, b + 1))
        C.ref.paste(ImageEnhance.Brightness(reg).enhance(k), (l, t), m)


def darker(c, k=0.75):
    return tuple(int(v * k) for v in c)


def lighter(c, a=28):
    return tuple(min(255, v + a) for v in c)



CAP, CAP_HI, CAP_OUT = (236, 234, 228), (250, 249, 245), (96, 90, 82)
FACE_A, FACE_B, BASE, BASE_D, FACE_EDGE = (246, 244, 239), (226, 223, 215), (176, 166, 150), (120, 112, 100), (196, 192, 184)


def render_walls(mask, teintes=None):
    """Dessine dessus + faces des murs du masque sur C.img ; mémorise C.mpx / C.face.

    teintes : couleurs à remplacer (clés cap, cap_hi, cap_out, face_a, face_b, base, base_d,
    edge, arete) ; par défaut, murs blancs à plinthe du bureau.
    """
    g = globals()
    t_ = dict(cap=g["CAP"], cap_hi=g["CAP_HI"], cap_out=g["CAP_OUT"], face_a=g["FACE_A"], face_b=g["FACE_B"],
              base=g["BASE"], base_d=g["BASE_D"], edge=g["FACE_EDGE"], arete=(206, 202, 194))
    t_.update(teintes or {})
    CAP, CAP_HI, CAP_OUT, FACE_A, FACE_B, BASE, BASE_D, FACE_EDGE = (
        t_[k] for k in ("cap", "cap_hi", "cap_out", "face_a", "face_b", "base", "base_d", "edge"))
    C.mask = mask
    mpx = C.mpx = mask.load()
    ipx = C.img.load()
    face = C.face = [[False] * H for _ in range(W)]
    for x in range(W):
        for y in range(H - 1):
            if mpx[x, y] and not mpx[x, y + 1]:
                for k in range(1, FACE_H + 1):
                    yy = y + k
                    if yy >= H or mpx[x, yy]:
                        break
                    face[x][yy] = True
                    if k == 1:
                        c = t_["arete"]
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
    C.d.rectangle([l, y0, r, y0 + h - 1], fill=GLASS_C, outline=FRAME)
    for xx in range(l + 32, r - 4, 32):
        C.d.line([(xx, y0), (xx, y0 + h - 1)], fill=FRAME)
    for xx in range(l + 4, r - 6, 32):
        C.d.line([(xx, y0 + h - 4), (xx + 6, y0 + 3)], fill=GLASS_L)
    C.d.line([(l, y0 + h - 1), (r, y0 + h - 1)], fill=BASE_D)




Q = []          # file de dessin : (clé = bas de l'empreinte, ordre, fonction)


def add(key, fn, *a, **k):
    Q.append((key, len(Q), partial(fn, *a, **k)))


def draw_queue():
    for key, _, fn in sorted(Q, key=lambda q: (q[0], q[1])):
        capture(key, fn)
    Q.clear()


def capture(key, fn):
    """Dessine fn ; si C.capture, mémorise les pixels qu'il a modifiés (hors ombre) comme calque.

    Le jeu redessine ces calques par-dessus le personnage quand celui-ci est derrière l'objet
    (pieds plus haut à l'écran que la clé de profondeur).
    """
    if not C.capture:
        fn()
        return
    import numpy as np
    C.ref = C.img.copy()
    C.volumes = []
    fn()
    a, b = np.asarray(C.img), np.asarray(C.ref)
    C.ref = None
    diff = np.any(a != b, axis=2)
    if not diff.any():
        return
    ys, xs = np.nonzero(diff)
    l, t, r, b_ = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = np.dstack([a[t:b_, l:r], (diff[t:b_, l:r] * 255).astype(np.uint8)])
    vol = (min(v[0] for v in C.volumes), max(v[1] for v in C.volumes)) if C.volumes else None
    C.sprites.append((int(key), int(l), int(t), Image.fromarray(rgba, "RGBA"), vol))


OUTL = (64, 60, 56)
OAK, OAK_L, OAK_D, OAK_F = (220, 184, 128), (238, 210, 160), (182, 144, 92), (196, 156, 100)
WHITE, WHITE_F, WHITE_D = (246, 246, 242), (214, 214, 208), (168, 168, 162)
BLACK, BLACK_F, BLACK_L = (46, 46, 50), (30, 30, 34), (80, 80, 88)
GREEN, GREEN_L, GREEN_D = (44, 98, 64), (66, 128, 88), (28, 68, 42)


def box3d(box, h, top, front, outline=OUTL, hi=None, grain=None, sh=True):
    """Meuble parallélépipédique : empreinte box, hauteur h (px). Renvoie le dessus (l, t, r, b)."""
    l, t, r, b = [round(v) for v in box]
    bloque([l, t, r, b])
    if C.ref is not None:
        C.volumes.append((t, h))
    if sh:
        shadow("rect", [l + 3, t + 2, r + 4, b + 4])
    C.d.rectangle([l, b - h, r, b], fill=front, outline=outline)
    C.d.rectangle([l, t - h, r, b - h], fill=top, outline=outline)
    C.d.line([(l + 1, t - h + 1), (r - 1, t - h + 1)], fill=hi or lighter(top, 14))
    if grain:
        for yy in range(t - h + 4, b - h - 1, 5):
            x0 = random.randint(l + 2, max(l + 3, r - 14))
            C.d.line([(x0, yy), (min(r - 2, x0 + random.randint(6, 20)), yy)], fill=grain)
    return l, t - h, r, b - h


def oak3d(box, h=8, **k):
    return box3d(box, h, OAK, OAK_F, hi=OAK_L, grain=OAK_D, **k)


def white_desk(box, double=False, h=8):
    l, t, r, b = [round(v) for v in box]
    top = box3d(box, h, WHITE, WHITE_F, hi=(255, 255, 255))
    for xx in (r - 22, r - 2):                         # caisson à tiroirs (face avant)
        C.d.line([(xx, b - h + 1), (xx, b - 1)], fill=WHITE_D)
    C.d.line([(r - 21, b - h // 2), (r - 3, b - h // 2)], fill=WHITE_D)
    C.d.rectangle([r - 14, b - h + 2, r - 10, b - h + 3], fill=(130, 130, 128))
    if double:                                          # séparateur central
        mid = (t + b) // 2 - h
        C.d.rectangle([l + 4, mid - 6, r - 4, mid], fill=(196, 202, 210), outline=(110, 116, 124))
        C.d.line([(l + 5, mid - 5), (r - 5, mid - 5)], fill=(220, 226, 232))
    return top


def office_chair(cx, cy, facing, seat=(58, 60, 68), back=(44, 46, 52)):
    cx, cy = round(cx), round(cy)
    bloque([cx - 8, cy - 2, cx + 8, cy + 8], "ellipse")
    shadow("ellipse", [cx - 12, cy + 2, cx + 14, cy + 12])
    for (dx, dy) in [(-9, 8), (9, 8), (-5, 11), (5, 11), (0, 5)]:     # piètement étoile
        C.d.line([(cx, cy + 7), (cx + dx, cy + dy)], fill=(40, 40, 44), width=2)
        C.d.point((cx + dx, cy + dy + 1), fill=(20, 20, 22))
    C.d.line([(cx, cy + 1), (cx, cy + 7)], fill=(70, 72, 78), width=2)

    def backrest(box):
        C.d.rounded_rectangle(box, 4, fill=back, outline=(16, 16, 18))
        C.d.line([(box[0] + 3, box[1] + 2), (box[2] - 3, box[1] + 2)], fill=lighter(back, 30))

    def seat_():
        C.d.rounded_rectangle([cx - 11, cy - 7, cx + 11, cy + 3], 4, fill=seat, outline=(16, 16, 18))
        C.d.line([(cx - 8, cy - 6), (cx + 8, cy - 6)], fill=lighter(seat, 30))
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
    bloque([cx - 9, cy - 2, cx + 9, cy + 6])
    shadow("rect", [cx - 9, cy + 1, cx + 12, cy + 10])
    for dx in (-8, 7):
        C.d.line([(cx + dx, cy + 1), (cx + dx, cy + 8)], fill=dark, width=2)

    def seat_():
        C.d.rounded_rectangle([cx - 10, cy - 7, cx + 10, cy + 2], 2, fill=col, outline=darker(dark, .7))
        C.d.line([(cx - 8, cy - 6), (cx + 8, cy - 6)], fill=lighter(col, 26))
        C.d.rectangle([cx - 10, cy + 2, cx + 10, cy + 4], fill=dark)

    def back_(box):
        C.d.rounded_rectangle(box, 2, fill=col, outline=darker(dark, .7))
        for yy in range(box[1] + 3, box[3] - 1, 4):
            C.d.line([(box[0] + 2, yy), (box[2] - 2, yy)], fill=dark)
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
    bloque([cx - 18, cy - 10, cx + 16, cy + 12])
    shadow("ellipse", [cx - 18, cy + 2, cx + 22, cy + 18])
    for (fx, fy) in [(-14, 13), (14, 13)]:
        C.d.rectangle([cx + fx - 1, cy + fy - 2, cx + fx + 1, cy + fy + 2], fill=(70, 46, 26))
    # accoudoir arrière (nord)
    C.d.rounded_rectangle([cx - 16, cy - 22, cx + 16, cy - 8], 6, fill=CAMEL_D, outline=(80, 50, 24))
    C.d.line([(cx - 12, cy - 20), (cx + 12, cy - 20)], fill=CAMEL)
    # dossier (ouest)
    C.d.rounded_rectangle([cx - 20, cy - 26, cx - 6, cy + 10], 7, fill=CAMEL, outline=(80, 50, 24))
    C.d.line([(cx - 17, cy - 22), (cx - 17, cy + 4)], fill=CAMEL_L)
    for yy in range(cy - 18, cy + 6, 7):
        C.d.point((cx - 12, yy), fill=CAMEL_D)
    # assise
    C.d.rounded_rectangle([cx - 9, cy - 12, cx + 15, cy + 4], 5, fill=CAMEL_L, outline=(80, 50, 24))
    C.d.line([(cx - 5, cy - 10), (cx + 11, cy - 10)], fill=(232, 186, 124))
    # accoudoir avant (sud) + face avant capitonnée
    C.d.rounded_rectangle([cx - 16, cy - 2, cx + 16, cy + 12], 6, fill=CAMEL, outline=(80, 50, 24))
    C.d.line([(cx - 12, cy), (cx + 12, cy)], fill=CAMEL_L)
    for xx in range(cx - 10, cx + 12, 6):
        C.d.point((xx, cy + 7), fill=CAMEL_D)


def monitor3d(x, y, facing):
    """Écran en vue 3/4 ; (x, y) = pied de l'écran sur le plan de travail."""
    x, y = round(x), round(y)
    C.d.rectangle([x - 5, y - 1, x + 5, y + 2], fill=(60, 62, 68), outline=(24, 24, 28))
    if facing in ("up", "down"):
        C.d.rectangle([x - 1, y - 7, x + 1, y], fill=(70, 72, 78))
        if facing == "up":          # on voit l'écran
            C.d.rectangle([x - 15, y - 21, x + 15, y - 6], fill=(36, 38, 44), outline=(14, 14, 16))
            C.d.rectangle([x - 13, y - 19, x + 13, y - 9], fill=(58, 96, 136))
            C.d.line([(x - 11, y - 17), (x + 2, y - 17)], fill=(150, 196, 230))
            C.d.line([(x - 11, y - 14), (x + 7, y - 14)], fill=(110, 160, 200))
            C.d.line([(x - 11, y - 11), (x - 2, y - 11)], fill=(110, 160, 200))
            C.d.point((x + 11, y - 8), fill=(120, 230, 140))
        else:                       # on voit le dos de l'écran
            C.d.rectangle([x - 15, y - 21, x + 15, y - 6], fill=(196, 198, 204), outline=(70, 72, 78))
            C.d.rectangle([x - 6, y - 16, x + 6, y - 10], fill=(176, 178, 186), outline=(130, 132, 140))
            C.d.line([(x - 13, y - 19), (x + 13, y - 19)], fill=(220, 222, 228))
    else:                           # de profil
        sx = 1 if facing == "right" else -1
        C.d.line([(x, y - 7), (x, y)], fill=(70, 72, 78), width=2)
        C.d.rectangle([x + sx * 3 - 2, y - 22, x + sx * 3 + 1, y - 5], fill=(40, 42, 48), outline=(14, 14, 16))
        C.d.line([(x + sx * 3 - 1, y - 20), (x + sx * 3 - 1, y - 8)], fill=(90, 120, 150))


def keyboard(x, y, facing):
    x, y = round(x), round(y)
    if facing in ("up", "down"):
        C.d.rectangle([x - 9, y - 2, x + 9, y + 2], fill=(212, 214, 218), outline=(120, 122, 128))
        for xx in range(x - 7, x + 8, 3):
            C.d.point((xx, y), fill=(150, 152, 158))
    else:
        C.d.rectangle([x - 2, y - 9, x + 2, y + 9], fill=(212, 214, 218), outline=(120, 122, 128))
        for yy in range(y - 7, y + 8, 3):
            C.d.point((x, yy), fill=(150, 152, 158))


MUGS = [(200, 60, 50), (60, 110, 180), (240, 240, 236), (230, 170, 40), (70, 150, 90), (150, 90, 170)]
HELMETS = [(240, 200, 40), (245, 245, 240), (230, 110, 40), (60, 120, 200)]


def mug(x, y, col):
    x, y = round(x), round(y)
    C.d.rectangle([x - 3, y - 4, x + 3, y + 2], fill=col, outline=(50, 40, 40))
    C.d.ellipse([x - 3, y - 6, x + 3, y - 2], fill=lighter(col, 20), outline=(50, 40, 40))
    C.d.ellipse([x - 2, y - 5, x + 2, y - 3], fill=(70, 40, 24))
    C.d.line([(x + 4, y - 3), (x + 4, y)], fill=(50, 40, 40))


def papers(x, y, w=10, h=13):
    x, y = round(x), round(y)
    C.d.rectangle([x - w // 2 + 2, y - h // 2 + 1, x + w // 2 + 2, y + h // 2 + 1], fill=(225, 225, 220), outline=(150, 150, 150))
    C.d.rectangle([x - w // 2, y - h // 2, x + w // 2, y + h // 2], fill=(252, 252, 250), outline=(150, 150, 150))
    for yy in range(y - h // 2 + 3, y + h // 2 - 1, 3):
        C.d.line([(x - w // 2 + 2, yy), (x + w // 2 - 3, yy)], fill=(170, 170, 176))


def plan_roll(x, y, horizontal):
    x, y = round(x), round(y)
    if horizontal:
        C.d.rectangle([x - 14, y - 4, x + 14, y + 2], fill=(200, 220, 236), outline=(90, 110, 130))
        C.d.line([(x - 13, y - 2), (x + 13, y - 2)], fill=(236, 244, 250))
        C.d.ellipse([x + 11, y - 4, x + 16, y + 2], fill=(236, 244, 250), outline=(90, 110, 130))
    else:
        C.d.rectangle([x - 3, y - 14, x + 3, y + 14], fill=(200, 220, 236), outline=(90, 110, 130))
        C.d.line([(x - 1, y - 13), (x - 1, y + 13)], fill=(236, 244, 250))
        C.d.ellipse([x - 3, y + 11, x + 3, y + 17], fill=(236, 244, 250), outline=(90, 110, 130))


def helmet(x, y, col):
    x, y = round(x), round(y)
    C.d.ellipse([x - 9, y - 2, x + 9, y + 4], fill=darker(col, .72), outline=(40, 40, 40))       # visière
    C.d.chord([x - 7, y - 10, x + 7, y + 4], 180, 360, fill=col, outline=(40, 40, 40))
    C.d.line([(x, y - 9), (x, y - 3)], fill=lighter(col, 30))
    C.d.point((x - 3, y - 6), fill=(255, 255, 255))


def phone(x, y):
    x, y = round(x), round(y)
    C.d.rectangle([x - 5, y - 4, x + 5, y + 3], fill=(50, 52, 58), outline=(20, 20, 24))
    C.d.rectangle([x - 4, y - 6, x - 1, y - 2], fill=(84, 86, 94), outline=(20, 20, 24))
    C.d.point((x + 2, y - 1), fill=(120, 220, 120))


def mouse(x, y):
    x, y = round(x), round(y)
    C.d.ellipse([x - 2, y - 3, x + 2, y + 2], fill=(60, 62, 68), outline=(20, 20, 24))


def lamp(x, y):
    x, y = round(x), round(y)
    C.d.ellipse([x - 4, y - 2, x + 4, y + 2], fill=(40, 40, 44))
    C.d.line([(x, y), (x + 3, y - 14)], fill=(70, 70, 76), width=2)
    C.d.chord([x - 3, y - 22, x + 11, y - 10], 180, 360, fill=(250, 232, 160), outline=(110, 96, 50))


def bin3d(x, y, col=(120, 124, 130)):
    x, y = round(x), round(y)
    bloque([x - 6, y - 4, x + 6, y + 2], "ellipse")
    shadow("ellipse", [x - 5, y - 1, x + 9, y + 6])
    C.d.rectangle([x - 6, y - 9, x + 6, y + 2], fill=darker(col, .85), outline=(50, 50, 54))
    C.d.ellipse([x - 6, y - 12, x + 6, y - 6], fill=col, outline=(50, 50, 54))
    C.d.ellipse([x - 4, y - 11, x + 4, y - 7], fill=darker(col, .55))
    C.d.rectangle([x - 2, y - 10, x + 1, y - 9], fill=(240, 240, 236))


def plant3d(cx, cy, r=9):
    cx, cy = round(cx), round(cy)
    bloque([cx - 7, cy - 4, cx + 7, cy + 3], "ellipse")
    shadow("ellipse", [cx - 6, cy - 1, cx + 10, cy + 6])
    C.d.polygon([(cx - 6, cy - 8), (cx + 6, cy - 8), (cx + 5, cy + 3), (cx - 5, cy + 3)], fill=(176, 104, 62), outline=(96, 54, 30))
    C.d.rectangle([cx - 7, cy - 10, cx + 7, cy - 7], fill=(196, 124, 78), outline=(96, 54, 30))
    for k in range(9):
        a = k * 2 * math.pi / 9
        lx, ly = cx + r * .7 * math.cos(a), cy - 16 + r * .6 * math.sin(a)
        C.d.ellipse([lx - 5, ly - 4, lx + 5, ly + 4], fill=(64, 138, 70), outline=(34, 84, 42))
    C.d.ellipse([cx - 4, cy - 20, cx + 4, cy - 13], fill=(96, 172, 92), outline=(40, 96, 48))


def shelf3d(box, h=24, along="x"):
    """Rayonnage métallique chargé d'archives (dessus + face avant garnie)."""
    l, t, r, b = [round(v) for v in box]
    bloque([l, t, r, b])
    shadow("rect", [l + 3, t + 2, r + 4, b + 4])
    cols = [(196, 170, 120), (180, 150, 104), (90, 120, 170), (210, 200, 180), (160, 70, 60)]
    C.d.rectangle([l, b - h, r, b], fill=(110, 114, 120), outline=(50, 52, 58))
    for yy in range(b - h + 2, b - 2, 7):                           # étagères + boîtes vues de face
        x = l + 2
        while x < r - 3:
            w = random.randint(4, 7)
            C.d.rectangle([x, yy, min(x + w, r - 2), yy + 5], fill=random.choice(cols), outline=(70, 60, 50))
            x += w + 1
        C.d.line([(l + 1, yy + 6), (r - 1, yy + 6)], fill=(150, 154, 160))
    C.d.rectangle([l, t - h, r, b - h], fill=(150, 154, 160), outline=(50, 52, 58))   # dessus
    if along == "x":
        x = l + 2
        while x < r - 3:
            w = random.randint(4, 7)
            C.d.rectangle([x, t - h + 2, min(x + w, r - 2), b - h - 2], fill=random.choice(cols), outline=(70, 60, 50))
            x += w + 1
    else:
        y = t - h + 2
        while y < b - h - 3:
            hh = random.randint(4, 7)
            C.d.rectangle([l + 2, y, r - 2, min(y + hh, b - h - 2)], fill=random.choice(cols), outline=(70, 60, 50))
            y += hh + 1


def table_round(cx, cy, r, h=8, top=OAK, side=OAK_F):
    cx, cy = round(cx), round(cy)
    bloque([cx - r, cy - r, cx + r, cy + r], "ellipse")
    shadow("ellipse", [cx - r + 4, cy - r + 6, cx + r + 6, cy + r + 8])
    C.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=side, outline=OUTL)
    C.d.ellipse([cx - r, cy - r - h, cx + r, cy + r - h], fill=top, outline=OUTL)
    C.d.arc([cx - r + 3, cy - r - h + 3, cx + r - 3, cy + r - h - 3], 200, 290, fill=OAK_L, width=2)
    for k in range(max(2, r // 6)):
        yy = cy - h - r + 8 + k * 9
        half = math.sqrt(max(0, r ** 2 - (yy - cy + h) ** 2)) - 6
        if half > 8:
            x0 = cx - half + random.uniform(0, half)
            C.d.line([(x0, yy), (min(cx + half, x0 + random.uniform(10, 26)), yy)], fill=OAK_D)


def clutter(cx, cy, facing, k, reach=30, dh=8, chantier=True, tasse=None):
    """Matériel d'un poste de travail ; (cx, cy) = chaise, l'utilisateur regarde 'facing'.

    tasse : si un nom est donné, la tasse n'est pas dessinée dans la carte : c'est un objet
    amovible du jeu, exporté comme point d'intérêt (position, couleur, hauteur du plan).
    """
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
    if tasse:
        x, y = at(-19, -1)
        C.points[tasse] = {"x": round(x), "y": round(y), "sol": round(y + dh), "couleur": k % len(MUGS)}
    else:
        mug(*at(-19, -1), MUGS[k % len(MUGS)])
    monitor3d(*at(0, 8), facing)



def face_bottom(x, y_in_wall):
    y = y_in_wall
    while y < H - 1 and C.mpx[x, y]:
        y += 1
    while y < H - 1 and C.face[x][y]:
        y += 1
    return y



def face_top(x, y_in_wall):
    y = y_in_wall
    while y < H - 1 and C.mpx[x, y]:
        y += 1
    return y


def on_face(x0, x1, y_in_wall, kind):
    y = face_top((x0 + x1) // 2, y_in_wall) + 3
    if kind == "gantt":
        C.d.rectangle([x0, y, x1, y + 10], fill=(250, 250, 246), outline=(90, 90, 90))
        for i, c in enumerate([(200, 70, 60), (60, 120, 200), (240, 180, 40), (90, 160, 90)]):
            a = x0 + 4 + i * 9
            C.d.line([(a, y + 2 + i * 2), (a + 16, y + 2 + i * 2)], fill=c, width=1)
    elif kind == "plan":
        C.d.rectangle([x0, y, x1, y + 10], fill=(236, 242, 250), outline=(90, 100, 120))
        C.d.rectangle([x0 + 3, y + 2, x1 - 3, y + 8], outline=(70, 110, 190))
        C.d.line([(x0 + 3, y + 5), (x1 - 3, y + 5)], fill=(70, 110, 190))
        C.d.point((x0 + 1, y + 1), fill=(220, 40, 40))
    elif kind == "clock":
        c = (x0 + x1) // 2
        C.d.ellipse([c - 5, y, c + 5, y + 10], fill=(250, 250, 248), outline=(40, 40, 40))
        C.d.line([(c, y + 5), (c, y + 2)], fill=(20, 20, 20))
        C.d.line([(c, y + 5), (c + 3, y + 5)], fill=(20, 20, 20))
    elif kind == "board":
        C.d.rectangle([x0, y, x1, y + 10], fill=(196, 150, 100), outline=(110, 80, 50))
        for i in range(5):
            C.d.rectangle([x0 + 3 + i * 12, y + 2 + (i % 2) * 2, x0 + 10 + i * 12, y + 6 + (i % 2) * 2],
                        fill=[(250, 240, 140), (250, 250, 248), (160, 220, 240), (250, 190, 200), (250, 250, 248)][i])
    elif kind == "frame":
        C.d.rectangle([x0, y, x1, y + 10], fill=(90, 70, 50), outline=(50, 36, 24))
        C.d.rectangle([x0 + 2, y + 2, x1 - 2, y + 8], fill=(120, 170, 200))
        C.d.polygon([(x0 + 3, y + 8), (x0 + 9, y + 3), (x1 - 3, y + 8)], fill=(90, 140, 90))
    elif kind == "pegboard":
        C.d.rectangle([x0, y, x1, y + 10], fill=(190, 160, 120), outline=(110, 84, 56))
        for xx in range(x0 + 4, x1 - 2, 9):
            C.d.line([(xx, y + 2), (xx + 2, y + 8)], fill=random.choice([(200, 40, 40), (40, 40, 44), (220, 180, 40)]), width=2)
    elif kind == "mirror":
        C.d.rectangle([x0, y - 1, x1, y + 8], fill=(190, 220, 232), outline=(120, 130, 136))
        C.d.line([(x0 + 3, y + 6), (x0 + 8, y + 1)], fill=(250, 250, 255))
    elif kind == "tableau":          # tableau blanc : poutre bi-appuyée + diagramme des moments
        C.d.rectangle([x0, y - 1, x1, y + 10], fill=(252, 252, 252), outline=(140, 140, 140))
        a, b = x0 + 5, x1 - 5
        C.d.line([(a, y + 2), (b, y + 2)], fill=(30, 30, 30))
        for xs in (a, b):
            C.d.polygon([(xs, y + 3), (xs - 2, y + 5), (xs + 2, y + 5)], outline=(30, 30, 30))
        pts = [(a + (b - a) * t / 10, y + 3 + 4 * math.sin(math.pi * t / 10)) for t in range(11)]
        C.d.line(pts, fill=(210, 40, 40))
        C.d.line([(x1 - 14, y + 8), (x1 - 6, y + 8)], fill=(40, 80, 200))
        C.d.line([(x0 + 2, y + 10), (x1 - 2, y + 10)], fill=(170, 170, 170))



def helicoidal(cx, cy, rs):
    """Escalier hélicoïdal vu de dessus (même dessin au RDC et à l'étage)."""
    cx, cy, rs = round(cx), round(cy), round(rs)
    shadow("ellipse", [cx - rs + 3, cy - rs + 4, cx + rs + 5, cy + rs + 7])
    C.d.ellipse([cx - rs, cy - rs, cx + rs, cy + rs], fill=(150, 150, 154), outline=(40, 40, 44), width=2)
    for k in range(14):
        a, a2 = k * 2 * math.pi / 14, (k + 1) * 2 * math.pi / 14
        s = 120 + k * 7
        C.d.pieslice([cx - rs + 2, cy - rs + 2, cx + rs - 2, cy + rs - 2], math.degrees(a), math.degrees(a2),
                   fill=(s, s, s + 6), outline=(70, 70, 76))
    C.d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=(60, 60, 66), outline=(30, 30, 34))
    C.d.arc([cx - rs - 1, cy - rs - 1, cx + rs + 1, cy + rs + 1], 20, 340, fill=(120, 80, 50), width=3)


def grille(img, rooms, path):
    """Image agrandie x2 avec quadrillage 1 m numéroté « ligne.colonne » et noms des pièces."""
    from PIL import ImageFont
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
    for name, (x, y) in rooms:
        gd.text((M + x * S, M + y * S), name, fill=(255, 255, 255), font=font, anchor="mm",
                stroke_width=3, stroke_fill=(20, 20, 60))
    grid.save(path)
    return grid


# ======================= EXPORT POUR LE JEU =======================
TASSE_W, TASSE_H, TASSE_X, TASSE_Y = 12, 12, 6, 8      # vignette d'une tasse, point d'ancrage


def export_tasses(out):
    """Planche des tasses (une par couleur de MUGS), pour les objets amovibles du jeu."""
    out.mkdir(parents=True, exist_ok=True)
    garde = C.img, C.d
    set_img(Image.new("RGBA", (TASSE_W * len(MUGS), TASSE_H), (0, 0, 0, 0)))
    for i, col in enumerate(MUGS):
        mug(i * TASSE_W + TASSE_X, TASSE_Y, col)
    C.img.save(out / "tasses.png")
    C.img, C.d = garde
CASE = 4                 # taille d'une case de collision (px) = 6,25 cm
BANDE = 4                # hauteur des bandes de profondeur des meubles en volume (px)


def export_jeu(nom, interdit, escalier, depart=None):
    """Écrit les données du jeu pour un niveau, dans ../jeu/donnees/ :

    - <nom>_objets.png : atlas des calques d'objets capturés (C.sprites) ;
    - <nom>.js : grille de collision (cases de CASE px, bloquée si au moins la moitié de ses
      pixels l'est), position des calques et de leur clé de profondeur, escalier, départ ;
    - <nom>_collisions.png : contrôle visuel (zones bloquées en rouge sur la carte).
    interdit : tableau booléen (H, W) des zones non praticables propres au niveau
    (extérieur hors jeu, vide, porte fermée...). S'y ajoutent murs, faces de murs et obstacles.
    escalier : (cx, cy, r) du disque de l'escalier hélicoïdal (zone de changement de niveau), ou None.
    """
    import base64
    import json
    import numpy as np
    from pathlib import Path
    out = Path(__file__).parent.parent / "jeu" / "donnees"
    out.mkdir(parents=True, exist_ok=True)
    if nom == "rdc":
        export_tasses(out)

    bloc = np.asarray(C.mask) > 0
    bloc |= np.array(C.face, dtype=bool).T
    if C.obst is not None:
        bloc |= np.asarray(C.obst) > 0
    bloc |= interdit
    if escalier:                                              # l'escalier reste praticable
        cx, cy, r = escalier
        yy, xx = np.mgrid[0:H, 0:W]
        bloc &= ~((xx - cx) ** 2 + (yy - cy) ** 2 <= (r - 2) ** 2)
        bloc[round(cy - 22):round(cy + 22), round(cx):round(cx + r + 10)] = False   # palier (est)

    nc, nl = W // CASE, H // CASE
    grille_ = bloc.reshape(nl, CASE, nc, CASE).mean(axis=(1, 3)) >= 0.5
    octets = np.packbits(grille_.ravel())

    # atlas : rangement par étagères, du plus haut au plus bas
    sprites = sorted(C.sprites, key=lambda s: -s[3].height)
    AW, x, y, hl, pos = 1024, 0, 0, 0, []
    for s in sprites:
        w, h = s[3].size
        if x + w > AW:
            x, y, hl = 0, y + hl + 1, 0
        pos.append((x, y))
        x, hl = x + w + 1, max(hl, h)
    atlas = Image.new("RGBA", (AW, y + hl), (0, 0, 0, 0))
    objets = []
    for s, (ax, ay) in zip(sprites, pos):
        atlas.paste(s[3], (ax, ay))
        cle, x0, y0, im, vol = s
        if vol is None:
            objets.append([cle, x0, y0, im.width, im.height, ax, ay])
            continue
        # meuble en volume : découpé en bandes de BANDE lignes ; une ligne d'écran y du dessus
        # correspond au sol en y + hauteur. Profondeur d'une bande = sol de sa dernière ligne,
        # bornée par le haut de l'empreinte (rien n'est derrière le meuble) et la clé (bas).
        haut_emp, hauteur = vol
        alpha = np.asarray(im.getchannel("A"))
        for dy in range(0, im.height, BANDE):
            hb = min(BANDE, im.height - dy)
            if not alpha[dy:dy + hb].any():
                continue
            prof = min(cle, max(haut_emp, y0 + dy + hb - 1 + hauteur))
            objets.append([int(prof), x0, y0 + dy, im.width, hb, ax, ay + dy])
    objets.sort()
    atlas.save(out / f"{nom}_objets.png")

    data = {"largeur": W, "hauteur": H, "case": CASE, "colonnes": nc, "lignes": nl,
            "collisions": base64.b64encode(octets.tobytes()).decode(),
            "objets": objets, "escalier": {"x": round(cx), "y": round(cy), "r": round(r)} if escalier else None}
    if depart:
        data["depart"] = {"x": depart[0], "y": depart[1]}
    if C.points:
        data["points"] = C.points
    (out / f"{nom}.js").write_text(
        "// Généré par maps/" + nom + "_map.py (export_jeu de rendu3d.py) : ne pas modifier à la main.\n"
        f"window.NIVEAUX = window.NIVEAUX || {{}};\nwindow.NIVEAUX.{nom} = {json.dumps(data, separators=(',', ':'))};\n")

    ctrl = C.img.convert("RGBA")
    rouge = np.zeros((H, W, 4), np.uint8)
    big = np.kron(grille_, np.ones((CASE, CASE), bool))
    rouge[big] = (255, 0, 0, 110)
    ctrl.alpha_composite(Image.fromarray(rouge, "RGBA"))
    if escalier:
        ImageDraw.Draw(ctrl).ellipse([cx - r, cy - r, cx + r, cy + r], outline=(0, 120, 255, 255), width=2)
    ctrl.convert("RGB").save(out / f"{nom}_collisions.png")
    return grille_

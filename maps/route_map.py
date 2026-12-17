"""Cartes du niveau 7 (Alexandre K, « Un travail d'équipe ») : la route en 2CV et l'arrivée au Rosais.

1. route_map.png : rue à sens unique (2 voies) qui défile verticalement pendant le mini-jeu ;
   bande de 640 x 4096 (10 x 64 m) qui se répète sans raccord visible (le haut suit le bas).
   4 tronçons de 1024 px : centre-ville, carrefour à feux, pavillons, travaux de voirie.
   Colonnes : immeubles 0..79 | trottoir 80..143 | chaussée 144..495 (2 voies, tirets au milieu)
   | trottoir 496..559 | immeubles 560..639. Trottoirs praticables (on y roule) ; immeubles,
   décor et zone de travaux = obstacles (CA -2 au choc).
2. arrivee_map.png : fin de la rue en impasse, clôture de chantier ouverte, cour de chantier
   accidentée et façade de la résidence (échafaudage, menuiseries manquantes), base vie, benne,
   matériaux des lots. Le bas de cette carte se raccorde au haut de la bande de la route
   (on la pose juste au-dessus de la ligne 0 de la bande à la fin du mini-jeu).

Même moteur et même échelle que le bureau (rendu3d.py, 64 px/m, vue 3/4).
Points exportés (C.points) : route : "voies" (axes des voies), "travaux" (zone fermée) ;
arrivée : "arret" (2CV garée), "porte" (entrée de la résidence, Alexandre K y disparaît),
"trottinette" (trajet de Guillaume vers la sortie), "chutes" (2 bosses où il tombe).
Sorties : route_map.png, route_map_x2.png, route_troncons.png (4 tronçons côte à côte),
arrivee_map.png, arrivee_map_x2.png, arrivee_grille.png ; données jeu/donnees/route.js et arrivee.js.
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw

import rendu3d
from rendu3d import C, set_img, bloque, shadow, add, draw_queue, box3d, darker, lighter, grille

OUT = Path(__file__).parent
W = 640
XG, XD = 80, 560            # limites des immeubles (gauche : x < XG ; droite : x >= XD)
CH0, CH1 = 144, 495         # chaussée
XM = 320                    # axe (tirets)
PAS_TIRET = 128             # période des tirets (48 px peints)
TROT, TROT_J = (176, 172, 164), (162, 158, 150)     # comme le trottoir du bureau
BORD, BORD_D = (200, 198, 192), (120, 118, 112)
ASPH, ASPH_P = (70, 72, 76), (82, 84, 88)
BLANC = (236, 236, 230)


def reset(w, h):
    rendu3d.taille(w, h)
    C.obst = None
    C.mask = Image.new("L", (w, h), 0)      # pas de murs : seulement les obstacles et les zones interdites
    C.face = None
    C.sprites, C.points, C.capture = [], {}, False
    rendu3d.Q.clear()
    return set_img(Image.new("RGB", (w, h), ASPH))


# ======================= POLICE 3x5 (panneaux) =======================
CH = {"A": "010101111101101", "E": "111100110100111", "L": "100100100100111", "R": "110101110101101",
      "O": "111101101101111", "S": "111100111001111", "I": "111010010010111", "T": "111010010010010",
      "P": "110101110100100", "C": "111100100100111", "N": "101111111111101", "U": "101101101101111",
      "V": "101101101101010", "X": "101101010101101", "B": "110101110101110", "D": "110101101101110",
      "G": "111100101101111", "H": "101101111101101", "M": "101111111101101", " ": "000000000000000",
      "0": "111101101101111", "1": "010110010010111", "2": "110001010100111", "8": "111101111101111"}


def texte35(x, y, s, col):
    for i, ch in enumerate(s):
        for j in range(5):
            for ii in range(3):
                if CH[ch][j * 3 + ii] == "1":
                    C.d.point((x + i * 4 + ii, y + j), fill=col)


# ======================= SOL DE LA RUE (périodique) =======================
def rue(y0, y1, rnd, phase=0, bandes=True):
    """Trottoirs, bordures, chaussée, tirets entre y0 et y1 (inclus). phase : décalage des tirets."""
    d = C.d
    d.rectangle([CH0, y0, CH1, y1], fill=ASPH)
    for _ in range((y1 - y0) * 2):
        C.d.point((rnd.randint(CH0, CH1), rnd.randint(y0, y1)), rnd.choice([ASPH_P, (62, 64, 68)]))
    for x0 in (XG, CH1 + 1):
        d.rectangle([x0, y0, x0 + 63, y1], fill=TROT)
        for x in range(x0, x0 + 64, 32):
            d.line([(x, y0), (x, y1)], fill=TROT_J)
        for y in range(y0 - (y0 - phase) % 32, y1 + 1, 32):
            d.line([(x0, y), (x0 + 63, y)], fill=TROT_J)
    for xb in (CH0 - 4, CH1 + 1):                                      # bordures de trottoir
        d.rectangle([xb, y0, xb + 3, y1], fill=BORD)
        d.line([(xb + (3 if xb < XM else 0), y0), (xb + (3 if xb < XM else 0), y1)], fill=BORD_D)
    if bandes:
        for y in range(y0 - (y0 - phase) % PAS_TIRET, y1 + 1, PAS_TIRET):
            if min(y + 47, y1) >= max(y, y0):
                d.rectangle([XM - 2, max(y, y0), XM + 1, min(y + 47, y1)], fill=BLANC)


def avaloir(x, y):
    """Grille d'avaloir le long de la bordure."""
    C.d.rectangle([x, y, x + 9, y + 21], fill=(52, 52, 56), outline=(40, 40, 44))
    for yy in range(y + 3, y + 20, 3):
        C.d.line([(x + 2, yy), (x + 7, yy)], fill=(96, 96, 100))


def tampon(x, y):
    """Tampon de regard (fonte) sur la chaussée."""
    C.d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(60, 60, 62), outline=(44, 44, 46))
    for k in range(-6, 7, 3):
        C.d.line([(x - 6, y + k), (x + 6, y + k)], fill=(84, 84, 88))


def rapiecage(box):
    l, t, r, b = box
    C.d.rectangle(box, fill=(58, 60, 64), outline=(50, 52, 56))
    C.d.line([(l + 2, t + 2), (r - 2, t + 2)], fill=(66, 68, 72))


def tache_huile(x, y, rnd):
    for _ in range(3):
        dx, dy, r = rnd.randint(-5, 5), rnd.randint(-8, 8), rnd.randint(3, 7)
        C.d.ellipse([x + dx - r, y + dy - r * 1.4, x + dx + r, y + dy + r * 1.4], fill=(62, 62, 68))


def passage_pieton(y0, y1):
    """Bandes blanches parallèles à la rue (passage piéton traversant la chaussée)."""
    for x in range(CH0 + 8, CH1 - 20, 48):
        C.d.rectangle([x, y0, x + 27, y1], fill=BLANC)
        C.d.line([(x, y1), (x + 27, y1)], fill=(206, 206, 200))


# ======================= DÉCOR DES BANDES (vue 3/4) =======================
TOITS = {
    "tuile": ((184, 94, 62), (156, 72, 46), (206, 120, 84), (110, 50, 34)),
    "ardoise": ((84, 92, 108), (66, 72, 86), (112, 120, 136), (44, 48, 58)),
    "zinc": ((150, 158, 166), (128, 136, 144), (178, 186, 192), (88, 94, 102)),
}
FACADES = [((232, 222, 200), (196, 186, 164)), ((240, 238, 230), (204, 202, 194)),
           ((214, 200, 176), (180, 166, 142)), ((226, 206, 186), (190, 170, 150))]


def fenetre(x, y, w=8, h=9, volets=None):
    d = C.d
    if volets:
        d.rectangle([x - 3, y, x - 1, y + h], fill=volets, outline=darker(volets, .7))
        d.rectangle([x + w + 1, y, x + w + 3, y + h], fill=volets, outline=darker(volets, .7))
    d.rectangle([x, y, x + w, y + h], fill=(78, 98, 118), outline=(250, 250, 246))
    d.line([(x + 1, y + h - 2), (x + w - 2, y + 1)], fill=(140, 170, 190))


def immeuble(box, h, toit, facade, rnd, pente="rue", lucarnes=0, cote="g", boutique=None):
    """Bâtiment en bande : empreinte box (sol), hauteur apparente h, toit à deux pans ou terrasse.

    pente : "rue" (faîtage parallèle à la rue, nord-sud) ou "terrasse". cote : "g" ou "d" (côté rue
    à droite pour la bande de gauche). La façade sud (hauteur h) n'est visible que si le voisin au
    sud est plus bas (il est dessiné après, par-dessus).
    """
    l, t, r, b = [round(v) for v in box]
    d = C.d
    bloque([l, t, r, b])
    fa, fa_d = facade
    # façade sud
    d.rectangle([l, b - h, r, b], fill=fa, outline=darker(fa, .6))
    d.line([(l + 1, b - 1), (r - 1, b - 1)], fill=fa_d)
    d.rectangle([l + 1, b - 4, r - 1, b - 1], fill=fa_d)                              # soubassement
    etages = max(1, (h - 6) // 18)
    volets = rnd.choice([None, (70, 110, 150), (90, 130, 96), (236, 236, 232), None])
    for k in range(etages):
        yy = b - 18 - k * 18
        for xx in range(l + 8, r - 10, 18):
            if boutique and k == 0:
                continue
            fenetre(xx, yy, volets=volets)
    if boutique:                                                                       # vitrine + store
        col = boutique
        d.rectangle([l + 6, b - 17, r - 6, b - 4], fill=(120, 160, 180), outline=(60, 60, 66))
        for xx in range(l + 6, r - 6, 6):
            d.line([(xx, b - 22), (xx, b - 18)], fill=col if (xx // 6) % 2 else (246, 246, 240))
        d.line([(l + 5, b - 18), (r - 5, b - 18)], fill=darker(col, .6))
    # toit (empreinte décalée de h vers le haut)
    tt, bb = t - h, b - h
    if pente == "terrasse":
        d.rectangle([l, tt, r, bb], fill=(150, 146, 136), outline=(100, 98, 92))
        d.rectangle([l + 3, tt + 3, r - 3, bb - 3], outline=(186, 182, 172))               # acrotère
        for _ in range((r - l) * (bb - tt) // 40):
            C.d.point((rnd.randint(l + 5, r - 5), rnd.randint(tt + 5, bb - 5)),
                           rnd.choice([(136, 132, 124), (164, 160, 150)]))
        for _ in range(max(1, (bb - tt) // 90)):                                           # édicules, VMC
            ex, ey = rnd.randint(l + 10, r - 30), rnd.randint(tt + 10, bb - 30)
            C.d.rectangle([ex, ey - 6, ex + 18, ey + 14], fill=(200, 198, 192), outline=(110, 108, 104))
            C.d.rectangle([ex, ey + 14, ex + 18, ey + 20], fill=(168, 166, 160), outline=(110, 108, 104))
        return
    base, sombre, clair, trait = TOITS[toit]
    mid = (l + r) // 2
    d.rectangle([l, tt, mid, bb], fill=clair)
    d.rectangle([mid + 1, tt, r, bb], fill=sombre)
    for y in range(tt + 4, bb, 5):                                                     # rangs de tuiles
        d.line([(l + 1, y), (mid - 1, y)], fill=base)
        d.line([(mid + 2, y), (r - 1, y)], fill=darker(sombre, .9))
        off = (y // 5) % 2 * 3
        for x in range(l + 2 + off, mid - 1, 6):
            d.point((x, y - 1), fill=base)
    d.line([(mid, tt), (mid, bb)], fill=lighter(clair, 20))                           # faîtage
    d.line([(mid + 1, tt), (mid + 1, bb)], fill=trait)
    d.rectangle([l, tt, r, bb], outline=trait)
    d.line([(l, bb), (r, bb)], fill=trait)
    # lucarnes / velux côté rue
    for _ in range(lucarnes):
        ly = rnd.randint(tt + 12, bb - 22)
        if cote == "g":
            lx = rnd.randint(mid + 6, r - 16)
        else:
            lx = rnd.randint(l + 6, mid - 16)
        d.rectangle([lx, ly, lx + 10, ly + 12], fill=(120, 140, 160), outline=trait)
        d.line([(lx + 2, ly + 9), (lx + 8, ly + 3)], fill=(200, 220, 232))
    if rnd.random() < .6:                                                              # cheminée
        cx, cy = rnd.randint(l + 8, r - 18), rnd.randint(tt + 8, bb - 24)
        d.rectangle([cx, cy - 10, cx + 9, cy + 6], fill=(196, 170, 140), outline=(110, 90, 70))
        d.rectangle([cx, cy - 10, cx + 9, cy - 6], fill=(150, 126, 100), outline=(110, 90, 70))


def haie(box, rnd, h=10):
    l, t, r, b = [round(v) for v in box]
    bloque([l, t, r, b])
    shadow("rect", [l + 2, t + 2, r + 4, b + 4])
    C.d.rectangle([l, b - h, r, b], fill=(40, 92, 48), outline=(26, 60, 32))
    C.d.rectangle([l, t - h, r, b - h], fill=(58, 118, 62), outline=(28, 66, 34))
    for _ in range((r - l) * (b - t) // 10):
        C.d.point((rnd.randint(l + 1, r - 1), rnd.randint(t - h + 1, b - h - 1)),
                       rnd.choice([(84, 150, 80), (46, 100, 52)]))


def jardin(box, rnd):
    l, t, r, b = [round(v) for v in box]
    C.d.rectangle([l, t, r, b], fill=(92, 140, 70))
    for _ in range((r - l) * (b - t) // 8):
        C.d.point((rnd.randint(l, r), rnd.randint(t, b)), rnd.choice([(80, 128, 60), (108, 156, 80), (72, 118, 56)]))
    bloque([l, t, r, b])


def cour(box, rnd):
    """Cour en gravier ou pavés (sol, bloquée : hors de la rue)."""
    l, t, r, b = [round(v) for v in box]
    C.d.rectangle([l, t, r, b], fill=(184, 176, 160))
    for _ in range((r - l) * (b - t) // 6):
        C.d.point((rnd.randint(l, r), rnd.randint(t, b)), rnd.choice([(204, 196, 180), (160, 152, 136)]))
    bloque([l, t, r, b])


def arbre(cx, cy, r, rnd, col=(56, 118, 60)):
    bloque([cx - 4, cy - 2, cx + 4, cy + 4])
    shadow("ellipse", [cx - r + 6, cy - r + 10, cx + r + 8, cy + 6])
    C.d.rectangle([cx - 2, cy - 14, cx + 2, cy + 2], fill=(110, 80, 52), outline=(70, 50, 30))
    C.d.ellipse([cx - r, cy - 14 - 2 * r, cx + r, cy - 14], fill=col, outline=(28, 66, 34))
    for _ in range(r * 3):
        a, rr = rnd.random() * 6.28, rnd.random() * r * .8
        C.d.point((int(cx + rr * math.cos(a)), int(cy - 14 - r + rr * math.sin(a))),
                       rnd.choice([(84, 150, 80), (40, 96, 48)]))


def lampadaire(x, y, vers):
    """Candélabre dans la bande, crosse au-dessus du trottoir (vers = +1 : vers la droite)."""
    bloque([x - 3, y - 3, x + 3, y + 3])
    shadow("ellipse", [x - 2, y - 1, x + 10, y + 4])
    C.d.line([(x, y), (x, y - 40)], fill=(60, 64, 70), width=3)
    C.d.line([(x, y - 40), (x + 10 * vers, y - 44)], fill=(60, 64, 70), width=2)
    C.d.ellipse([x + 8 * vers - 5, y - 48, x + 8 * vers + 5, y - 40], fill=(250, 240, 190), outline=(90, 90, 70))


def feu(x, y, vers):
    """Feu tricolore (vert allumé) sur poteau, tête tournée vers le sud."""
    bloque([x - 2, y - 2, x + 2, y + 2])
    shadow("ellipse", [x - 2, y - 1, x + 8, y + 4])
    C.d.line([(x, y), (x, y - 34)], fill=(50, 54, 58), width=3)
    C.d.rectangle([x - 4, y - 56, x + 4, y - 32], fill=(30, 32, 34), outline=(14, 14, 16))
    for k, c in enumerate([(90, 30, 28), (100, 80, 20), (90, 240, 110)]):
        C.d.ellipse([x - 3, y - 54 + k * 7, x + 3, y - 49 + k * 7], fill=c)


def panneau_rond(x, y, kind):
    bloque([x - 1, y - 1, x + 1, y + 1])
    C.d.line([(x, y), (x, y - 28)], fill=(150, 154, 160), width=2)
    if kind == "sens_interdit":
        C.d.ellipse([x - 7, y - 42, x + 7, y - 28], fill=(210, 30, 30), outline=(120, 10, 10))
        C.d.rectangle([x - 5, y - 36, x + 5, y - 34], fill=(250, 250, 250))
    elif kind == "travaux":
        C.d.polygon([(x, y - 44), (x - 9, y - 28), (x + 9, y - 28)], fill=(250, 250, 246), outline=(210, 30, 30))
        C.d.polygon([(x, y - 40), (x - 6, y - 30), (x + 6, y - 30)], fill=(250, 200, 30))
        C.d.line([(x - 2, y - 31), (x + 1, y - 37)], fill=(20, 20, 20))
    elif kind == "rosais":
        C.d.line([(x + 30, y), (x + 30, y - 28)], fill=(150, 154, 160), width=2)
        C.d.rectangle([x - 6, y - 42, x + 42, y - 30], fill=(250, 250, 246), outline=(40, 40, 44))
        texte35(x - 3, y - 39, "LE ROSAIS", (30, 30, 34))
        C.d.polygon([(x + 34, y - 39), (x + 39, y - 36), (x + 34, y - 33)], fill=(30, 30, 34))


def poubelle(x, y, col):
    """Bac roulant (couvercle vers la rue) posé sur le trottoir ; (x, y) = milieu du bord bas."""
    top = box3d([x - 8, y - 12, x + 8, y], 20, lighter(col), col, outline=darker(col))
    l, t, r, b = top
    C.d.rectangle([l, t, r, t + 3], fill=darker(col))                          # charnière du couvercle
    C.d.line([(l + 3, b - 3), (r - 3, b - 3)], fill=lighter(col))
    C.d.rectangle([x - 8, y - 1, x - 6, y + 1], fill=(30, 30, 32))           # roues
    C.d.rectangle([x + 6, y - 1, x + 8, y + 1], fill=(30, 30, 32))


def potelet(x, y):
    bloque([x - 2, y - 2, x + 2, y + 2])
    shadow("ellipse", [x - 2, y, x + 6, y + 4])
    C.d.rectangle([x - 2, y - 12, x + 2, y + 1], fill=(60, 64, 70), outline=(30, 30, 34))
    C.d.ellipse([x - 2, y - 14, x + 2, y - 10], fill=(90, 94, 100), outline=(30, 30, 34))


def cone(x, y):
    bloque([x - 4, y - 2, x + 4, y + 3])
    shadow("ellipse", [x - 4, y, x + 8, y + 5])
    C.d.polygon([(x - 5, y + 2), (x + 5, y + 2), (x + 1, y - 12), (x - 1, y - 12)], fill=(240, 110, 30), outline=(140, 50, 10))
    C.d.line([(x - 3, y - 4), (x + 3, y - 4)], fill=(250, 250, 246))
    C.d.rectangle([x - 6, y + 1, x + 6, y + 3], fill=(40, 40, 40))


def barriere(x0, x1, y):
    """Barrière de chantier rouge et blanche (longue, le long de la rue ou en travers)."""
    for x in (x0, x1):
        C.d.rectangle([x - 1, y - 14, x + 1, y], fill=(80, 80, 86))
        C.d.rectangle([x - 4, y - 1, x + 4, y + 2], fill=(200, 60, 40))
    for xx in range(x0, x1 + 1):
        red = ((xx - x0) // 6) % 2 == 0
        C.d.point((xx, y - 12), fill=(214, 40, 36) if red else (246, 246, 240))
        C.d.point((xx, y - 11), fill=(150, 26, 24) if red else (196, 196, 190))
        C.d.point((xx, y - 10), fill=(214, 40, 36) if red else (246, 246, 240))


def barriere_long(x, y0, y1):
    """Barrière orientée nord-sud (vue de côté : une ligne de poteaux et une lisse)."""
    for y in range(y0, y1 + 1, 32):
        bloque([x - 2, y - 2, x + 2, y + 2])
        C.d.rectangle([x - 4, y - 1, x + 4, y + 2], fill=(200, 60, 40))
        C.d.rectangle([x - 1, y - 14, x + 1, y], fill=(80, 80, 86))
    for y in range(y0 - 12, y1 - 11):
        red = ((y - y0) // 6) % 2 == 0
        C.d.point((x, y), fill=(214, 40, 36) if red else (246, 246, 240))
        C.d.point((x + 1, y), fill=(150, 26, 24) if red else (196, 196, 190))


def tranchee(box, rnd):
    l, t, r, b = box
    C.d.rectangle([l - 6, t - 6, r + 6, b + 6], fill=(120, 96, 70))                    # bords en terre
    for _ in range((r - l) * (b - t) // 12):
        C.d.point((rnd.randint(l - 6, r + 6), rnd.randint(t - 6, b + 6)), rnd.choice([(140, 112, 82), (100, 80, 58)]))
    C.d.rectangle([l, t, r, b], fill=(46, 36, 28))
    C.d.rectangle([l, t, r, t + 6], fill=(84, 66, 48))                               # paroi nord (vue 3/4)
    C.d.line([(l + 8, t + 20), (l + 8, b - 10)], fill=(40, 120, 200), width=4)       # réseau posé (fourreau)
    for y in range(t + 30, b - 10, 60):                                               # planches de blindage
        C.d.rectangle([l - 2, y, r + 2, y + 6], fill=(176, 140, 92), outline=(110, 84, 50))


def pelleteuse(x, y):
    """Mini-pelle jaune vue de dessus, bras vers le nord, chenilles."""
    bloque([x, y, x + 60, y + 80])
    shadow("rect", [x + 4, y + 6, x + 66, y + 88])
    for cx in (x, x + 48):
        C.d.rectangle([cx, y + 24, cx + 12, y + 80], fill=(40, 40, 42), outline=(20, 20, 22))
        for yy in range(y + 27, y + 80, 5):
            C.d.line([(cx + 1, yy), (cx + 11, yy)], fill=(70, 70, 74))
    C.d.rounded_rectangle([x + 8, y + 28, x + 52, y + 74], 6, fill=(240, 180, 30), outline=(120, 80, 10))
    C.d.rectangle([x + 14, y + 34, x + 34, y + 54], fill=(60, 70, 80), outline=(30, 30, 34))
    C.d.rectangle([x + 26, y - 6, x + 34, y + 32], fill=(230, 170, 30), outline=(120, 80, 10))
    C.d.rectangle([x + 20, y - 16, x + 40, y - 4], fill=(80, 80, 84), outline=(30, 30, 34))
    C.d.line([(x + 30, y + 70), (x + 30, y + 74)], fill=(120, 80, 10))


def plaque_metal(box):
    l, t, r, b = box
    C.d.rectangle(box, fill=(110, 112, 116), outline=(70, 72, 76))
    for y in range(t + 3, b - 2, 6):
        for x in range(l + 3 + (y // 6) % 2 * 3, r - 2, 6):
            C.d.point((x, y), fill=(140, 142, 146))


# ======================= 1. LA ROUTE (bande qui boucle) =======================
L = 4096
img = reset(W, L)
d = C.d
rnd = random.Random(7)
rue(0, L - 1, rnd)
for y in range(40, L, 256):                                       # avaloirs le long des bordures
    avaloir(CH0, y + rnd.randint(0, 60))
    avaloir(CH1 - 9, y + 128 + rnd.randint(0, 60))
for _ in range(10):
    tampon(rnd.choice([220, 260, 380, 420]), rnd.randint(30, L - 30))
for _ in range(8):
    tache_huile(rnd.choice([232, 408]), rnd.randint(30, L - 30), rnd)


def per(key, fn, *a, **k):
    """Ajoute un objet de bande en trois exemplaires (y - L, y, y + L) : la bande boucle sans raccord."""
    for dy in (-L, 0, L):
        add(key + dy, lambda dy=dy: fn(dy, *a, **k))


def bande_batie(y0, y1, cote, plan, rnd_):
    """Remplit une bande (gauche ou droite) entre y0 et y1 avec la liste plan de (longueur, type, h)."""
    x0, x1 = (0, XG - 1) if cote == "g" else (XD, W - 1)
    y = y0
    for (lg, kind, h) in plan:
        yb = min(y + lg - 1, y1)
        seed = rnd_.randint(0, 10 ** 6)
        if kind in ("tuile", "ardoise", "zinc", "terrasse"):
            fac = FACADES[rnd_.randint(0, len(FACADES) - 1)]
            bout = None
            if h < 0:                                         # h négatif : immeuble avec boutique au sud
                h, bout = -h, rnd_.choice([(200, 40, 40), (40, 110, 60), (40, 80, 160)])
            per(yb, lambda dy, a=(x0, y, x1, yb), h=h, k=kind, f=fac, s=seed, b=bout:
                immeuble([a[0], a[1] + dy, a[2], a[3] + dy], h, "tuile" if k == "terrasse" else k, f,
                         random.Random(s), pente="terrasse" if k == "terrasse" else "rue",
                         lucarnes=2, cote=cote, boutique=b))
        elif kind == "jardin":
            per(y, lambda dy, a=(x0, y, x1, yb), s=seed: jardin([a[0], a[1] + dy, a[2], a[3] + dy], random.Random(s)))
            per(yb, lambda dy, a=(x0, yb), s=seed, lg=lg: haie([XG - 10 if cote == "g" else XD, a[1] - lg + 8 + dy,
                                                          XG - 1 if cote == "g" else XD + 9, a[1] + dy], random.Random(s), 8))
            ax = 30 if cote == "g" else W - 30
            per(y + lg // 2, lambda dy, ax=ax, ay=y + lg // 2, s=seed: arbre(ax, ay + dy, 22, random.Random(s)))
        elif kind == "cour":
            per(y, lambda dy, a=(x0, y, x1, yb), s=seed: cour([a[0], a[1] + dy, a[2], a[3] + dy], random.Random(s)))
        y = yb + 1


# --- tronçon 1 : centre-ville (0..1023), commence par un square (rien ne déborde au-dessus de 0)
bande_batie(0, 1023, "g", [(120, "jardin", 0), (170, "ardoise", 64), (130, "zinc", -48), (150, "terrasse", 70),
                           (120, "ardoise", 56), (110, "tuile", -40), (224, "ardoise", 66)], rnd)
bande_batie(0, 1023, "d", [(120, "jardin", 0), (140, "zinc", 58), (160, "terrasse", 72), (120, "ardoise", -44),
                           (180, "zinc", 60), (130, "tuile", 42), (174, "ardoise", 64)], rnd)
passage_pieton(560, 640)
for y in (200, 460, 760):
    per(y, lambda dy, y=y: lampadaire(XG - 6, y + dy, 1))
    per(y + 120, lambda dy, y=y: lampadaire(XD + 5, y + 120 + dy, -1))

# --- tronçon 2 : carrefour à feux (1024..2047), rue transversale entre 1424 et 1647
Y0, Y1 = 1424, 1647
bande_batie(1024, Y0 - 1, "g", [(140, "terrasse", 60), (130, "ardoise", 52), (130, "zinc", -40)], rnd)
bande_batie(1024, Y0 - 1, "d", [(160, "ardoise", 64), (140, "tuile", -46), (100, "zinc", 40)], rnd)
bande_batie(Y1 + 1, 2047, "g", [(150, "ardoise", 62), (130, "tuile", 48), (120, "zinc", 56)], rnd)
bande_batie(Y1 + 1, 2047, "d", [(130, "terrasse", 70), (140, "ardoise", 50), (130, "tuile", 60)], rnd)
d.rectangle([0, Y0, W - 1, Y1], fill=ASPH)                                         # rue transversale
for _ in range(1200):
    C.d.point((rnd.randint(0, W - 1), rnd.randint(Y0, Y1)), rnd.choice([ASPH_P, (62, 64, 68)]))
for (yb, yh) in ((Y0 - 4, Y0 - 1), (Y1 + 1, Y1 + 4)):                              # bordures des angles
    d.rectangle([0, yb, CH0 - 1, yh], fill=BORD)
    d.rectangle([CH1 + 1, yb, W - 1, yh], fill=BORD)
for x in range(8, W, 48):                                                          # tirets de la transversale
    if not (CH0 - 10 < x < CH1 + 10):
        d.rectangle([x, (Y0 + Y1) // 2 - 1, x + 23, (Y0 + Y1) // 2 + 1], fill=BLANC)
passage_pieton(Y0 - 4 - 80, Y0 - 12)       # passages piétons de part et d'autre du carrefour
passage_pieton(Y1 + 12, Y1 + 92)
d.rectangle([CH0, Y1 + 104, CH1, Y1 + 109], fill=BLANC)                            # ligne d'arrêt des feux
d.rectangle([XM - 2, Y0, XM + 1, Y1], fill=ASPH)                                   # pas de tirets dans le carrefour
for x in range(CH0 + 8, CH1, 24):                                                  # pointillés du carrefour
    d.rectangle([x, Y0 + 2, x + 11, Y0 + 3], fill=(200, 200, 194))
for (fx, fy, v) in ((XG - 8, Y1 + 30, 1), (XD + 7, Y1 + 30, -1), (XG - 8, Y0 - 20, 1), (XD + 7, Y0 - 20, -1)):
    per(fy, lambda dy, fx=fx, fy=fy, v=v: feu(fx, fy + dy, v))
for (px_, yy) in [(XG - 6, Y0 + 30), (XD + 5, Y0 + 30)]:                           # potelets : on ne tourne pas
    for k in range(6):
        per(yy + k * 34, lambda dy, px_=px_, yy=yy, k=k: potelet(px_, yy + k * 34 + dy))
per(Y0 + 56, lambda dy: panneau_rond(XG - 22, Y0 + 56 + dy, "sens_interdit"))
per(Y1 - 20, lambda dy: panneau_rond(XD + 18, Y1 - 20 + dy, "sens_interdit"))
per(Y1 + 150, lambda dy: panneau_rond(XD + 8, Y1 + 150 + dy, "rosais"))
bloque([0, Y0, XG - 1, Y1])
bloque([XD, Y0, W - 1, Y1])

# --- tronçon 3 : pavillons (2048..3071) : maisons à toits de tuiles, jardins, haies
bande_batie(2048, 3071, "g", [(110, "tuile", 40), (140, "jardin", 0), (120, "tuile", 44), (130, "jardin", 0),
                              (130, "tuile", 38), (120, "jardin", 0), (130, "tuile", 42), (144, "jardin", 0)], rnd)
bande_batie(2048, 3071, "d", [(140, "jardin", 0), (120, "tuile", 42), (140, "jardin", 0), (110, "tuile", 40),
                              (150, "jardin", 0), (130, "tuile", 44), (110, "jardin", 0), (124, "tuile", 38)], rnd)
for y in (2150, 2470, 2790):
    per(y, lambda dy, y=y: lampadaire(XG - 6, y + dy, 1))
    per(y + 160, lambda dy, y=y: lampadaire(XD + 5, y + 160 + dy, -1))

# --- tronçon 4 : travaux de voirie (3072..4095) : voie de droite fermée, tranchée et mini-pelle
bande_batie(3072, 4095, "g", [(150, "zinc", 56), (140, "ardoise", -46), (160, "terrasse", 66), (130, "tuile", 44),
                              (150, "ardoise", 60), (120, "zinc", 50), (174, "cour", 0)], rnd)
bande_batie(3072, 4095, "d", [(130, "ardoise", 52), (160, "terrasse", 64), (140, "tuile", -42), (140, "zinc", 56),
                              (130, "ardoise", 48), (150, "tuile", 60), (174, "cour", 0)], rnd)
TA, TB = 3330, 3800                         # zone fermée (voie de droite + trottoir de droite)
XT = XM + 6
d.rectangle([XT, TA, CH1, TB], fill=(80, 80, 82))                                  # enrobé rabattu
tranchee([XT + 40, TA + 60, XT + 90, TB - 120], rnd)
plaque_metal([XT + 30, TB - 110, XT + 100, TB - 60])
for x in range(CH1 + 1, XD):                                                       # trottoir fermé (gravats)
    for y in range(TA, TB, 3):
        if rnd.random() < .25:
            C.d.point((x, y + rnd.randint(0, 2)), rnd.choice([(150, 130, 100), (120, 118, 112)]))
add(TA + 200, pelleteuse, XT + 110, TA + 120)
for k in range(9):                                                                 # biseau de cônes au sud
    cx = CH1 + 40 - round(k * (CH1 + 40 - XT) / 8)
    add(TB + 120 - k * 15, cone, cx, TB + 120 - k * 15)
barriere_long(XT, TA, TB)
add(TA + 2, barriere, XT, XD - 4, TA)
add(TA + 200, panneau_rond, XD + 16, TA + 200, "travaux")
add(TB + 200, panneau_rond, XD + 16, TB + 200, "travaux")
bloque([XT, TA - 4, XD - 1, TB + 4])

# --- obstacles sur les trottoirs (retouche de Camille du 2026-12-17) : lampadaires et poubelles, jamais là où
# une voie est bouchée (travaux) ni dans le carrefour, sur les passages piétons ou près du raccord avec l'arrivée.
SANS_OBSTACLE = [(0, 120), (480, 720), (Y0 - 200, Y1 + 200), (TA - 420, TB + 320), (L - 120, L)]
POUBELLES = [(64, 120, 70), (70, 86, 96), (150, 120, 40), (110, 112, 118)]
r_obs = random.Random(23)
OBSTACLES = []
for cote, (xa, xb) in (("g", (98, 126)), ("d", (514, 542))):
    y = r_obs.randint(140, 300)
    while y < L - 60:
        if not any(a <= y <= b for a, b in SANS_OBSTACLE):
            x = r_obs.randint(xa, xb)
            if r_obs.random() < .45:
                per(y + 3, lambda dy, x=x, y=y, v=1 if cote == "g" else -1: lampadaire(x, y + dy, v))
                OBSTACLES.append(("lampadaire", x, y))
            else:
                col = r_obs.choice(POUBELLES)
                per(y, lambda dy, x=x, y=y, c=col: poubelle(x, y + dy, c))
                OBSTACLES.append(("poubelle", x, y))
        y += r_obs.randint(250, 400)
C.points["obstacles"] = len(OBSTACLES)
C.points["travaux"] = {"x0": XT, "y0": TA, "x1": XD - 1, "y1": TB}
C.points["voies"] = [round((CH0 + XM) / 2), round((XM + CH1) / 2)]
C.points["troncons"] = ["centre-ville", "carrefour", "pavillons", "travaux"]
C.capture = True
draw_queue()
img = C.img

img.save(OUT / "route_map.png")
img.resize((W * 2, L * 2), Image.NEAREST).save(OUT / "route_map_x2.png")
planche = Image.new("RGB", (4 * W + 3 * 24, 1024), (250, 250, 248))
for k in range(4):
    planche.paste(img.crop((0, k * 1024, W, (k + 1) * 1024)), (k * (W + 24), 0))
planche.save(OUT / "route_troncons.png")

import numpy as np                                                                 # noqa: E402
interdit = np.zeros((L, W), bool)
interdit[:, :XG] = interdit[:, XD:] = True
rendu3d.export_jeu("route", interdit, None)
print("route OK", img.size)


# ======================= 2. ARRIVÉE AU ROSAIS =======================
H2 = 1088
img = reset(W, H2)
d = C.d
rnd = random.Random(70)
YR = 832                    # début de la rue (en bas) ; au-dessus : clôture et chantier
YC = 812                    # clôture de chantier (grillage sur plots)
PORTAIL = (176, 464)        # ouverture de la clôture

# --- rue : même colonnes que la route, tirets en phase avec la ligne 0 de la bande
rue(YC, H2 - 1, rnd, phase=H2 % PAS_TIRET)
d.rectangle([XG, YC, XD - 1, YR - 1], fill=TROT)                                   # trottoir traversant (bateau)
for x in range(XG, XD, 32):
    d.line([(x, YC), (x, YR - 1)], fill=TROT_J)
d.rectangle([CH0, YR - 4, CH1, YR - 1], fill=BORD)                                  # bordure abaissée
d.line([(CH0, YR - 1), (CH1, YR - 1)], fill=BORD_D)

# --- sol du chantier : terre, grave compactée, ornières
def bruit(box, base, var, pas, seed):
    l, t, r, b = box
    rr = random.Random(seed)
    nx, ny = (r - l) // pas + 2, (b - t) // pas + 2
    g = [[rr.uniform(-var, var) for _ in range(nx)] for _ in range(ny)]
    px = C.img.load()
    for y in range(t, b + 1):
        fy = (y - t) / pas
        j, vy = int(fy), fy - int(fy)
        for x in range(l, r + 1):
            fx = (x - l) / pas
            i, vx = int(fx), fx - int(fx)
            v = (g[j][i] * (1 - vx) * (1 - vy) + g[j][i + 1] * vx * (1 - vy)
                 + g[j + 1][i] * (1 - vx) * vy + g[j + 1][i + 1] * vx * vy)
            v += rr.uniform(-3, 3)
            px[x, y] = tuple(max(0, min(255, int(c + v))) for c in base)


bruit([0, 0, W - 1, YC - 1], (146, 116, 84), 12, 20, 1)                            # terre
bruit([PORTAIL[0] + 20, 300, PORTAIL[1] - 20, YC - 1], (170, 162, 146), 8, 14, 2)  # piste en grave
for _ in range(1600):
    x, y = rnd.randint(PORTAIL[0] + 20, PORTAIL[1] - 20), rnd.randint(300, YC - 1)
    d.point((x, y), fill=rnd.choice([(196, 188, 172), (140, 132, 116), (186, 178, 160)]))
for _ in range(900):
    x, y = rnd.randint(0, W - 1), rnd.randint(0, YC - 1)
    d.point((x, y), fill=rnd.choice([(120, 92, 64), (166, 136, 100), (110, 84, 58)]))
for xo in (250, 350, 282, 382):                                                    # ornières (2 traces de roues)
    pts = [(xo + round(6 * math.sin(y / 70 + xo)), y) for y in range(306, YC, 4)]
    d.line([(x - 1, y) for x, y in pts], fill=(128, 110, 86), width=6)
    d.line(pts, fill=(104, 86, 64), width=4)
    d.line([(x + 1, y) for x, y in pts], fill=(92, 76, 56), width=1)

# flaques
for (fx, fy, rx, ry) in ((210, 470, 26, 12), (420, 640, 34, 14), (96, 760, 22, 9)):
    d.ellipse([fx - rx, fy - ry, fx + rx, fy + ry], fill=(98, 92, 84))
    d.ellipse([fx - rx + 4, fy - ry + 3, fx + rx - 4, fy + ry - 2], fill=(112, 124, 134))
    d.line([(fx - rx // 2, fy - 2), (fx - rx // 2 + 8, fy - 3)], fill=(176, 190, 200))

# bandes au sud de la rue : muret + haie à gauche, cour à droite (comme le haut du square de la route)
haie_g = [0, YR + 20, XG - 1, H2 - 1]
jardin(haie_g, rnd)
jardin([XD, YR + 20, W - 1, H2 - 1], rnd)
d.rectangle([0, YC, XG - 1, YR + 19], fill=TROT)
d.rectangle([XD, YC, W - 1, YR + 19], fill=TROT)
bloque([0, YC, XG - 1, H2 - 1])
bloque([XD, YC, W - 1, H2 - 1])


# --- résidence (façade sud visible, le bâtiment déborde en haut de la carte)
BAT = (40, -400, 600, 300)
HB = 84                    # R+2 + combles


def residence():
    l, t, r, b = BAT
    bloque([l, 0, r, b])
    shadow("rect", [l + 6, b - 4, r + 10, b + 16], k=0.72)
    fa, fa_d = (240, 236, 226), (208, 204, 194)
    d.rectangle([l, b - HB, r, b], fill=fa, outline=(120, 116, 108))
    d.rectangle([l + 1, b - 6, r - 1, b - 1], fill=(170, 166, 158))                # soubassement
    for k in range(3):                                                              # 3 niveaux de fenêtres
        yy = b - 24 - k * 26
        for i, xx in enumerate(range(l + 22, r - 30, 44)):
            if k == 0 and 250 <= xx <= 330:
                continue
            manque = (k, i) in ((1, 3), (2, 7), (0, 9), (2, 2))                    # menuiseries pas posées
            if manque:
                d.rectangle([xx, yy, xx + 16, yy + 16], fill=(40, 36, 34), outline=(150, 146, 138))
                d.line([(xx, yy + 16), (xx + 16, yy)], fill=(220, 200, 60))            # croix de rubalise
                d.line([(xx, yy), (xx + 16, yy + 16)], fill=(220, 200, 60))
            else:
                d.rectangle([xx, yy, xx + 16, yy + 16], fill=(84, 108, 130), outline=(90, 94, 100))
                d.line([(xx + 8, yy), (xx + 8, yy + 16)], fill=(90, 94, 100))
                d.line([(xx + 2, yy + 13), (xx + 6, yy + 3)], fill=(160, 190, 210))
            if k > 0:                                                                # garde-corps
                d.line([(xx - 2, yy + 17), (xx + 18, yy + 17)], fill=(70, 74, 80))
    # hall d'entrée (porte vitrée) au centre
    d.rectangle([268, b - 30, 332, b - 1], fill=(96, 120, 140), outline=(70, 74, 80))
    d.line([(300, b - 30), (300, b - 1)], fill=(70, 74, 80))
    d.rectangle([264, b - 34, 336, b - 31], fill=(70, 74, 80))
    # toit d'ardoise (faîtage est-ouest, pan sud vu en entier, débord en haut de la carte)
    tt, bb = 0, b - HB
    base, sombre, clair, trait = TOITS["ardoise"]
    d.rectangle([l, tt, r, bb], fill=base)
    for y in range(tt + 3, bb, 5):
        d.line([(l + 1, y), (r - 1, y)], fill=sombre)
        for x in range(l + 2 + (y // 5) % 2 * 4, r - 1, 8):
            d.point((x, y - 2), fill=clair)
    d.line([(l, bb), (r, bb)], fill=trait)
    d.rectangle([l, bb - 3, r, bb], fill=(120, 124, 130))                            # gouttière zinc
    for (vx, vy) in ((110, 120), (230, 150), (420, 110), (520, 160)):               # velux
        d.rectangle([vx, vy, vx + 22, vy + 26], fill=(110, 130, 150), outline=trait)
        d.line([(vx + 3, vy + 22), (vx + 18, vy + 4)], fill=(200, 220, 232))
    # trou dans la couverture (lot 212 : des ardoises manquent), bâche bleue
    d.polygon([(330, 60), (390, 52), (404, 92), (342, 104)], fill=(40, 110, 190), outline=(20, 60, 120))
    d.line([(340, 70), (396, 64)], fill=(90, 160, 230))
    for (cx, cy) in ((336, 64), (396, 58), (398, 92), (344, 100)):
        d.ellipse([cx - 3, cy - 3, cx + 3, cy + 3], fill=(230, 230, 226))           # sacs de lest


def echafaudage():
    """Échafaudage de façade (moitié est) : montants, lisses, planchers, filet."""
    l, r, b = 400, 596, BAT[3] + 26
    bloque([l, BAT[3], r, b])
    for x in range(l, r + 1, 49):
        d.line([(x, b), (x, b - HB - 30)], fill=(170, 174, 180), width=2)
        d.line([(x, b - 26), (x, b - HB - 30 - 26)], fill=(130, 134, 140))
    for k in range(4):
        y = b - 8 - k * 28
        d.rectangle([l, y - 26, r, y - 22], fill=(176, 140, 92), outline=(110, 84, 50))   # plancher
        d.line([(l, y), (r, y)], fill=(170, 174, 180))
    for x in range(l, r, 49):
        d.line([(x, b - 8), (x + 49, b - 36)], fill=(150, 154, 160))
    for x in range(l + 2, r - 1, 4):                                                     # filet vert
        for y in range(b - HB - 24, b - 4, 4):
            if (x + y) % 8 == 0:
                d.point((x, y), fill=(80, 150, 90))


def bungalow(x, y):
    """Base vie : bungalow de chantier, porte et fenêtre au sud."""
    l, t, r, b = x, y, x + 150, y + 230
    top = box3d([l, t, r, b], 24, (236, 236, 232), (204, 204, 198), outline=(90, 94, 100))
    d.rectangle([l + 2, b - 24, r - 2, b - 1], fill=(204, 204, 198), outline=(90, 94, 100))
    d.rectangle([l + 20, b - 20, l + 36, b - 1], fill=(60, 90, 140), outline=(40, 50, 70))        # porte
    d.rectangle([l + 60, b - 18, l + 100, b - 8], fill=(120, 150, 170), outline=(70, 74, 80))     # fenêtre
    for yy in range(top[1] + 6, top[3] - 2, 8):                                                   # tôle nervurée
        d.line([(l + 2, yy), (r - 2, yy)], fill=(214, 214, 208))
    d.rectangle([l + 12, top[1] + 14, l + 40, top[1] + 30], fill=(150, 150, 150), outline=(80, 80, 84))  # clim
    d.rectangle([l + 110, top[1] + 40, l + 130, top[1] + 60], fill=(250, 250, 246), outline=(200, 40, 40))  # pictogramme


def wc_chimique(x, y):
    box3d([x, y, x + 64, y + 64], 30, (70, 140, 210), (40, 100, 170), outline=(20, 50, 90))
    d.rectangle([x + 18, y + 64 - 28, x + 46, y + 62], fill=(50, 110, 180), outline=(20, 50, 90))
    d.rectangle([x + 38, y + 64 - 16, x + 42, y + 64 - 13], fill=(200, 40, 40))


def benne(x, y):
    l, t, r, b = x, y, x + 110, y + 60
    box3d([l, t, r, b], 22, (60, 66, 72), (200, 150, 30), outline=(60, 44, 10))
    d.rectangle([l + 5, t - 18, r - 5, b - 26], fill=(132, 128, 120))
    r2 = random.Random(7)
    for _ in range(60):
        px_, py = r2.randint(l + 6, r - 8), r2.randint(t - 17, b - 28)
        d.rectangle([px_, py, px_ + r2.randint(1, 6), py + r2.randint(1, 3)],
                    fill=r2.choice([(176, 172, 164), (110, 106, 100), (180, 120, 90), (240, 240, 236), (60, 120, 200)]))


def palette(x, y, kind):
    """Palette au sol : parpaings, BA13 (plaques), carrelage (cartons), isolant (rouleaux)."""
    l, t, r, b = x, y, x + 64, y + 48
    shadow("rect", [l + 3, t + 2, r + 5, b + 5])
    bloque([l, t, r, b])
    d.rectangle([l, b - 5, r, b], fill=(176, 140, 92), outline=(110, 84, 50))
    if kind == "ba13":
        box3d([l + 1, t + 2, r - 1, b - 5], 14, (236, 236, 230), (214, 214, 208), outline=(130, 130, 126), sh=False)
        d.line([(l + 4, b - 12), (r - 4, b - 12)], fill=(200, 60, 50))
    elif kind == "carrelage":
        for (dx, dy) in ((0, 0), (32, 0), (0, 22), (32, 22)):
            box3d([l + 1 + dx, t + 2 + dy, l + 31 + dx, t + 20 + dy], 10, (200, 170, 120), (170, 138, 92),
                  outline=(110, 84, 50), sh=False)
    elif kind == "isolant":
        for k in range(3):
            cx = l + 10 + k * 22
            d.rectangle([cx - 9, t - 14, cx + 9, b - 6], fill=(240, 200, 80), outline=(150, 110, 30))
            d.ellipse([cx - 9, t - 20, cx + 9, t - 8], fill=(250, 220, 120), outline=(150, 110, 30))
            d.arc([cx - 5, t - 17, cx + 5, t - 11], 0, 360, fill=(200, 160, 50))


def menuiseries(x, y):
    """Fenêtres en attente sur un chevalet (lot 322), filmées."""
    bloque([x, y - 4, x + 70, y + 4])
    shadow("rect", [x + 2, y, x + 74, y + 8])
    for k in range(3):
        xx = x + k * 4
        d.rectangle([xx, y - 40 + k * 2, xx + 52, y - 2], fill=(150, 156, 162), outline=(90, 94, 100))
        d.rectangle([xx + 4, y - 36 + k * 2, xx + 48, y - 6], fill=(150, 190, 210))
        d.line([(xx + 8, y - 10), (xx + 20, y - 32 + k * 2)], fill=(220, 240, 250))
    d.line([(x, y), (x + 70, y)], fill=(176, 140, 92), width=3)


def escalier_bois(x, y):
    """Escalier bois livré en avance (lot 432), posé à plat sur des bastaings."""
    bloque([x, y, x + 120, y + 44])
    shadow("rect", [x + 3, y + 3, x + 124, y + 48])
    d.rectangle([x, y, x + 120, y + 8], fill=(200, 150, 96), outline=(120, 80, 40))
    d.rectangle([x, y + 36, x + 120, y + 44], fill=(200, 150, 96), outline=(120, 80, 40))
    for xx in range(x + 6, x + 118, 14):
        d.rectangle([xx, y + 8, xx + 9, y + 36], fill=(220, 176, 120), outline=(150, 104, 56))
    for xx in (x + 10, x + 100):
        d.rectangle([xx, y + 44, xx + 8, y + 48], fill=(150, 110, 70))


def tas(x, y, rx, ry, col, col_d, cailloux=None):
    """Tas de sable, de terre ou de gravats (bloquant, sauf les petites bosses)."""
    bloque([x - rx * .7, y - ry * .5, x + rx * .7, y + ry * .5], "ellipse")
    shadow("ellipse", [x - rx + 6, y - ry + 6, x + rx + 8, y + ry + 6])
    d.ellipse([x - rx, y - ry, x + rx, y + ry], fill=col_d)
    d.ellipse([x - rx + 3, y - ry - 6, x + rx - 3, y + ry - 6], fill=col, outline=col_d)
    d.ellipse([x - rx // 2, y - ry - 4, x + rx // 4, y - 2], fill=lighter(col, 16))
    if cailloux:
        r2 = random.Random(x * 7 + y)
        for _ in range(rx * 2):
            px_, py = x + r2.randint(-rx + 6, rx - 6), y + r2.randint(-ry, ry - 8)
            d.rectangle([px_, py, px_ + r2.randint(1, 4), py + r2.randint(1, 3)], fill=r2.choice(cailloux))


def bosse(x, y, kind):
    """Petit obstacle au sol où Guillaume tombe de la trottinette (ne bloque pas)."""
    if kind == "nid":
        d.ellipse([x - 16, y - 7, x + 16, y + 7], fill=(80, 64, 46))
        d.ellipse([x - 12, y - 4, x + 12, y + 6], fill=(100, 112, 124))
        d.line([(x - 6, y), (x + 2, y - 1)], fill=(170, 184, 196))
    else:                                                       # planche oubliée + gravats
        d.polygon([(x - 26, y + 2), (x + 22, y - 8), (x + 24, y - 3), (x - 24, y + 7)], fill=(190, 150, 100), outline=(110, 80, 40))
        for (dx, dy) in ((10, 6), (-14, -6), (16, -10)):
            d.rectangle([x + dx, y + dy, x + dx + 4, y + dy + 3], fill=(176, 172, 164), outline=(110, 106, 100))


def cloture(x0, x1, y):
    """Clôture de chantier : panneaux grillagés sur plots béton, bâche verte."""
    bloque([x0, y - 3, x1, y + 3])
    for x in range(x0, x1 + 1):
        if (x - x0) % 112 == 0:
            d.rectangle([x - 6, y - 2, x + 6, y + 4], fill=(170, 168, 160), outline=(100, 98, 92))
            d.line([(x, y), (x, y - 30)], fill=(150, 154, 160), width=2)
        d.point((x, y - 30), fill=(150, 154, 160))
        d.point((x, y - 1), fill=(150, 154, 160))
        for yy in range(y - 28, y - 1, 4):
            if (x + yy) % 4 == 0:
                d.point((x, yy), fill=(176, 180, 186))
        if 8 <= (x - x0) % 112 <= 104:
            d.point((x, y - 22), fill=(46, 110, 70))
            d.point((x, y - 12), fill=(46, 110, 70))
    for x in range(x0 + 8, x1 - 8, 112):                                               # bâche verte
        d.rectangle([x, y - 22, min(x + 96, x1 - 8), y - 12], fill=(46, 120, 76), outline=(30, 80, 50))


def panneau_pc(x, y):
    """Panneau de chantier (permis de construire, liste des entreprises) sur la clôture."""
    bloque([x - 2, y - 3, x + 92, y + 3])
    for xx in (x + 6, x + 84):
        d.rectangle([xx - 1, y - 40, xx + 1, y], fill=(90, 90, 96))
    d.rectangle([x, y - 64, x + 90, y - 22], fill=(250, 250, 246), outline=(60, 60, 66))
    d.rectangle([x + 2, y - 62, x + 88, y - 53], fill=(40, 70, 130))
    texte35(x + 27, y - 60, "LE ROSAIS", (250, 250, 246))
    for i in range(6):
        d.line([(x + 6, y - 48 + i * 4), (x + 6 + (70, 56, 64, 48, 66, 40)[i], y - 48 + i * 4)], fill=(90, 90, 96))


def plot_portail(x, y, sens):
    """Vantail de portail ouvert, rabattu contre la clôture côté chantier."""
    for k in range(80):
        xx = x + sens * k
        d.point((xx, y - 30), fill=(150, 154, 160))
        d.point((xx, y - 2), fill=(150, 154, 160))
        if k % 4 == 0:
            d.line([(xx, y - 30), (xx, y - 2)], fill=(170, 174, 180))
    d.rectangle([x + sens * 80 - 6, y - 2, x + sens * 80 + 6, y + 4], fill=(170, 168, 160), outline=(100, 98, 92))


add(BAT[3], residence)
add(BAT[3] + 26, echafaudage)
add(330 + 230, bungalow, 12, 330)
add(600 + 64, wc_chimique, 40, 600)
add(470, benne, 506, 410)
add(380, menuiseries, 486, 380)
add(560, palette, 520, 512, "ba13")
add(640, palette, 540, 592, "carrelage")
add(720, palette, 520, 672, "isolant")
add(740, escalier_bois, 20, 696)
add(380, tas, 130, 380 - 40, 30, 16, (200, 176, 120), (170, 146, 96))              # sable
add(780, tas, 470, 770, 36, 18, (150, 120, 88), (120, 94, 66),
    cailloux=[(176, 172, 164), (110, 106, 100), (190, 120, 90)])                     # gravats
add(YC, cloture, 0, PORTAIL[0], YC)
add(YC, cloture, PORTAIL[1], W - 1, YC)
add(YC + 1, panneau_pc, 30, YC + 1)
add(YC + 2, panneau_rond, 520, YC + 2, "travaux")
CHUTES = [(404, 646, "nid"), (244, 744, "planche")]
for (x, y, k) in CHUTES:
    bosse(x, y, k)
C.capture = True
draw_queue()
img = C.img

C.points["arret"] = {"x": 320, "y": 470}                 # centre de la 2CV garée (nez au nord), coffre ~y 592
C.points["porte"] = {"x": 300, "y": BAT[3] + 4}          # hall de la résidence
# trajet en zigzag (Guillaume vu de profil) ; les points 1 et 2 sont les deux chutes
C.points["trottinette"] = [{"x": 330, "y": 588}, {"x": CHUTES[0][0], "y": CHUTES[0][1]},
                           {"x": CHUTES[1][0], "y": CHUTES[1][1]}, {"x": 404, "y": 848}, {"x": 248, "y": 944},
                           {"x": 384, "y": 1032}, {"x": 320, "y": H2 + 40}]
C.points["chutes"] = [{"x": x, "y": y, "type": k} for (x, y, k) in CHUTES]
C.points["raccord"] = {"route_y": 0, "note": "le bas de cette carte se pose juste au-dessus de la ligne 0 de route_map"}

img.save(OUT / "arrivee_map.png")
img.resize((W * 2, H2 * 2), Image.NEAREST).save(OUT / "arrivee_map_x2.png")
ROOMS = [("RÉSIDENCE", (320, 120)), ("BASE VIE", (88, 440)), ("RUE", (320, 1000))]
grid = grille(img, ROOMS, OUT / "arrivee_grille.png")
interdit = np.zeros((H2, W), bool)
rendu3d.export_jeu("arrivee", interdit, None, depart=(320, 470))
print("arrivée OK", img.size)

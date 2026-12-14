"""Collègue n°2 : cheveux bouclés bruns, barbe courte, chemise blanche manches retroussées,
ceinture marron, pantalon marine, chaussures marron.

Utilise le moteur de sprite32.py (texte -> pixels, contour sélectif).
Sorties :
  collegue02_sheet.png      marche : 3 colonnes (neutre, A, B) x 4 lignes (bas, gauche, droite, haut)
  collegue02_action.png     tendre le bras : 2 colonnes (mi-course, bras tendu) x 4 lignes
  collegue02_*_x6.png, collegue02_walk.gif, collegue02_action.gif : versions agrandies
  collegue02_mains.json     position de la main (x, y) par frame d'action, pour accrocher l'objet
"""
import json
from pathlib import Path
from PIL import Image

from sprite32 import (W, H, mirror, shade_right, pad, blank, stamp, render,
                      walk_front, with_shadow)

OUT = Path(__file__).parent

# lettre -> (couleur, matière)
PAL = {
    # cheveux / sourcils
    "h": ((36, 28, 26), "hair"), "H": ((60, 48, 44), "hair"),
    "j": ((94, 80, 74), "hair"), "J": ((126, 112, 104), "hair"),
    # peau
    "k": ((150, 96, 70), "skin"), "s": ((204, 146, 110), "skin"),
    "S": ((234, 186, 150), "skin"), "L": ((248, 212, 182), "skin"),
    # visage : yeux, reflet, lèvres, barbe courte (2 tons)
    "e": ((34, 24, 22), "skin"), "w": ((255, 255, 255), "skin"),
    "m": ((176, 96, 86), "skin"),
    "z": ((150, 112, 92), "skin"), "Z": ((112, 82, 68), "skin"),
    # chemise blanche
    "a": ((132, 142, 170), "shirt"), "b": ((192, 200, 218), "shirt"),
    "B": ((234, 238, 246), "shirt"), "W": ((255, 255, 255), "shirt"),
    # ceinture
    "u": ((92, 56, 34), "belt"), "U": ((128, 84, 52), "belt"), "Y": ((214, 190, 120), "belt"),
    # pantalon marine
    "q": ((30, 34, 50), "pant"), "Q": ((48, 54, 76), "pant"), "R": ((70, 78, 106), "pant"),
    # chaussures marron
    "o": ((72, 42, 26), "shoe"), "O": ((116, 74, 44), "shoe"),
}
OUTLINE = {
    "hair": (18, 12, 12), "skin": (96, 52, 34), "shirt": (78, 86, 114),
    "belt": (46, 26, 14), "pant": (12, 14, 22), "shoe": (32, 18, 10),
}
KW = dict(pal=PAL, outline=OUTLINE)

# ======================= VUE DE FACE (moitié gauche, symétrisée) =======================
HEAD_FRONT_HALF = [
    "......h.....hh.h",  # 0  épis
    ".....hHh..hhHHhH",  # 1
    "....hHHHhhHHjjHH",  # 2
    "...hHjjHHHHHHJhH",  # 3  mèches ondulées
    "...hHHJhHjjjHHHH",  # 4
    "..hHHHHHHHHJhHjj",  # 5
    "..hHjjHHHHHHHHHJ",  # 6
    "..hHHJhHHjjjHHHH",  # 7
    "..hHHHHHHHHJhHjH",  # 8
    "..hHhjjjHHHHHHJh",  # 9
    "..hHHhhSSShSSSSS",  # 10 mèche sur le front
    "..hHhSSSSSSSSSSS",  # 11
    "..sshSShhhhSSSSS",  # 12 sourcils épais
    "..sShSSSSSSSSSSS",  # 13
    "..sShSSSSewSSSSS",  # 14 yeux (reflet corrigé après symétrie)
    "..ssZSSSSeeSSSSS",  # 15
    "...sZSSLLSSSSSSs",  # 16 pommettes, ombre du nez
    "...zZSSSSSSSSSSS",  # 17
    "...zZzSSSSSSSZZZ",  # 18 moustache
    "...zZzzSSSSSZZmm",  # 19 bouche
    "....zZzzzzzzzzzz",  # 20 barbe du menton
    ".....kzZzzzzzzzz",  # 21
]
BODY_FRONT_HALF = [
    "...........ssssk",  # 22 cou
    ".........aBBbsSS",  # 23 col ouvert
    ".......bBBWBBasS",  # 24
    "......bBBBBBBBBa",  # 25 épaule
    ".....bWWbBBBBBBB",  # 26 manche
    ".....bWBaBBBBBBB",  # 27
    ".....bWBaBBBBBBB",  # 28
    ".....aaaabBBBBBB",  # 29 manche retroussée
    ".....sSsabBBBBBB",  # 30 avant-bras
    ".....sSsabbbbbbb",  # 31
    ".....sSLuUUUUUUU",  # 32 main, ceinture
    "......sQQQQQQQQq",  # 33
    "........QQQQQQq.",  # 34 jambes
    "........QQQQQQq.",  # 35
    "........OOOOOOo.",  # 36 chaussures
    ".......oOOOOOOo.",  # 37
]
# Cheveux : la moitié droite a ses propres mèches (sinon effet « papier peint » symétrique).
# Elle est écrite comme une moitié gauche, puis retournée.
HAIR_RIGHT_HALF = [
    "......h.....hh.h",  # 0
    ".....hHh..hhHHhH",  # 1
    "....hHHHhhHjjHHH",  # 2
    "...hHHHHjJhHHHHH",  # 3
    "...hjjHHHHHHHjjH",  # 4
    "..hHHJhHHjjjHHJh",  # 5
    "..hHHHHHHHHJhHHH",  # 6
    "..hHjjjHHHHHHjjH",  # 7
    "..hHHHJhHHjjHHHJ",  # 8
    "..hHHHHHHHHJhHHH",  # 9
]
HAIR_BACK_RIGHT_HALF = [
    "..hHjjHHHHHHjjjH",  # 10
    "..hHHJhHjjHHHHJh",  # 11
    "..sshHHHHJhHjjHH",  # 12
    "..sShjjHHHHHHJhH",  # 13
    "..sShHJhHjjjHHHH",  # 14
    "..sshHHHHHHJhHjj",  # 15
    "...hhHjjjHHHHHHJ",  # 16
    "....hhHHJhHHjjHH",  # 17
    ".....hhhHHHhhHHh",  # 18
]


def mirror_hair(rows, right_half, y0):
    """Remplace la moitié droite des lignes y0.. par right_half retournée."""
    out = list(rows)
    for i, r in enumerate(right_half):
        out[y0 + i] = out[y0 + i][:16] + r.ljust(16, ".")[:16][::-1]
    return out


FRONT = mirror(HEAD_FRONT_HALF + BODY_FRONT_HALF)
FRONT = mirror_hair(FRONT, HAIR_RIGHT_HALF, 0)
FRONT = shade_right(FRONT, [
    (16, 0, 10, {"J": "j", "j": "H"}),
    (26, 0, 21, {"H": "h"}),
    (24, 10, 21, {"S": "s", "L": "S", "z": "Z"}),
    (22, 22, 33, {"W": "B", "B": "b", "S": "s", "L": "S", "U": "u"}),
    (20, 33, 37, {"Q": "q", "O": "o"}),
])


def put(rows, x, y, ch):
    r = list(rows[y])
    r[x] = ch
    rows[y] = "".join(r)


# reflets des yeux du même côté (lumière haut-gauche), patte de boutonnage, boucle de ceinture
put(FRONT, 21, 14, "e"); put(FRONT, 20, 14, "w")
for y in range(25, 32):
    put(FRONT, 15, y, "b")
put(FRONT, 15, 32, "Y"); put(FRONT, 16, 32, "Y")

# ======================= VUE DE DOS =======================
HEAD_BACK_HALF = HEAD_FRONT_HALF[:10] + [
    "..hHHJhHHHjjHHHH",  # 10
    "..hHHHHHjJhHHjjH",  # 11
    "..sshjjHHHHHHHJh",  # 12 oreilles
    "..sShHJhHHjjjHHH",  # 13
    "..sShHHHHHHHJhHH",  # 14
    "..sshHjjjHHHHHjj",  # 15
    "...hhHHHJhHjjHHH",  # 16
    "....hhHHHHHHJhHH",  # 17
    ".....hhhHHHhhHHh",  # 18
    ".......hhhhhhhhh",  # 19 nuque
    "........ksZzzZzz",  # 20 barbe vue de dos (mâchoire)
    "........kssSSSSS",  # 21
]
BODY_BACK_HALF = [
    "...........sssss",  # 22
    "..........abbbbb",  # 23 col
    ".......bBBBBBBBB",  # 24
    "......bBBBBBBBBB",  # 25
] + BODY_FRONT_HALF[4:7] + [
    ".....aaaabBBBBBB",  # 29
    ".....sSsabBBBBBB",  # 30
    ".....sSsabbbbbbb",  # 31
    ".....sSLuUUUUUUU",  # 32
] + BODY_FRONT_HALF[11:]
BACK = mirror(HEAD_BACK_HALF + BODY_BACK_HALF)
BACK = mirror_hair(BACK, HAIR_RIGHT_HALF + HAIR_BACK_RIGHT_HALF, 0)
BACK = shade_right(BACK, [
    (16, 0, 15, {"J": "j", "j": "H"}),
    (25, 0, 19, {"H": "h"}),
    (20, 20, 21, {"S": "s", "z": "Z"}),
    (22, 22, 33, {"W": "B", "B": "b", "S": "s", "L": "S", "U": "u"}),
    (20, 33, 37, {"Q": "q", "O": "o"}),
])
for y in range(26, 31):   # pli central du dos
    put(BACK, 15, y, "b")

# ======================= PROFIL (regard à gauche) =======================
HEAD_SIDE = [".." + r for r in [
    "........h...hh.h",                   # 0  épis
    ".......hHh.hHHhHh",                  # 1
    ".....hhHHHhHjjHHHh",                 # 2
    "....hHHjjHHHHHJhHHh",                # 3
    "...hHHHHJhHjjjHHHjjh",               # 4
    "...hHjjHHHHHHHJhHHHHh",              # 5
    "..hhHHJhHHjjHHHHHjjjHh",             # 6
    "..hHHHHHHHHJhHjjHHHHJh",             # 7
    "..hHjjjHHHHHHHHJhHjjHHh",            # 8
    "..hhHHHJhHjjjHHHHHHJhHh",            # 9
    "...hSShhHHHHJhHHjjHHHhh",            # 10 mèche
    "...SSSSShHHjjHHHHHJhHHh",            # 11
    "..hhhhSSShHHHHJhHHHHHHh",            # 12 sourcil
    "..SSSSSSSSskHHHHHHjjjHh",            # 13
    "..ewSSSSSSskHHHHHHHHHh",             # 14 oeil, oreille
    "..eeSSSSSSssskHHHHHHHh",             # 15
    ".SSSSSSSSSsSskHHHHHHh",              # 16
    "SSSLSSSSSZsSskhHHHHh",               # 17 nez
    ".ZZZSSSSZZzsskhhHHh",                # 18 moustache
    "..mmZzzzzzzzkhhhh",                  # 19 bouche, barbe
    "..zZzzzzzzzzk",                      # 20
    "...zZzzzzzzk",                       # 21
]]
TORSO_SIDE = [
    "............sssss",                  # 22 cou
    "..........aBBBbbb",                  # 23 col
    ".........bWBBBBBBb",                 # 24
    ".........BBBBBBBBBb",                # 25
    ".........BBBBBBBBBb",                # 26
    ".........BBBBBBBBBb",                # 27
    ".........BBBBBBBBBb",                # 28
    ".........BBBBBBBBBb",                # 29
    ".........bBBBBBBBBb",                # 30
    ".........bbbbbbbbbb",                # 31
    "..........uUUUUUUu",                 # 32 ceinture
]
ARM_SIDE = [  # bras vu de profil (posé par-dessus le torse)
    "bWWWb",
    "bWBBb",
    "bWBBb",
    "bWBBb",
    "aaaaa",   # manche retroussée
    ".kSsk",
    ".kSsk",
    ".kLsk",
]
LEG_NEAR = [".QQQq", ".QQQq", ".QQQq", "OOOOo", "OOOOo"]
LEG_FAR = [".qqqq", ".qqqq", ".qqqq", "ooooo", "ooooo"]
LEG_SHEAR = {"fwd": [0, 0, -1, -2, -2], "back": [0, 1, 2, 2, 2]}


def side_base(pose=0):
    g = blank()
    stamp(g, pad(HEAD_SIDE + TORSO_SIDE), 0, 0)
    if pose == 0:
        stamp(g, LEG_FAR, 13, 33)
        stamp(g, LEG_NEAR, 10, 33)
    elif pose == 1:
        stamp(g, LEG_FAR, 13, 33, LEG_SHEAR["back"])
        stamp(g, LEG_NEAR, 10, 33, LEG_SHEAR["fwd"])
    else:
        stamp(g, LEG_FAR, 12, 33, LEG_SHEAR["fwd"])
        stamp(g, LEG_NEAR, 11, 33, LEG_SHEAR["back"])
    return g


def side_frame(pose):
    g = side_base(pose)
    shear = {0: None,
             1: [0, 0, 0, 0, 1, 1, 2, 2],      # bras proche vers l'arrière
             2: [0, 0, 0, 0, -1, -1, -2, -2]}[pose]
    stamp(g, ARM_SIDE, 12, 25, shear)
    return ["".join(r) for r in g]


# ======================= TENDRE LE BRAS =======================
# Profil : bras proche levé à 45° puis tendu à l'horizontale, main ouverte.
ARM_REACH_SIDE_1 = [
    "......bWWWa",
    ".....bWBBa.",
    "....bWBBa..",
    "...aaaaa...",
    "..kSSsk....",
    "..kSLk.....",
]
ARM_REACH_SIDE_2 = [
    "....bbbbbbbbbb",
    "kSSaWWWWWWWWBb",
    "kSLaBBBBBBBBBb",
    "kSSabbbbbbbbbb",
    ".kk...........",
]


def side_reach(step):
    g = side_base(0)
    if step == 1:
        stamp(g, ARM_REACH_SIDE_1, 6, 25)
        hand = (8, 30)
    else:
        stamp(g, ARM_REACH_SIDE_2, 1, 24)
        hand = (2, 26)
    return ["".join(r) for r in g], hand


# Face : le bras droit du perso (à gauche de l'écran) part vers l'avant et vers le bas,
# raccourci par la perspective ; la main grossit un peu.
ARM_REACH_FRONT_1 = [   # posé en x=3
    "..bWWa",
    ".bWBBa",
    ".bWBa.",
    "aaaaa.",
    "sSSs..",
    "sLSs..",
    ".ss...",
]
ARM_REACH_FRONT_2 = [   # posé en x=1
    "....bWWa",
    "...bWWBa",
    "..bWWBa.",
    ".bWWBa..",
    ".aaaaa..",
    "ksSLs...",
    "ksSSsk..",
    ".ksSsk..",
    "..kk....",
]


def erase(rows, x0, y0, x1, y1, fill="."):
    out = [list(r) for r in rows]
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            out[y][x] = fill
    return out


def front_reach(step):
    g = erase(FRONT, 5, 26, 7, 33)
    for y in range(26, 32):          # bord du torse dégagé par le bras
        g[y][8] = "b"
    if step == 1:
        stamp(g, ARM_REACH_FRONT_1, 3, 26)
        hand = (4, 31)
    else:
        stamp(g, ARM_REACH_FRONT_2, 1, 26)
        hand = (3, 32)
    return ["".join(r) for r in g], hand


# Dos : le bras droit du perso (à droite de l'écran) se lève vers l'avant ;
# en vue 3/4, « devant » = plus haut à l'écran, la main passe au niveau de l'oreille.
ARM_REACH_BACK_1 = [
    "....kSk",
    "...kSLsk",
    "...aaaa.",
    "..bBBa..",
    ".bWBa...",
    "bWBb....",
]
ARM_REACH_BACK_2 = [
    "...kSk.",
    "..kSLsk",
    "..kSSsk",
    "..aaaaa",
    "..bWBa.",
    "..bWBa.",
    ".bWBa..",
    ".bWBa..",
    "bWBa...",
]


def back_reach(step):
    g = erase(BACK, 24, 26, 27, 33)
    for y in range(26, 32):
        g[y][23] = "b"
    if step == 1:
        stamp(g, ARM_REACH_BACK_1, 23, 21)
        hand = (28, 22)
    else:
        stamp(g, ARM_REACH_BACK_2, 23, 17)
        hand = (27, 18)
    return ["".join(r) for r in g], hand


# ======================= SORTIES =======================
ORDER = ["bas", "gauche", "droite", "haut"]
BG = (176, 150, 104, 255)
S = 6


def flip_hand(h):
    return (W - 1 - h[0], h[1])


def save_sheet(frames, name):
    """frames[dir] = liste d'images ; écrit la planche 1x et la x6."""
    n = len(frames["bas"])
    sheet = Image.new("RGBA", (W * n, H * 4), (0, 0, 0, 0))
    for j, d in enumerate(ORDER):
        for i, f in enumerate(frames[d]):
            sheet.paste(f, (i * W, j * H))
    sheet.save(OUT / f"{name}.png")
    big = Image.new("RGBA", sheet.size, BG)
    big.alpha_composite(sheet)
    big.resize((sheet.width * S, sheet.height * S), Image.NEAREST).save(OUT / f"{name}_x6.png")


def save_gif(frames, name, seq, duration):
    """Gif agrandi des 4 directions côte à côte, frames jouées dans l'ordre seq."""
    gif, padx = [], 6
    for k in seq:
        c = Image.new("RGBA", ((W + padx) * 4 + padx, H + 8), BG)
        for j, d in enumerate(ORDER):
            c.alpha_composite(frames[d][k], (padx + j * (W + padx), 4))
        gif.append(c.resize((c.width * S, c.height * S), Image.NEAREST).convert("RGB"))
    gif[0].save(OUT / f"{name}.gif", save_all=True, append_images=gif[1:], duration=duration, loop=0)


def build():
    # --- marche ---
    walk = {
        "bas": walk_front(FRONT, **KW),
        "haut": walk_front(BACK, **KW),
        "gauche": [render(side_frame(p), **KW) for p in (0, 1, 2)],
    }
    walk["droite"] = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in walk["gauche"]]
    walk = {k: [with_shadow(f) for f in v] for k, v in walk.items()}
    save_sheet(walk, "collegue02_sheet")
    save_gif(walk, "collegue02_walk", [0, 1, 0, 2], 170)

    # --- tendre le bras ---
    act, hands = {}, {}
    for d, fn in (("bas", front_reach), ("haut", back_reach), ("gauche", side_reach)):
        res = [fn(s) for s in (1, 2)]
        act[d] = [with_shadow(render(r, **KW)) for r, _ in res]
        hands[d] = [h for _, h in res]
    act["droite"] = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in act["gauche"]]
    hands["droite"] = [flip_hand(h) for h in hands["gauche"]]
    # gif : neutre -> mi-course -> tendu (tenu) -> mi-course
    neutral = {d: walk[d][0] for d in ORDER}
    anim = {d: [neutral[d]] + act[d] for d in ORDER}
    save_sheet(act, "collegue02_action")
    save_gif(anim, "collegue02_action", [0, 1, 2, 2, 2, 1], 140)
    (OUT / "collegue02_mains.json").write_text(json.dumps(hands, indent=1) + "\n")


if __name__ == "__main__":
    build()
    print("OK")

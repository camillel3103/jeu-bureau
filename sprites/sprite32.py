"""OBSOLÈTE (gardé pour mémoire) : moteur de sprites 32x40 « chibi 16 bits » + ancien personnage n°1.
Remplacé par perso48.py (personnages détaillés 48x64).

Principe :
  - chaque vue (face, dos, profil) est décrite en texte, une lettre = une couleur ;
  - face et dos : on dessine la moitié gauche, elle est symétrisée puis ombrée à droite
    (lumière venant du haut-gauche) ;
  - le contour est ajouté automatiquement, teinté selon la matière (contour « sélectif ») ;
  - les cycles de marche sont obtenus par déplacement de régions (jambes, bras).
Sorties : <nom>_sheet.png (1x), <nom>_sheet_x6.png, <nom>_walk.gif
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent
W, H = 32, 40

# lettre -> (couleur, matière)
PAL = {
    # cheveux
    "h": ((46, 37, 34), "hair"), "H": ((70, 56, 52), "hair"),
    "j": ((107, 93, 87), "hair"), "J": ((140, 127, 120), "hair"),
    # peau
    "k": ((138, 80, 56), "skin"), "s": ((192, 126, 90), "skin"),
    "S": ((224, 164, 124), "skin"), "L": ((242, 195, 156), "skin"),
    # visage
    "g": ((74, 61, 58), "skin"), "w": ((255, 255, 255), "skin"),
    "e": ((42, 22, 16), "skin"), "m": ((110, 44, 38), "skin"),
    "t": ((247, 241, 232), "skin"),
    # polo
    "n": ((22, 29, 48), "polo"), "N": ((38, 49, 77), "polo"),
    "M": ((54, 70, 108), "polo"), "c": ((16, 22, 42), "polo"),
    # pantalon
    "q": ((138, 116, 84), "pant"), "Q": ((173, 150, 111), "pant"),
    "R": ((201, 179, 138), "pant"),
    # chaussures
    "o": ((58, 36, 24), "shoe"), "O": ((92, 59, 39), "shoe"),
}
OUTLINE = {
    "hair": (20, 14, 12), "skin": (74, 38, 24), "polo": (10, 14, 24),
    "pant": (78, 62, 42), "shoe": (28, 16, 10),
}


def mirror(half_rows):
    """16 colonnes gauche -> 32 colonnes symétriques."""
    return [r.ljust(16, ".")[:16] + r.ljust(16, ".")[:16][::-1] for r in half_rows]


def shade_right(rows, rules):
    """Assombrit le côté droit : rules = [(col_min, row_min, row_max, {a: b})]."""
    out = []
    for y, r in enumerate(rows):
        r = list(r)
        for x, ch in enumerate(r):
            for cmin, ymin, ymax, mp in rules:
                if x >= cmin and ymin <= y <= ymax and ch in mp:
                    r[x] = mp[ch]
                    break
        out.append("".join(r))
    return out


def pad(rows):
    return [r.ljust(W, ".")[:W] for r in rows]


# ======================= VUE DE FACE =======================
HEAD_FRONT_HALF = [
    "................",  # 0
    "..........hhhhhh",  # 1
    ".......hhhHHHHHH",  # 2
    ".....hhHHHHjjHHH",  # 3
    "....hHHHHjjJjHHH",  # 4
    "...hHHHHjjHHHHHH",  # 5
    "...hHHHHHHHHHHHH",  # 6
    "..hHHHHHHHHHHHHH",  # 7
    "..hHHHHhhhHHHHHH",  # 8
    "..hHHhSSShhhSSSS",  # 9  front de dégarni léger + mèche
    "...hHsSSSSSSSSSS",  # 10
    "...hjSSgggggggSS",  # 11 monture haut
    "..ssjSSgSwSSSSgg",  # 12
    "..sSjSSgSSeeSSgS",  # 13 yeux plissés (sourire)
    "..sShSSgSeSSeSgS",  # 14
    "..ssSSSggggggggS",  # 15 monture bas
    "...sSSLLSSSSSSSs",  # 16 pommettes
    "...sSSSSmSSSSSSS",  # 17 coin de bouche
    "...ksSSSSmtttttt",  # 18 dents
    "....ksSSSSmmmmmm",  # 19
    ".....kssSSSSSSSS",  # 20
    ".......kksssssss",  # 21
]
BODY_FRONT_HALF = [
    "............ssss",  # 22 cou
    "..........cMMsSS",  # 23 col
    ".......nNNNcMMcS",  # 24
    "......nnNNNNNcMc",  # 25 épaule
    ".....nMnNNNNNNNc",  # 26 manche
    ".....nMnNNNNNNNc",  # 27
    ".....sSnNNNNNNNN",  # 28 avant-bras
    ".....sSnNNNNNNNN",  # 29
    ".....sSnNNNNNNNN",  # 30
    ".....SSnnnnnnnnn",  # 31 bas du polo
    ".....sSqQQQQQQQQ",  # 32 main
    "......sQQQQQQQQq",  # 33
    "........QQQQQQq.",  # 34 jambes
    "........QQQQQQq.",  # 35
    "........OOOOOOo.",  # 36 chaussures
    ".......oOOOOOOo.",  # 37
]
FRONT = mirror(HEAD_FRONT_HALF + BODY_FRONT_HALF)
FRONT = shade_right(FRONT, [
    (16, 0, 10, {"j": "H", "J": "j"}),
    (26, 0, 21, {"H": "h"}),
    (24, 9, 21, {"S": "s", "L": "S"}),
    (22, 22, 33, {"N": "n", "M": "N", "S": "s"}),
    (20, 32, 37, {"Q": "q", "O": "o"}),
])
# patte de boutonnage du polo, légèrement décalée
FRONT = [r[:15] + ("c" if 24 <= y <= 27 else r[15]) + r[16:] for y, r in enumerate(FRONT)]

# ======================= VUE DE DOS =======================
HEAD_BACK_HALF = HEAD_FRONT_HALF[:9] + [
    "..hHHHHjHHHHHHHH",  # 9
    "..hHHHjHHHHjHHHH",  # 10
    "..hHHHHHHHHHHHHH",  # 11
    "..sshHHHHjHHHHHH",  # 12 oreilles
    "..sSgHHHHHHHHHHH",  # 13 branche de lunettes
    "..sShHHHHHHHjHHH",  # 14
    "..sshHHHHHHHHHHH",  # 15
    "...hhHHHHHHHHHHH",  # 16
    "....hhhHHHHHHHHH",  # 17
    ".....hhhhHHhHHhH",  # 18
    ".......hhhhhshhs",  # 19 nuque dégradée
    "........kssSSSSS",  # 20
    "........kssSSSSS",  # 21
]
BODY_BACK_HALF = [
    "..........ssssss",  # 22
    "..........cMMMMM",  # 23 col
    ".......nNNNMMMMM",  # 24
    "......nnNNNNNNNN",  # 25
] + BODY_FRONT_HALF[4:]
BACK = mirror(HEAD_BACK_HALF + BODY_BACK_HALF)
BACK = shade_right(BACK, [
    (16, 0, 12, {"j": "H", "J": "j"}),
    (25, 0, 19, {"H": "h"}),
    (20, 20, 21, {"S": "s"}),
    (22, 22, 33, {"N": "n", "M": "N", "S": "s"}),
    (20, 32, 37, {"Q": "q", "O": "o"}),
])

# ======================= PROFIL (regard à gauche) =======================
HEAD_SIDE = [".." + r for r in [
    "",                                   # 0
    "..........hhhhhhh",                  # 1
    ".......hhhHHHHHHHhh",                # 2
    ".....hhHHHHjjjHHHHHh",               # 3
    "....hHHHHjjJjjHHHHHHh",              # 4
    "...hHHHjjHHHHHHHHHHHHh",             # 5
    "...hHHHHHHHHHHjHHHHHHHh",            # 6
    "...hHHHHHHHHHHHHHHHHHHHh",           # 7
    "...hhhhHHHHHHHHHHjHHHHHh",           # 8
    "...SSSShhHHHHHHHHHHHHHHh",           # 9
    "...LSSSSShHHHHHHHHHHHHHh",           # 10
    "..gggggSSSShHHHHHHHHHHHh",           # 11 monture
    "..gwSSggggggsHHHHHHHHHHh",           # 12 branche -> oreille
    "..gSeSgSSSSssskHHHHHHHHh",           # 13 oeil
    "..geSegSSSSsSskHHHHHHHh",            # 14
    ".SgggggSSSSsSskHHHHHHh",             # 15
    "SSSSLLSSSSSssskhHHHHh",              # 16 nez
    ".sSSSSSSSSSSSskhhHHh",               # 17
    "..mtttSSSSSSSSshhhh",                # 18 sourire
    "...mmmSSSSSSSSsk",                   # 19
    "....ksSSSSSSSsk",                    # 20
    ".....kkssssskk",                     # 21
]]
TORSO_SIDE = [
    "............sssss",                  # 22 cou
    "..........cMMMNNNn",                 # 23
    ".........MNNNNNNNNn",                # 24
    ".........NNNNNNNNNNn",               # 25
    ".........NNNNNNNNNNn",               # 26
    ".........NNNNNNNNNNn",               # 27
    ".........NNNNNNNNNNn",               # 28
    ".........NNNNNNNNNNn",               # 29
    ".........NNNNNNNNNNn",               # 30
    ".........nnnnnnnnnnn",               # 31
    "..........QQQQQQQQq",                # 32
]
ARM_SIDE = [  # bras vu de profil (posé par-dessus le torse)
    "nMMMn",
    "nMMNn",
    "nnnnn",
    ".kSsk",
    ".kSsk",
    ".kLsk",
    ".kSsk",
]
LEG_NEAR = [".QQQq", ".QQQq", ".QQQq", "OOOOo", "OOOOo"]
LEG_FAR = [".qqqq", ".qqqq", ".qqqq", "ooooo", "ooooo"]


def blank():
    return [["."] * W for _ in range(H)]


def stamp(grid, pattern, x0, y0, shear=None):
    for dy, row in enumerate(pattern):
        dx0 = shear[dy] if shear else 0
        for dx, ch in enumerate(row):
            if ch != ".":
                x, y = x0 + dx + dx0, y0 + dy
                if 0 <= x < W and 0 <= y < H:
                    grid[y][x] = ch


def side_frame(pose):
    g = blank()
    stamp(g, pad(HEAD_SIDE + TORSO_SIDE), 0, 0)
    # jambes : pose 0 = debout, 1 = jambe proche devant, 2 = jambe proche derrière
    fwd, back = [0, 0, -1, -2, -2], [0, 1, 2, 2, 2]
    if pose == 0:
        stamp(g, LEG_FAR, 13, 33)
        stamp(g, LEG_NEAR, 10, 33)
        arm_shear = None
    elif pose == 1:
        stamp(g, LEG_FAR, 13, 33, back)
        stamp(g, LEG_NEAR, 10, 33, fwd)
        arm_shear = [0, 0, 0, 1, 1, 2, 2]   # bras proche vers l'arrière
    else:
        stamp(g, LEG_FAR, 12, 33, fwd)
        stamp(g, LEG_NEAR, 11, 33, back)
        arm_shear = [0, 0, 0, -1, -1, -2, -2]  # bras proche vers l'avant
    stamp(g, ARM_SIDE, 12, 25, arm_shear)
    return ["".join(r) for r in g]


# ======================= RENDU =======================
def render(rows, pal=None, outline=None):
    """Texte -> image RGBA avec contour sélectif. pal/outline : palette du personnage."""
    pal = pal or PAL
    outline = outline or OUTLINE
    lum = {m: sum(c) for m, c in outline.items()}
    rows = pad(rows) + ["." * W] * (H - len(rows))
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mat = [[None] * W for _ in range(H)]
    for y, r in enumerate(rows[:H]):
        for x, ch in enumerate(r):
            if ch != ".":
                col, m = pal[ch]
                img.putpixel((x, y), col + (255,))
                mat[y][x] = m
    # contour sélectif : pixel vide touchant un pixel plein -> teinte la plus sombre voisine
    for y in range(H):
        for x in range(W):
            if mat[y][x] is None:
                neigh = [mat[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                         if 0 <= x + dx < W and 0 <= y + dy < H and mat[y + dy][x + dx]]
                if neigh:
                    m = min(neigh, key=lambda k: lum[k])
                    img.putpixel((x, y), outline[m] + (255,))
    return img


def shift_region(img, box, dy=0, dx=0):
    """Déplace une zone rectangulaire (x0,y0,x1,y1) ; ce qu'elle découvre devient transparent."""
    out = img.copy()
    region = img.crop(box)
    ImageDraw.Draw(out).rectangle([box[0], box[1], box[2] - 1, box[3] - 1], fill=(0, 0, 0, 0))
    out.alpha_composite(region, (box[0] + dx, box[1] + dy))
    return out


def walk_front(rows, **kw):
    base = render(rows, **kw)
    # pas A : jambe droite (écran) levée, bras gauche avancé ; pas B : symétrique
    a = shift_region(base, (16, 34, 26, 39), dy=-1)
    a = shift_region(a, (3, 26, 8, 35), dy=-1)
    b = shift_region(base, (6, 34, 16, 39), dy=-1)
    b = shift_region(b, (24, 26, 29, 35), dy=-1)
    return [base, a, b]


def with_shadow(img):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(out).ellipse([7, 35, 24, 39], fill=(0, 0, 0, 70))
    out.alpha_composite(img)
    return out


def build_sheet(name):
    frames = {
        "bas": walk_front(FRONT),
        "haut": walk_front(BACK),
        "gauche": [render(side_frame(p)) for p in (0, 1, 2)],
    }
    frames["droite"] = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in frames["gauche"]]
    order = ["bas", "gauche", "droite", "haut"]
    frames = {k: [with_shadow(f) for f in v] for k, v in frames.items()}

    sheet = Image.new("RGBA", (W * 3, H * 4), (0, 0, 0, 0))
    for j, d in enumerate(order):
        for i, f in enumerate(frames[d]):
            sheet.paste(f, (i * W, j * H))
    sheet.save(OUT / f"{name}_sheet.png")

    S = 6
    bg = (176, 150, 104, 255)   # sol « terre battue » comme la référence
    big = Image.new("RGBA", sheet.size, bg)
    big.alpha_composite(sheet)
    big = big.resize((sheet.width * S, sheet.height * S), Image.NEAREST)
    big.save(OUT / f"{name}_sheet_x6.png")

    gif = []
    padx = 6
    for k in [0, 1, 0, 2]:
        c = Image.new("RGBA", ((W + padx) * 4 + padx, H + 8), bg)
        for j, d in enumerate(order):
            c.alpha_composite(frames[d][k], (padx + j * (W + padx), 4))
        gif.append(c.resize((c.width * S, c.height * S), Image.NEAREST).convert("RGB"))
    gif[0].save(OUT / f"{name}_walk.gif", save_all=True, append_images=gif[1:],
                duration=170, loop=0)


if __name__ == "__main__":
    # Obsolète (chibi 32x40 abandonné) : collegue01 est désormais produit par collegue01.py.
    # Ne pas régénérer ici, cela écraserait les planches actuelles.
    print("sprite32.py est obsolète : lancer collegue01.py")

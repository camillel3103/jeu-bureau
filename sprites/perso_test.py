"""Sprite de test 16x24 : ingénieur barbu à lunettes, chemise bleue.

Génère :
  - perso_test_sheet.png    : planche 1x (3 colonnes x 4 lignes : bas, gauche, droite, haut)
  - perso_test_sheet_x8.png : même planche agrandie x8 avec grille
  - perso_test_walk.gif     : marche animée dans les 4 directions, x8
"""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent
W, H = 16, 24

PAL = {
    ".": None,
    "K": (34, 24, 28),      # contour
    "H": (92, 58, 38),      # cheveux / barbe
    "h": (128, 84, 54),     # reflet cheveux
    "B": (74, 46, 30),      # barbe
    "S": (242, 194, 155),   # peau
    "s": (214, 152, 114),   # peau ombre
    "G": (30, 30, 40),      # monture lunettes
    "g": (196, 226, 240),   # verre
    "E": (30, 30, 40),      # oeil
    "C": (66, 114, 186),    # chemise
    "c": (44, 80, 136),     # chemise ombre
    "P": (78, 78, 92),      # pantalon
    "p": (56, 56, 68),      # pantalon ombre
    "O": (40, 30, 26),      # chaussures
}

# ---------- TÊTES (lignes 0-12) ----------
HEAD_DOWN = [
    "................",
    "....KKKKKKKK....",
    "...KHHhhhHHHK...",
    "..KHhhHHHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KHHSSSSSSHHK..",
    "..KHSSSSSSSSHK..",
    "..KHGGGSSGGGHK..",
    "..KSgEgGGgEgSK..",
    "..KsSSSSSSSSsK..",
    "..KBSSSssSSSBK..",
    "...KBBBssBBBK...",
    "....KBBBBBBK....",
]
HEAD_UP = [
    "................",
    "....KKKKKKKK....",
    "...KHHhhhHHHK...",
    "..KHhhHHHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KHHHHHHHHHHK..",
    "..KGHHHHHHHHGK..",
    "..KsHHHHHHHHsK..",
    "..KsHHHHHHHHsK..",
    "...KHHHHHHHHK...",
    "....KHHHHHHK....",
    "....KsSSSSsK....",
]
HEAD_LEFT = [
    "................",
    "....KKKKKKK.....",
    "...KHHhhhHHK....",
    "..KHhhHHHHHHK...",
    "..KHHHHHHHHHHK..",
    "..KSSSHHHHHHHK..",
    "..KSSSSSHHHHHK..",
    "..KGGGGGGGHHHK..",
    "..KgEGSSsHHHHK..",
    ".KSSSSSSsHHHHK..",
    "..KBSSSSBHHHK...",
    "..KBsBBBBBHK....",
    "...KBBBBBBK.....",
]

# ---------- TORSES (lignes 13-18) ----------
# deux variantes de bras : 'a' main gauche (écran) basse, 'b' main droite basse, 'n' neutre
TORSO_DOWN = {
    "n": [
        "...KCCKSSKCCK...",
        "..KCCCCKKCCCCK..",
        ".KCCCCCCCCCCCCK.",
        ".KcKCCCCCCCCKcK.",
        ".KcKCCCCCCCCKcK.",
        ".KSKcccccccсKSK.".replace("с", "c"),
    ],
    "a": [
        "...KCCKSSKCCK...",
        "..KCCCCKKCCCCK..",
        ".KCCCCCCCCCCCCK.",
        ".KcKCCCCCCCCKcK.",
        ".KcKCCCCCCCCKSK.",
        ".KSKccccccccKK..",
    ],
    "b": [
        "...KCCKSSKCCK...",
        "..KCCCCKKCCCCK..",
        ".KCCCCCCCCCCCCK.",
        ".KcKCCCCCCCCKcK.",
        ".KSKCCCCCCCCKcK.",
        "..KKccccccccKSK.",
    ],
}
TORSO_UP = {
    k: [v[0].replace("KSSK", "CCCC").replace("KCC", "KCC")] + v[1:]
    for k, v in TORSO_DOWN.items()
}
for k in TORSO_UP:
    TORSO_UP[k][1] = "..KCCCCCCCCCCK.."

TORSO_LEFT = {
    "n": [
        ".....KSSSK......",
        "...KCCCCCCCK....",
        "..KCCCCCCCCCK...",
        "..KCCCcCCCCCK...",
        "..KCCCcCCCCCK...",
        "..KCCCSCCCCCK...",
    ],
    "a": [  # bras vers l'avant
        ".....KSSSK......",
        "...KCCCCCCCK....",
        "..KCCCCCCCCCK...",
        ".KcCCCCCCCCCK...",
        ".KScCCCCCCCCK...",
        "..KKCCCCCCCCK...",
    ],
    "b": [  # bras vers l'arrière
        ".....KSSSK......",
        "...KCCCCCCCK....",
        "..KCCCCCCCCCK...",
        "..KCCCCCCCCcK...",
        "..KCCCCCCCCcSK..",
        "..KCCCCCCCCKK...",
    ],
}

# ---------- JAMBES (lignes 19-23) ----------
LEGS_FRONT = {
    "n": [
        "...KPPPPPPPPK...",
        "...KPPPpPPPPK...",
        "...KPPPKKPPPK...",
        "...KOOOKKOOOK...",
        "....KKK..KKK....",
    ],
    "a": [  # jambe gauche (écran) en avant, droite levée
        "...KPPPPPPPPK...",
        "...KPPPpPPPPK...",
        "...KPPPKKOOOK...",
        "...KPPPK.KKK....",
        "...KOOOK........",
    ],
    "b": [
        "...KPPPPPPPPK...",
        "...KPPPpPPPPK...",
        "...KOOOKKPPPK...",
        "....KKK.KPPPK...",
        "........KOOOK...",
    ],
}
LEGS_LEFT = {
    "n": [
        "...KPPPPPPPK....",
        "...KPPPPPPPK....",
        "...KPPPPPPPK....",
        "..KOOOOOOOOK....",
        "..KKKKKKKKKK....",
    ],
    "a": [
        "...KPPPPPPPK....",
        "..KPPPKPPPPPK...",
        ".KPPPK..KPPPK...",
        "KOOOK...KOOOK...",
        "KKKKK...KKKKK...",
    ],
    "b": [
        "...KPPPPPPPK....",
        "...KPPpPPPPK....",
        "...KPPPKPPPK....",
        "..KOOOKOOOK.....",
        "..KKKKKKKKK.....",
    ],
}


def build(head, torso, legs):
    rows = head + torso + legs
    assert len(rows) == H, len(rows)
    for r in rows:
        assert len(r) == W, (r, len(r))
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            col = PAL[ch]
            if col:
                img.putpixel((x, y), col + (255,))
    return img


def bob(img):
    """Décale le haut du corps d'1 px vers le haut sur les pas (rebond)."""
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    top = img.crop((0, 0, W, 19))
    bottom = img.crop((0, 19, W, H))
    out.paste(top, (0, -1))
    out.paste(bottom, (0, 19))
    # recolle le bas de la chemise sur la ceinture
    out.paste(img.crop((0, 18, W, 19)), (0, 18), img.crop((0, 18, W, 19)))
    return out


frames = {}
# bas : neutre, pas A, pas B (bras opposé à la jambe)
frames["bas"] = [
    build(HEAD_DOWN, TORSO_DOWN["n"], LEGS_FRONT["n"]),
    build(HEAD_DOWN, TORSO_DOWN["b"], LEGS_FRONT["a"]),
    build(HEAD_DOWN, TORSO_DOWN["a"], LEGS_FRONT["b"]),
]
frames["haut"] = [
    build(HEAD_UP, TORSO_UP["n"], LEGS_FRONT["n"]),
    build(HEAD_UP, TORSO_UP["b"], LEGS_FRONT["a"]),
    build(HEAD_UP, TORSO_UP["a"], LEGS_FRONT["b"]),
]
frames["gauche"] = [
    build(HEAD_LEFT, TORSO_LEFT["n"], LEGS_LEFT["n"]),
    build(HEAD_LEFT, TORSO_LEFT["b"], LEGS_LEFT["a"]),
    build(HEAD_LEFT, TORSO_LEFT["a"], LEGS_LEFT["b"]),
]
frames["droite"] = [f.transpose(Image.FLIP_LEFT_RIGHT) for f in frames["gauche"]]

ORDER = ["bas", "gauche", "droite", "haut"]

# planche 1x
sheet = Image.new("RGBA", (W * 3, H * 4), (0, 0, 0, 0))
for j, d in enumerate(ORDER):
    for i, f in enumerate(frames[d]):
        sheet.paste(f, (i * W, j * H))
sheet.save(OUT / "perso_test_sheet.png")

# planche x8 avec fond et grille
S = 8
big = Image.new("RGBA", sheet.size, (200, 196, 186, 255))
big.alpha_composite(sheet)
big = big.resize((sheet.width * S, sheet.height * S), Image.NEAREST)
d = ImageDraw.Draw(big)
for x in range(0, big.width, S * W):
    d.line([(x, 0), (x, big.height)], fill=(150, 146, 136), width=2)
for y in range(0, big.height, S * H):
    d.line([(0, y), (big.width, y)], fill=(150, 146, 136), width=2)
big.save(OUT / "perso_test_sheet_x8.png")

# GIF : 4 directions côte à côte, cycle neutre, A, neutre, B
CYCLE = [0, 1, 0, 2]
gif_frames = []
pad = 4
for k in CYCLE:
    canvas = Image.new("RGBA", ((W + pad) * 4 + pad, H + 2 * pad), (200, 196, 186, 255))
    for j, dname in enumerate(ORDER):
        f = frames[dname][k]
        if k != 0:
            f = bob(f)
        canvas.alpha_composite(f, (pad + j * (W + pad), pad))
    gif_frames.append(canvas.resize((canvas.width * S, canvas.height * S), Image.NEAREST).convert("P"))
gif_frames[0].save(
    OUT / "perso_test_walk.gif", save_all=True, append_images=gif_frames[1:],
    duration=160, loop=0, disposal=2,
)
print("OK")

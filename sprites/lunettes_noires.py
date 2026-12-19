"""Lunettes noires des agents (niveau 8, regard complice de la fin) : portraits de Jean-Michel et de Michel
avec des lunettes de soleil, dessinées en texte par-dessus les portraits existants.

Sorties :
- collegue01_portraits_lunettes.png, collegue13_portraits_lunettes.png : mêmes planches que les portraits
  (6 expressions de 64x81), lunettes posées à la même place sur chaque case ;
- *_x4.png : contrôle agrandi ;
- etoile_lunettes.png (+ _x8) : étoile de 7x7 qui scintille sur les lunettes (animée par le jeu).

Positions (coin haut gauche des lunettes dans la case 64x81) relevées sur l'expression « joie » :
Jean-Michel garde ses lunettes rondes en dessous (les verres noirs les couvrent), Michel a les yeux plus haut.
"""
from pathlib import Path
from PIL import Image

ICI = Path(__file__).parent
CASE_W, CASE_H = 64, 81

PAL = {
    "k": (14, 14, 20, 255),      # monture
    "K": (40, 42, 54, 255),      # monture, reflet
    "v": (24, 26, 36, 255),      # verre
    "V": (46, 50, 70, 255),      # verre, haut (dégradé)
    "r": (96, 104, 138, 255),    # reflet en diagonale
    "w": (200, 208, 230, 255),   # point de lumière
}
# 32 x 10 : deux verres trapézoïdaux (plus larges en haut), pont, branches qui filent vers les tempes
LUNETTES = [
    "kkKKKKKKKKKKKkkkkkkKKKKKKKKKKKkk",
    "kkVVVVVVVVVVVVkKkkVVVVVVVVVVVVkk",
    ".kVwrVVVVVVVVVk..kVwrVVVVVVVVVk.",
    ".kVrvvvvvvvvvvk..kVrvvvvvvvvvvk.",
    ".kvvvvvvvvvvvvk..kvvvvvvvvvvvvk.",
    ".kvvvvvvvvrvvvk..kvvvvvvvvrvvvk.",
    "..kvvvvvvrvvvk....kvvvvvvrvvvk..",
    "..kvvvvvvvvvvk....kvvvvvvvvvvk..",
    "...kkvvvvvvkk......kkvvvvvvkk...",
    ".....kkkkkk..........kkkkkk.....",
]
ETOILE = [
    "...w...",
    "...w...",
    "..wYw..",
    "wwYYYww",
    "..wYw..",
    "...w...",
    "...w...",
]
PAL_ETOILE = {"w": (255, 255, 255, 190), "Y": (255, 255, 255, 255)}

# collègue : (x, y) des lunettes dans la case
AGENTS = {"01": (16, 39), "13": (16, 33)}


def poser(im, motif, pal, x0, y0):
    for y, ligne in enumerate(motif):
        for x, c in enumerate(ligne):
            if c in pal:
                im.putpixel((x0 + x, y0 + y), pal[c])


def main():
    for num, (x, y) in AGENTS.items():
        src = Image.open(ICI / f"collegue{num}_portraits.png").convert("RGBA")
        out = src.copy()
        for case in range(src.width // CASE_W):
            poser(out, LUNETTES, PAL, case * CASE_W + x, y)
        out.save(ICI / f"collegue{num}_portraits_lunettes.png")
        out.resize((out.width * 4, out.height * 4), Image.NEAREST).save(ICI / f"collegue{num}_portraits_lunettes_x4.png")
    et = Image.new("RGBA", (7, 7), (0, 0, 0, 0))
    poser(et, ETOILE, PAL_ETOILE, 0, 0)
    et.save(ICI / "etoile_lunettes.png")
    et.resize((56, 56), Image.NEAREST).save(ICI / "etoile_lunettes_x8.png")


if __name__ == "__main__":
    main()

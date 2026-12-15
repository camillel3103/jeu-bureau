"""Effets graphiques partagés (texte -> pixels).

zZ du sommeil : petit « z » puis grand « Z » qui montent en diagonale.
  effet_zz.png    3 frames de 16x16 (1x, pour le moteur), effet_zz_x4.png (aperçu)
Le moteur affiche l'effet au point d'ancrage donné par le personnage (collegueNN_dodo.json).
"""
from pathlib import Path
from PIL import Image

OUT = Path(__file__).parent
COULEUR_ZZ = (70, 82, 128)
PETIT_Z = ["zzzz", "..z.", ".z..", "zzzz"]
GRAND_Z = ["ZZZZZ", "...Z.", "..Z..", ".Z...", "ZZZZZ"]
# portrait : grand Z en haut à droite, petit z en bas à gauche (comme la référence)
ZZ_PORTRAIT = [
    "....ZZZZZ",
    ".......Z.",
    "......Z..",
    ".....Z...",
    "....ZZZZZ",
    "zzzz.....",
    "..z......",
    ".z.......",
    "zzzz.....",
]
TAILLE = 16
# (petit z, grand Z) : positions par frame, None = absent
FRAMES_ZZ = [((0, 11), None), ((2, 8), (8, 2)), ((4, 5), (11, 0))]


def colle_glyphe(img, glyphe, x, y, couleur=COULEUR_ZZ):
    for dy, r in enumerate(glyphe):
        for dx, ch in enumerate(r):
            if ch != "." and 0 <= x + dx < img.width and 0 <= y + dy < img.height:
                img.putpixel((x + dx, y + dy), couleur + (255,))


def frames_zz():
    out = []
    for petit, grand in FRAMES_ZZ:
        im = Image.new("RGBA", (TAILLE, TAILLE), (0, 0, 0, 0))
        if petit:
            colle_glyphe(im, PETIT_Z, *petit)
        if grand:
            colle_glyphe(im, GRAND_Z, *grand)
        out.append(im)
    return out


if __name__ == "__main__":
    fr = frames_zz()
    p = Image.new("RGBA", (TAILLE * len(fr), TAILLE), (0, 0, 0, 0))
    for i, f in enumerate(fr):
        p.paste(f, (i * TAILLE, 0))
    p.save(OUT / "effet_zz.png")
    big = Image.new("RGBA", p.size, (176, 150, 104, 255))
    big.alpha_composite(p)
    big.resize((p.width * 4, p.height * 4), Image.NEAREST).save(OUT / "effet_zz_x4.png")
    print("OK")

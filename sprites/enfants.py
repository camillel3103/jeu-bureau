"""Enfants de la cour de récré voisine (niveau 1, Jérémie) : texte -> pixels, moteur perso48.

Un enfant (~41 px de haut, environ 3,5 têtes) vu de profil, accoudé à la clôture du jardin et
penché vers le jardin (vers la gauche). Deux poses :
  0 : bras posés sur la clôture ; 1 : un bras levé (« M'sieur ! »).
Trois enfants : même dessin, palettes différentes (cheveux, peau, tee-shirt, short).

Sorties : enfants.png (3 lignes = 3 enfants, 2 colonnes = 2 poses, cadres 48x64, regard à gauche,
pieds sur la ligne 61 ; 1x pour le moteur) et enfants_x4.png (aperçu).
Ce fichier est la source : modifier le texte, puis relancer le script.
"""
from types import SimpleNamespace
from PIL import Image
from perso48 import W, H, OUT, FOND, G, grille, copie, colle, image, miroir

# Profil regard à droite (convention perso48), retourné ensuite (les enfants regardent à gauche).
# Lettres : cheveux h H i I ; peau k Z z s S L ; yeux e ; tee-shirt a B c C D ; short q Q R ;
# chaussures o O P.
PROFIL = [
    "......hhhhhh..........",
    "....hhHHHHHHhh........",
    "...hHHiiiiiiHHh.......",
    "..hHiiIIIIIIiiHh......",
    "..hHiIIIIIIIIIiHh.....",
    ".hHHiiiiiiiiiiiHHh....",
    ".hHHHHHHHiiiiiHHHh....",
    ".hHHHHHHHHHHHHHSSh....",
    ".hHHHHHHHZSSLLLLLL....",
    ".hHHHHHHZSLLLLLLLLS...",
    ".hHHHHHzSLLLLLLeLLS...",
    ".hHHHHHzsSLLLLLeLLLS..",
    "..hHHHHzSLLLLLLLLLLLZ.",
    "..hHHHkzSSLLLLLLLLLS..",
    "...hHHkzsSLLLLLLkkS...",
    "....hkzzsSSLLLLSkS....",
    ".....kZzzsSSSSSSZ.....",
    "......kZZzzzzZZk......",
    ".......ksSsk..........",
    "......aBCCCCBa........",
    ".....aBCCCCCCCBbbbbsSL",
    ".....aBCCCCCCCcCCCCBSL",
    ".....aBCCCCCCCCBBBBbks",
    ".....aBcCCCCCCCBa.....",
    ".....aBcCCCCCCCBa.....",
    ".....aBcCCCCCCCBa.....",
    ".....aBccCCCCCCBa.....",
    ".....aBccCCCCCcBa.....",
    ".....abBcccccccBa.....",
    "......aaaaaaaaaa......",
    "......qQQRRQQQQq......",
    "......qQQRRQQQQq......",
    "......qQQQqqQQQq......",
    "......qQQQq.qQQq......",
    "......qQQq..qQQq......",
    ".......kSs...kSs......",
    ".......kSs...kSs......",
    ".......kSs...kSs......",
    ".......kSs...kSs......",
    "......oOOPP.oOOPP.....",
    "......ooooo.ooooo.....",
]
LARGE = 26


def pose_appui():
    return grille(PROFIL, LARGE)


def pose_bras_leve():
    """Bras avant levé en diagonale, main au-dessus de la tête, en avant du visage (vers le jardin)."""
    g = grille(PROFIL, LARGE)
    for y in (20, 21, 22):                       # bras horizontal retiré, épaule refermée
        for x in range(16, LARGE):
            g[y][x] = "."
        g[y][15] = "B"
    colle(g, ["..CCa", ".CCCBa", "CCCBa.", "cCBa.."], 14, 17)          # manche à l'épaule
    for y in range(8, 17):                       # avant-bras : diagonale vers le haut et l'avant
        x = 19 + round((16 - y) * 0.4)
        g[y][x], g[y][x + 1] = "z", "S"
    colle(g, ["..sL.", ".sLLs", ".sLLs", "..SZ."], 20, 4)               # main
    return g


def palette(cheveux, peau, haut, bas):
    pal = {}
    for lettres, tons, mat in ((("h", "H", "i", "I"), cheveux, "hair"), (("k", "Z", "z", "s", "S", "L"), peau, "skin"),
                               (("a", "b", "B", "c", "C", "D"), haut, "haut"), (("q", "Q", "R"), bas, "pant")):
        for l, t in zip(lettres, tons):
            pal[l] = (t, mat)
    pal.update({"e": ((40, 30, 34), "skin"), "o": ((58, 52, 56), "shoe"), "O": ((92, 86, 90), "shoe"),
                "P": ((214, 210, 204), "shoe")})
    fonce = lambda t: tuple(int(v * 0.55) for v in t)
    contour = {"hair": fonce(cheveux[0]), "skin": fonce(peau[0]), "haut": fonce(haut[0]),
               "pant": fonce(bas[0]), "shoe": (30, 26, 30)}
    return SimpleNamespace(PAL=pal, CONTOUR=contour, SOMBRES=set("hqoe"), ISOLES=set(), HALO=set(),
                           REFLET=("C", "D"))


PEAU_CLAIRE = [(150, 96, 82), (178, 118, 98), (204, 140, 116), (222, 160, 134), (240, 182, 152), (250, 202, 174)]
PEAU_MATE = [(110, 70, 50), (138, 90, 64), (166, 110, 78), (186, 128, 92), (204, 148, 108), (220, 168, 126)]
PEAU_FONCEE = [(62, 38, 30), (82, 52, 40), (104, 66, 50), (122, 80, 60), (142, 96, 72), (162, 114, 86)]
ENFANTS = [
    # cheveux bruns, tee-shirt rouge, short bleu
    palette([(58, 38, 28), (82, 54, 36), (110, 74, 48), (136, 96, 62)], PEAU_CLAIRE,
            [(110, 26, 30), (132, 32, 36), (160, 40, 42), (192, 56, 52), (220, 80, 68), (240, 120, 100)],
            [(36, 56, 96), (54, 82, 134), (82, 112, 166)]),
    # cheveux blonds, tee-shirt vert, short gris
    palette([(150, 110, 50), (190, 146, 70), (220, 182, 98), (242, 214, 140)], PEAU_MATE,
            [(30, 84, 44), (38, 104, 54), (48, 128, 64), (66, 156, 78), (92, 182, 98), (140, 210, 130)],
            [(70, 72, 80), (98, 100, 110), (128, 130, 140)]),
    # cheveux noirs frisés, tee-shirt jaune, short bleu marine
    palette([(22, 20, 24), (36, 32, 38), (54, 48, 56), (74, 66, 76)], PEAU_FONCEE,
            [(150, 106, 14), (178, 128, 20), (206, 154, 30), (232, 184, 48), (246, 208, 80), (252, 230, 140)],
            [(26, 32, 60), (40, 50, 88), (60, 72, 118)]),
]


if __name__ == "__main__":
    poses = [pose_appui(), pose_bras_leve()]
    pl = Image.new("RGBA", (W * len(poses), H * len(ENFANTS)), (0, 0, 0, 0))
    for j, p in enumerate(ENFANTS):
        for i, g in enumerate(poses):
            pl.paste(miroir(image(copie(g), p)), (i * W, j * H))
    pl.save(OUT / "enfants.png")
    big = Image.new("RGBA", pl.size, FOND)
    big.alpha_composite(pl)
    big.resize((pl.width * G, pl.height * G), Image.NEAREST).save(OUT / f"enfants_x{G}.png")
    print("OK", pl.size)

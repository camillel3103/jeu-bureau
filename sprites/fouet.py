"""Sprites du niveau 9 (Christina, « Du Beurre dans les Épinards ») : le fouet.

Produit :
  - `fouet_sprites.png` : atlas (fouet enroulé tenu en main pendant la marche, manche seul tenu pendant le
    coup, icône du bouton du super pouvoir) ;
  - `fouet_sprites_x8.png` : contrôle agrandi ;
  - `../jeu/donnees/fouet.js` : `window.FOUET` = rectangles de l'atlas, point de prise de chaque objet
    (pixel de l'objet placé sur le bas de la main) et ancrage de la main de Christina (collegue10) sur
    chaque frame de marche (planche 3 colonnes x 4 lignes), détecté sur les pixels de peau.

La mèche déroulée pendant le coup (de la main jusqu'à 1,50 m) est tracée par le jeu, pixel par pixel,
dans les mêmes couleurs (`couleurs` dans fouet.js).
"""
import json
from pathlib import Path
from PIL import Image

import collegue10
from agents import ancrages, depuis_texte

ICI = Path(__file__).parent
TRANSP = (0, 0, 0, 0)

# cuir tressé brun (contour sombre teinté, pas de noir pur ; lumière en haut à gauche)
PAL = {
    "k": (46, 26, 14),      # contour
    "b": (104, 58, 24),     # cuir
    "B": (146, 88, 38),     # cuir éclairé
    "l": (196, 140, 76),    # reflet de la tresse
    "m": (78, 44, 20),      # mèche
    "M": (124, 74, 34),     # mèche éclairée
    "o": (176, 176, 168),   # bague métallique du manche
    "O": (226, 226, 216),
}

# fouet enroulé, tenu par le manche (la main est en haut du manche) ; la mèche pend en boucles
ENROULE = [
    "..kk...",
    ".klBk..",
    ".kBbk..",
    ".klbk..",
    ".koOk..",
    "kkMmkkk",
    "kMmMmMk",
    "kmMmMmk",
    "kMmMmMk",
    ".kkkMkk",
    "....km.",
    "...km..",
    "...k...",
]
# manche seul (pendant le coup : la mèche part de son bout, tracée par le jeu)
MANCHE = [
    ".kk.",
    "klBk",
    "kBbk",
    "klbk",
    "kBbk",
    "koOk",
    ".kk.",
]
# icône du bouton (16 x 16) : manche en diagonale, mèche qui claque en boucle
ICONE = [
    "..........kkk...",
    ".........kMmMk..",
    "........kM..mk..",
    "...kkk..km...k..",
    "..kMmMk.kM..kk..",
    ".kM...Mk.kMk....",
    ".km....kMMk.....",
    ".kM...kkk.......",
    "..km..kOk.......",
    "...k.kOok.......",
    ".....klBk.......",
    "....klBk........",
    "...klBbk........",
    "..klBbk.........",
    "..kBbk..........",
    "...kk...........",
]


def main():
    imgs = {"enroule": depuis_texte(ENROULE, PAL), "manche": depuis_texte(MANCHE, PAL),
            "icone": depuis_texte(ICONE, PAL)}
    x, rects, h = 0, {}, 0
    for nom, im in imgs.items():
        rects[nom] = [x, 0, im.width, im.height]
        x += im.width + 2
        h = max(h, im.height)
    out = Image.new("RGBA", (x, h), TRANSP)
    for nom, (ox, oy, _, _) in rects.items():
        out.alpha_composite(imgs[nom], (ox, oy))
    out.save(ICI / "fouet_sprites.png")
    fond = Image.new("RGBA", out.size, (176, 174, 168, 255))
    fond.alpha_composite(out)
    fond.resize((out.width * 8, out.height * 8), Image.NEAREST).save(ICI / "fouet_sprites_x8.png")
    # icône seule pour le bouton (fond transparent)
    imgs["icone"].save(ICI / "fouet_icone.png")
    data = {
        "rects": rects,
        # point de l'objet posé sur le bas de la main (le haut du manche est dans la main)
        "prise": {"enroule": [2, 2], "manche": [2, 2]},
        "couleurs": {"contour": "#%02x%02x%02x" % PAL["k"], "meche": "#%02x%02x%02x" % PAL["m"],
                     "claire": "#%02x%02x%02x" % PAL["M"]},
        "mains": ancrages(10, collegue10),
    }
    js = ("// Généré par sprites/fouet.py : ne pas modifier à la main.\n"
          "// rects : atlas fouet_sprites.png ; prise : point de l'objet sur la main ;\n"
          "// mains[dir][colonne] : bas de la main de Christina (cadre 48x64), marche.\n"
          "window.FOUET = " + json.dumps(data, separators=(",", ":")) + ";\n")
    (ICI.parent / "jeu" / "donnees" / "fouet.js").write_text(js)
    print("OK", out.size, data["mains"])


if __name__ == "__main__":
    main()

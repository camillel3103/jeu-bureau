"""Sprites du niveau 8 (Jean-Michel et Michel, « Agents infiltrés »).

Produit :
  - `agents_sprites.png` : atlas (2CV d'Arnaud cabossée au retour du Rosais, dossier de Jean-Michel,
    pack de bières de Michel, bouteille de bière) ;
  - `agents_sprites_x4.png` : contrôle agrandi ;
  - `../jeu/donnees/agents.js` : `window.AGENTS` = rectangles de l'atlas + ancrage de la main
    (bas de la main, pixels du cadre 48x64) de Jean-Michel (collegue01) et Michel (collegue13) sur chaque
    frame de marche (planche 3 colonnes x 4 lignes), détecté sur les pixels de peau.

La 2CV cabossée part du dessin de `route.deux_cv` (pleine échelle, comme dans le garage) : bosses sur le
capot et l'aile avant gauche, phare gauche cassé, pare-chocs avant tordu, rayures, capote déchirée.
La fumée du moteur et la flaque d'huile sont dessinées par le jeu.
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw

import route
import collegue01
import collegue13

ICI = Path(__file__).parent

# ======================= 2CV CABOSSÉE =======================
TRANSP = (0, 0, 0, 0)


def deux_cv_cabossee():
    car = route.deux_cv()
    d = ImageDraw.Draw(car)
    RED, RED_D, RED_DD = route.RED, route.RED_D, (78, 12, 18)
    RAYURE = (196, 170, 168)
    # aile avant gauche froissée : coin arraché, tôle repliée plus sombre
    d.polygon([(1, 14), (14, 14), (1, 30)], fill=TRANSP)
    d.polygon([(1, 30), (14, 14), (22, 16), (8, 40)], fill=(18, 18, 20), outline=(6, 6, 8))
    d.line([(4, 44), (20, 30)], fill=(70, 70, 78))
    # phare gauche cassé : verre noir, éclats
    d.ellipse([7, 12, 23, 28], fill=(150, 154, 158), outline=route.CHROME_D)
    d.ellipse([10, 15, 20, 25], fill=(36, 36, 40))
    d.line([(11, 16), (19, 24)], fill=(200, 206, 210))
    d.line([(18, 15), (13, 23)], fill=(120, 126, 130))
    # pare-chocs avant tordu (pend à gauche)
    d.rectangle([14, 0, 80, 5], fill=TRANSP)
    d.polygon([(30, 1), (80, 0), (80, 5), (30, 6)], fill=route.CHROME, outline=route.CHROME_D)
    d.polygon([(30, 1), (30, 6), (10, 11), (9, 7)], fill=(176, 180, 184), outline=route.CHROME_D)
    # bosses du capot : creux sombre, bord éclairé
    for (x0, y0, x1, y1) in [(29, 22, 45, 38), (50, 50, 63, 64)]:
        d.ellipse([x0, y0, x1, y1], fill=RED_D)
        d.ellipse([x0 + 3, y0 + 3, x1 - 2, y1 - 2], fill=RED_DD)
        d.arc([x0, y0, x1, y1], 200, 290, fill=route.RED_L)
    # grande bosse sur le flanc gauche, rayures
    d.ellipse([12, 120, 26, 152], fill=RED_D)
    d.ellipse([14, 126, 22, 146], fill=RED_DD)
    for (a, b) in [((14, 160), (34, 176)), ((16, 168), (30, 180)), ((70, 96), (80, 120)), ((64, 186), (80, 196))]:
        d.line([a, b], fill=RAYURE)
    # capote déchirée : accroc clair et pan rabattu
    d.polygon([(40, 132), (58, 140), (52, 152), (38, 146)], fill=(96, 96, 104), outline=(10, 10, 12))
    d.line([(41, 134), (55, 141)], fill=(150, 150, 158))
    # aile arrière droite enfoncée
    d.ellipse([70, 196, 92, 226], fill=(16, 16, 18), outline=(8, 8, 10))
    d.arc([70, 196, 92, 226], 120, 220, fill=(80, 80, 88))
    # pare-chocs arrière : un bout manquant
    d.rectangle([60, 239, 80, 244], fill=TRANSP)
    return route.avec_ombre(car)


# ======================= OBJETS =======================
def depuis_texte(lignes, pal):
    im = Image.new("RGBA", (len(lignes[0]), len(lignes)), TRANSP)
    for y, l in enumerate(lignes):
        for x, ch in enumerate(l):
            if ch in pal:
                im.putpixel((x, y), pal[ch] + (255,))
    return im


PAL_OBJ = {
    "O": (122, 78, 18), "y": (255, 224, 138), "Y": (255, 241, 191), "j": (242, 185, 59), "J": (212, 149, 31),
    "w": (250, 250, 246), "g": (190, 190, 186),
    "k": (60, 40, 24), "c": (176, 128, 70), "C": (204, 158, 96), "d": (138, 96, 48),
    "b": (96, 52, 18), "B": (140, 80, 28), "e": (64, 34, 12), "t": (236, 196, 64), "T": (250, 236, 180),
    "r": (196, 40, 36),
}
# dossier kraft (vu de dessus, posé ou tenu), une feuille blanche qui dépasse
DOSSIER = [
    ".OOO......",
    "OyyyOOOOO.",
    "OYYYYYYYYO",
    "OjwwwwwwjO",
    "OjjjjjjjjO",
    "OjjjjjjjjO",
    "OjjjjjjjjO",
    "OJJJJJJJJO",
    ".OOOOOOOO.",
]
# pack de 4 bières : goulots et capsules au-dessus d'un panier en carton à poignée
PACK = [
    "...kkkkkk...",
    "..k......k..",
    ".tbt.tb.tbt.",
    ".bBb.bB.bBb.",
    ".bBb.bB.bBb.",
    "kcccccccccck",
    "kcCCCCCCCCck",
    "kcCrrrrrrCck",
    "kcCCCCCCCCck",
    "kcccccccccck",
    "kddddddddddk",
    ".kkkkkkkkkk.",
]
# bouteille de bière brune (capsule dorée, étiquette crème)
BOUTEILLE = [
    ".t.",
    ".e.",
    ".b.",
    "bBb",
    "bBb",
    "TTT",
    "TrT",
    "bBb",
    "beb",
]


# ======================= ANCRAGE DE LA MAIN =======================
def couleurs_peau(module):
    return {c for (c, role) in module.PAL.values() if role == "skin"}


def main_basse(fr, peau, ligne):
    """Bas de la main portant l'objet (main droite de face, à droite de dos ; de profil la seule visible)."""
    px = fr.load()
    pts = [(x, y) for y in range(33, 58) for x in range(48) if px[x, y][3] and px[x, y][:3] in peau]
    if ligne == 0:
        pts = [p for p in pts if p[0] < 24]
    elif ligne == 3:
        pts = [p for p in pts if p[0] >= 24]
    if not pts:
        return None
    ymax = max(p[1] for p in pts)
    bas = [p for p in pts if p[1] >= ymax - 2]
    return [round(sum(p[0] for p in bas) / len(bas)), ymax]


def ancrages(num, module):
    planche = Image.open(ICI / f"collegue{num:02d}_sheet.png").convert("RGBA")
    peau = couleurs_peau(module)
    dirs = ["bas", "gauche", "droite", "haut"]
    return {d: [main_basse(planche.crop((c * 48, l * 64, c * 48 + 48, l * 64 + 64)), peau, l) for c in range(3)]
            for l, d in enumerate(dirs)}


def main():
    imgs = {
        "deux_cv_cabossee": deux_cv_cabossee(),
        "dossier": depuis_texte(DOSSIER, PAL_OBJ),
        "pack": depuis_texte(PACK, PAL_OBJ),
        "bouteille": depuis_texte(BOUTEILLE, PAL_OBJ),
    }
    x, rects, h = 0, {}, 0
    for nom, im in imgs.items():
        rects[nom] = [x, 0, im.width, im.height]
        x += im.width + 2
        h = max(h, im.height)
    out = Image.new("RGBA", (x, h), TRANSP)
    for nom, (ox, oy, _, _) in rects.items():
        out.alpha_composite(imgs[nom], (ox, oy))
    out.save(ICI / "agents_sprites.png")
    fond = Image.new("RGBA", out.size, (176, 174, 168, 255))
    fond.alpha_composite(out)
    fond.resize((out.width * 4, out.height * 4), Image.NEAREST).save(ICI / "agents_sprites_x4.png")
    mains = {"1": ancrages(1, collegue01), "13": ancrages(13, collegue13)}
    js = ("// Généré par sprites/agents.py : ne pas modifier à la main.\n"
          "// rects : atlas agents_sprites.png ; mains[num][dir][colonne] : bas de la main (cadre 48x64), marche.\n"
          "window.AGENTS = " + json.dumps({"rects": rects, "mains": mains}, separators=(",", ":")) + ";\n")
    (ICI.parent / "jeu" / "donnees" / "agents.js").write_text(js)
    print("OK", out.size, mains)


if __name__ == "__main__":
    main()

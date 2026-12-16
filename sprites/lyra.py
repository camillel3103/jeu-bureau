"""Lyra, la chienne (shih tzu) de Chrystelle, niveau 3 : sprites de marche et pose « crocs ».

Vues extraites de la planche de référence par outils/extraire_lyra.py (référence non versionnée),
puis retouchables ici en texte. Relancer ce fichier pour régénérer les PNG.

Cadre 40x36 (plus petit qu'un collègue : Lyra fait environ 24 px de haut, 30 px de long en profil,
légèrement agrandie par rapport à l'échelle réelle pour rester lisible), pieds sur la ligne 33.
Produit :
  lyra_sheet.png   marche : 3 colonnes (neutre, pas A, pas B) x 4 lignes (bas, gauche, droite, haut)
  lyra_attaque.png crocs (super pouvoir « Attaque Lyra ! ») : 2 colonnes (gueule ouverte, grognement)
                   x 4 lignes
  versions _x4 (vérification), lyra_walk.gif
Contour sombre ajouté autour de la silhouette au rendu (comme perso48), ombre ovale au sol.
"""
from pathlib import Path
from PIL import Image

OUT = Path(__file__).parent
W, H = 40, 36
PIED_X, PIED_Y = 20, 33
CONTOUR = (48, 43, 42)
SOMBRES = set("01")          # pas de contour ajouté contre un pixel déjà sombre
GUEULE = {"r": (150, 40, 44), "R": (196, 70, 70), "w": (250, 248, 240)}   # pose crocs

PAL = {
    "0": (62, 59, 57),
    "1": (89, 85, 81),
    "2": (107, 102, 96),
    "3": (123, 118, 112),
    "4": (138, 133, 126),
    "5": (153, 148, 141),
    "6": (167, 162, 153),
    "7": (177, 173, 165),
    "8": (189, 186, 179),
    "9": (206, 202, 194),
    "a": (226, 222, 213),
    "b": (243, 240, 230),
}

VUES = {
    "face": """
........77........
......87aa5.......
.....9aaaa97......
.....9a946868.....
.....6970244......
.....43455428.....
....7353555636....
....1449768431....
...326abbbaa524...
..33389bbbb98444..
.7323667bb7673227.
.1415422782244131.
513140004400042315
412020048830020214
5000338900a8320105
.00047ba23ab63001.
..1027a6116a8102..
..553373aa47324...
..5784348844484...
..57aa886678aa6...
...4a9bbaabba95...
...6a869aa97995...
...99b525637b88...
....6b94983bb6....
....3674..6b97....
.....44..7aba8....
.........87975....
..........655.....
""".split(),
    "dos": """
.......8.8.......
.....65a7a65.....
...327abbba833...
..34568aba96542..
.523466686663326.
.131366666664131.
52213566666640224
51103566766530114
80002489b98520007
.60039bbbbb94004.
..828b98789b926..
...58555545696...
...45658ba55669..
..54457a9ba6444..
..43649977b9433..
..44649821a9442..
..3665563164662..
..2666555426663..
..2566661666653..
..2566666666644..
..4466454546749..
..749931325994...
...5bb34.68b86...
...49b5...5985...
...5874...3554...
...4554...955....
...955...........
""".split(),
    "profil_gauche": """
......666......................
....56aaa639...................
...69ba988848..................
..7bba97554547..........78.....
.8ab8765433233........858b987..
..8714741333138.......8bbbb999.
..5400451333217......7abba99a5.
.336000403231128.....5aba524977
508b4022021200563332239b8323657
53bbb4340110005b6334647a521453.
847bab44000001ab93455647745344.
.357a953200008bb7454666546643..
..44971334028bb97566666666662..
...73235688abba766666666666538.
......4899bbbb8666666677666538.
......49abbbbb74566665a8666438.
......55bbabbba55667878a77642..
......728a9bbb975899854ba9763..
......67264bbb9478842216bba958.
.....597512bba813359a3327bbb94.
.....596294bba57....847347ab94.
.....8425b5bb93.....2444ba6b93.
.......9b6aba75.........b6aa94.
.........58774...........5664..
.........9666............977...
""".split(),
    "profil_droit": """
......................788......
....................47aaa56....
..................93888aab96...
.....87...........4545679abb7..
..687a849........3423345679b98.
.997bbbb8.......8323332474287..
.4a98abba7......7123441630055..
8795359b95......20122415100544.
8573127a9322444640121203214b805
.354235a6354338b7001110435bbb36
.44363684655448ba10010042aab847
..3465446665547bb800002449a842.
..3666666666647abb81043317935..
.835666666666667abba88742248...
.8256667766666667bbbb9973......
.8346668956666657bbbbba93......
..34667a968766559bbbbbb66......
..3679ab448998678bbb89729......
.949abb6121388638bbb47276......
.48abb8243a853317abb115886.....
.49ba644658....74abb494686.....
.49b7ab3443.....58bb5b7349.....
.59ba6b.999.....76ab96a9.......
..5675...........47795.........
...77.............8668.........
""".split(),
}

# zone des pattes : (première ligne, colonne de séparation avant / arrière ou gauche / droite)
PATTES = {"face": (23, 9), "dos": (22, 9), "profil_gauche": (20, 17), "profil_droit": (20, 14)}

# gueule ouverte (pose crocs) : (x, y, motif) dans le repère de la vue ; '.' = inchangé
CROCS = {
    "face": (6, 13, ["w.ww.w",
                     "rRRRRr",
                     "wrRRrw",
                     ".wrrw."]),
    "profil_gauche": (0, 9, ["w.w..",
                             "rRRr.",
                             "wrRr.",
                             ".ww.."]),
}
CROCS["profil_droit"] = (31 - 5, 9, [r[::-1] for r in CROCS["profil_gauche"][2]])


def grille(rows):
    w = max(len(r) for r in rows)
    return [list(r.ljust(w, ".")) for r in rows]


def decale_pattes(g, y0, x0, x1, dx=0, leve=0):
    """Déplace horizontalement (dx) les pattes situées entre les colonnes x0 et x1 (exclue), à partir
    de la ligne y0 ; leve > 0 : patte levée (une ligne de la zone retirée, le pied remonte)."""
    h, w = len(g), len(g[0])
    src = [r[:] for r in g]
    for y in range(y0, h):
        for x in range(x0, x1):
            g[y][x] = "."
    for y in range(y0, h):
        sy = y + leve if y >= y0 + 1 else y
        if sy >= h:
            continue
        for x in range(x0, x1):
            ch = src[sy][x]
            if ch != "." and 0 <= x + dx < w:
                g[y][x + dx] = ch
    return g


def pose(nom, pas):
    """pas : 0 neutre, 1 pas A, 2 pas B."""
    g = grille(VUES[nom])
    if not pas:
        return g
    y0, xs = PATTES[nom]
    w = len(g[0])
    s = 1 if pas == 1 else -1
    if nom.startswith("profil"):
        avant = -1 if nom == "profil_gauche" else 1      # sens de la tête
        av, ar = ((0, xs), (xs, w)) if avant < 0 else ((xs, w), (0, xs))
        decale_pattes(g, y0, *av, dx=avant * s)
        decale_pattes(g, y0, *ar, dx=-avant * s)
    else:
        cote = (0, xs) if pas == 1 else (xs, w)
        decale_pattes(g, y0, *cote, leve=1)
    return g


def crocs(g, nom, k):
    if nom not in CROCS:
        return g
    x0, y0, motif = CROCS[nom]
    for j, r in enumerate(motif[:len(motif) - k]):
        for i, ch in enumerate(r):
            if ch != ".":
                g[y0 + j][x0 + i] = ch
    return g


def couleur(ch):
    return GUEULE.get(ch) or PAL[ch]


def rendu(g, ombre=True):
    gh, gw = len(g), len(g[0])
    ox, oy = PIED_X - gw // 2, PIED_Y + 1 - gh
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if ombre:
        for y in range(H):
            for x in range(W):
                if ((x + 0.5 - PIED_X) / (gw * 0.46)) ** 2 + ((y + 0.5 - PIED_Y - 0.5) / 2.2) ** 2 <= 1:
                    img.putpixel((x, y), (0, 0, 0, 60))
    c = [["."] * W for _ in range(H)]
    for y, r in enumerate(g):
        for x, ch in enumerate(r):
            if ch != "." and 0 <= oy + y < H and 0 <= ox + x < W:
                c[oy + y][ox + x] = ch
    for y in range(H):
        for x in range(W):
            if c[y][x] != ".":
                img.putpixel((x, y), couleur(c[y][x]) + (255,))
    # contour extérieur, sauf contre un pixel déjà sombre ; tronçons de moins de 3 px retirés
    contour = set()
    for y in range(H):
        for x in range(W):
            if c[y][x] != ".":
                continue
            v = [c[y + dy][x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                 if 0 <= x + dx < W and 0 <= y + dy < H and c[y + dy][x + dx] != "."]
            if v and all(ch not in SOMBRES for ch in v):
                contour.add((x, y))
    vus = set()
    for depart in contour:
        if depart in vus:
            continue
        morceau, pile = [], [depart]
        vus.add(depart)
        while pile:
            x, y = pile.pop()
            morceau.append((x, y))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in contour and q not in vus:
                        vus.add(q)
                        pile.append(q)
        if len(morceau) >= 3:
            for q in morceau:
                img.putpixel(q, CONTOUR + (255,))
    return img


LIGNES = ["face", "profil_gauche", "profil_droit", "dos"]     # bas, gauche, droite, haut


def planche(images, nom, cols):
    p = Image.new("RGBA", (W * cols, H * len(LIGNES)), (0, 0, 0, 0))
    for (j, i), im in images.items():
        p.alpha_composite(im, (i * W, j * H))
    p.save(OUT / f"{nom}.png")
    fond = Image.new("RGBA", p.size, (214, 214, 208, 255))
    fond.alpha_composite(p)
    fond.resize((p.width * 4, p.height * 4), Image.NEAREST).save(OUT / f"{nom}_x4.png")


def main():
    marche = {(j, i): rendu(pose(n, i)) for j, n in enumerate(LIGNES) for i in range(3)}
    planche(marche, "lyra_sheet", 3)
    attaque = {(j, k): rendu(crocs(pose(n, 0), n, k)) for j, n in enumerate(LIGNES) for k in range(2)}
    planche(attaque, "lyra_attaque", 2)
    frames = []
    for j in range(4):
        for i in (0, 1, 0, 2):
            f = Image.new("RGBA", (W, H), (214, 214, 208, 255))
            f.alpha_composite(marche[(j, i)])
            frames.append(f.resize((W * 4, H * 4), Image.NEAREST))
    frames[0].save(OUT / "lyra_walk.gif", save_all=True, append_images=frames[1:], duration=110, loop=0)


if __name__ == "__main__":
    main()
    print("OK")

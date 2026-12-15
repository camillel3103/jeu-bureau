"""Collègue n°14 : Camille (ingénieur structure), version détaillée.

Cheveux châtain clair en bataille, barbe châtain, yeux bleus, chemise blanche à petits pois bleu marine
et manches courtes, jean foncé, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 6,4), k-means par matière ; la chemise est lissée avant
le k-means (les pois brouillent le modelé) puis les pois sont reposés en trame régulière (`pois()`).
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
De face et de dos, les pieds ne sont pas au même niveau : jambe gauche refaite en miroir de la droite.
Bras tendu : motifs partagés, avant-bras repassé en peau (manches courtes, cf. collegue13).
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
import perso48
from perso48 import (front_propre, W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux et barbe châtain clair
    "h": ((102, 71, 51), "hair"), "H": ((124, 86, 59), "hair"), "i": ((139, 98, 68), "hair"),
    "I": ((154, 112, 78), "hair"), "m": ((170, 127, 85), "hair"), "n": ((188, 142, 102), "hair"),
    "K": ((208, 157, 123), "hair"),
    # yeux bleus
    "e": ((66, 96, 134), "verre"), "f": ((150, 170, 190), "verre"), "E": ((226, 228, 232), "verre"),
    # chemise blanche (C : ton principal, D : reflet), pois bleu marine
    "a": ((96, 98, 114), "haut"), "b": ((136, 138, 152), "haut"), "B": ((166, 169, 182), "haut"),
    "c": ((193, 196, 206), "haut"), "C": ((222, 225, 232), "haut"), "D": ((242, 244, 248), "haut"),
    "p": ((74, 86, 124), "haut"),
    # peau
    "k": ((124, 92, 79), "skin"), "Z": ((150, 115, 102), "skin"), "z": ((177, 138, 122), "skin"),
    "s": ((206, 161, 139), "skin"), "S": ((228, 180, 153), "skin"), "T": ((245, 195, 167), "skin"),
    "L": ((250, 206, 180), "skin"),
    # jean foncé
    "q": ((36, 38, 52), "pant"), "Q": ((50, 54, 72), "pant"), "R": ((74, 80, 100), "pant"),
    # chaussures marron
    "o": ((58, 43, 41), "shoe"), "O": ((81, 61, 56), "shoe"), "P": ((120, 90, 79), "shoe"),
}
CONTOUR = {"hair": (72, 48, 34), "haut": (78, 82, 102), "pant": (18, 18, 26), "skin": (110, 74, 62),
           "shoe": (34, 24, 22), "verre": (40, 40, 48)}
SOMBRES = set("hqQoO")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    ".........SkHHHHHH..........",
    ".....iZsZHImmmmmIHHZ.......",
    "....ZmIHImmmmmmmmmmiH......",
    ".....Immmmmmmmmmmmmmni.....",
    "....imnnImnmmnnmmnmmnni....",
    "...ZmmnmHInIimnnmnKnnniZ...",
    "...inmminmImiimnmIIKnmmH...",
    "..kInmHnSsIimnImIImImmmik..",
    "..hmmiISTTSmiSsiiIKmHImih..",
    "..hIiHKTTTLTmsTsiHnSIHIih..",
    "..hIhiSTTLLLTTLLTnKTsHHih..",
    "..hIhmTLLLLLLLLTTLLTSmhIh..",
    "..hIHsTsnnSTTTTTSnnKTnHIh..",
    "..hHHSsssKnSTTTKnKKKSnhhk..",
    "..zhHSTSsnnKTTKKnzzSLzhh...",
    "..zIHTSzhhiKTTSnHhkmLshZk..",
    "..nzHTSTeezKTLSKzeKsLshsZ..",
    "..mnHSTLIhSSTLSSsefLLziKi..",
    ".smshKTLssSSLLTSSsTLTmiKi..",
    "..zIhKTLLLTKTLSSLLLLTmiIs..",
    "...zhmTLLLLKKKnsLLLLSihz...",
    "....hisTTnmmIIIIISLTKHh....",
    "....kHnSnInKKKKnIiSsmh.....",
    ".....hImInSIiiimSImIHk.....",
    "......hiInSSSSSTSIiHh......",
    ".......hhinKmmKSmihh.......",
    ".......hhhiIIIIIihh........",
    "........bhhhHHHHhhb........",
    ".......Bbbkkkkkkbbbb.......",
    ".....CBBBBbzsSszbBBBBC.....",
    "...CCCcBBBbksSzbbBBccCC....",
    "...CCCccBBbbZskbBBBcCCC....",
    "...CCCCcccBBbZbBccccCCCC...",
    "..CCCCCCCCCcBbBcCCCCCCCCCc.",
    "..CCcccCCCCCBBcCCCCCcccCc..",
    "..cBBBcCCCCCcccCCCCCcBBcc..",
    ".kBbbbcCCCCCcCCCCCCCBbbBZk.",
    ".zsZbbcCCCCCCCCCCCCCBbkzSk.",
    "ZsTSZbcCCCCCcCCCCCCCBbzTLZz",
    "ZSTSkBcCCCCCcccCCCCCBbZTLSk",
    "ZLLzkBcCCCCCcccCCCCCBbkSLTk",
    "ZLLskBcCCCCCcccCCCCCBbkSLTk",
    "ZLLLZBBCCCCCcccCCCCcBbzTLTk",
    "ZLssZbbccCCcBBBCCCcBbaszLLZ",
    "ZSsZkabBcCCcBbBcCcBbaakzTSZ",
    ".ZzZ.qqqQRRRQQRRRRqqq..ZzZ.",
    ".....qQQQQQQRRRQQQQRq......",
    ".....qQRRRRQqQQRRRRRq......",
    "......QRRRRRqQqRRRRRq......",
    "......QRRRRQq.qQRRRRQ......",
    "......QRRRRQQ.qQRRRRQ......",
    "......QQQQQQQ.qQRRRQ.......",
    ".......qQQQQQ.qQQQQQ.......",
    ".......qqqqqQ.qQQQQq.......",
    "......PooooqQ.qQQqqq.......",
    ".....qOPOOOoo.qqqooo.......",
    ".....oOPPPOo..qqOPPPO......",
    "......ooooO...PoOOOOOo.....",
    "................ooooo......",
]
VUE_DOS = [
    "..........................",
    "........sZHHHHHHi.........",
    "......ZHiImmmmmmmizziZ....",
    ".....HiImmmmIiiimmIIiZ....",
    "....HImmmmmmIImHHmmmik....",
    "...kImmmmmmmmmIImmmimIZ...",
    "...HmnnmmmmmmIImmmmmKmi...",
    "..kImKnnmmmmmmmmmmmmnnIk..",
    "..hInnnKmmmmmmmmmmnnmKmH..",
    "..hImmnnKnnmmmmmmnnnmmmH..",
    "..hmmmmnKKnnnmnmnnnnmmmi..",
    "..hImmmmmmmmmnnmmmmmmmmH..",
    "..hImmmmmmmmmmmmmmmmmmIH..",
    "..hiImmmmmmmmmmmmmmmmmHh..",
    "..hHImmmmmmmmmmmmmmmIIHh..",
    ".ZzHHmImmmmmmmmmmmmmiihIZ.",
    ".HSIHiiIImmmmmmImIIIiiHKI.",
    ".HSIHHHiiimiImIiIHIHHHIKZ.",
    ".ksmHHHHHHIiIIiiiHHHHHIsZ.",
    "..iIhHHHHHHHHHHHHHHHHhimz.",
    "...khhHHHHHHHHHHHHHHHhH...",
    "....hhhHHHHHHHHHHHHhhh....",
    "....hHihHHHHHHHHHHhiih....",
    ".....hIihHHHHHHHHHHnh.....",
    "......hmIiHHHHHHHHmh......",
    ".......kZZzsssssZmh.......",
    ".........BBBccccBbb.......",
    ".......BBBBcccccBbb.......",
    ".......cccccccccccc.......",
    ".....CCCCcccccccccCCC.....",
    "...CCCCCCCCCcCCCCCCCCCC...",
    "...CCCCCCCCCCCCCCCCCCCC...",
    "...CCCCCCCCCCCCCCCCCCCC...",
    "..CCccCCCCCCCCCCCCCCccCC..",
    "..CCcccCCCCCCCCCCCCccBcCC.",
    "..CcBBcCCCCCCCCCCCCcBBBcc.",
    ".ZZBbbBCCCCCCCCCCCCcbbBc..",
    "zssZbBcCCCCCCCCCCCCcbbZzsZ",
    "kTTSZbBCCCCCCCCCCCCcbasLTZ",
    "kTTSZbBCCCCCCCCCCCCcbazLLZ",
    "kLTskbBCCCCCCCCCCCCcbaZTLZ",
    "ZTTzkbBcCCCCCCCCCCCcbaZSLz",
    "ZTssZbBccCCCCCCCCCcBbassTz",
    "ZTkZZabbBcCCCCCCCcBbaaZkSz",
    "kszkkaaabbBBBBBBBbaaaakzsZ",
    ".ZZk.aaaabbbbbbbbaaaa.kZZS",
    ".....qQQQQQQQQQQQQQQQ.....",
    ".....qQQQQQQQQQQQRRQQ.....",
    ".....qQQQQqqqqQQRRRQq.....",
    ".....qQQQQQq.qqQRRRQq.....",
    "......qQQQQq.qqQRRRQq.....",
    "......qQQQQq.qQRRRRQ......",
    "......qQQQQq.qQRRRRq......",
    "......qqQQQq.qqRRRRq......",
    "......qqqqqq.qQRRRQQ......",
    "......oooooq.oqQQRQqO.....",
    "......oooooo..qqqqoOo.....",
    "..............oOOOOoo.....",
    "..............oooooO......",
]
VUE_PROFIL_PAS = [
    ".........................",
    ".........................",
    ".......zhhhhHHHHH........",
    ".....sHimmmmmmmmmHH......",
    "..ZmIiImmmmmmmmmKnmIk....",
    "..zHImmmmmmmmmmnmnKKnZ...",
    "..ZImmmmmmmmmmmnmIInKmZ..",
    ".ZInmmmmmmmnnmimmIHimmH..",
    ".HmnnnmKnnKKnmHmIimiHIHh.",
    ".HmnmmKnnKKnmIIIiISsihhh.",
    "HImmmmnmnnnmimnHIsLTKH...",
    "HmmmmmmmmmmIIKnIsTLTTIS..",
    "HmmmmmmmmmmHmSSTLLLLLKi..",
    "HmmmmImIiIIHnTLLTKnnTTi..",
    "hIImiimiHiHHnTTTKKKKsLi..",
    "hHIIiiiHHHHHKTTTSsznTLi..",
    "hHHiiHHIIhHiTTTTsZIhSLi..",
    "hHHHHhzSKiHITTTLsEfkTTi..",
    ".hHHHhzKmKinLLTLLLKHTTzZ.",
    ".hhHHhzTnSinLLLLLLSnTTTzs",
    "..hHHhhsTSinLLLLTTTTTTTTZ",
    "..khHHHHmKHISLTTTTTTTKIm.",
    "...kHHHHnnHInSTTTKIIIiI..",
    "....kHHHsnhiinSTKImKKI...",
    ".....ZhHKnhHiinKmsSIIH...",
    ".......hKKIhHiIIInTTsi...",
    ".......hzsKihhHHiImmHk...",
    "......BBnzzIIHhhHHHHk....",
    ".......BcccIzZihhkhh.....",
    ".......ccccccBbk.........",
    "......ccccccccBb.........",
    "......CCCcccccB..........",
    "......CCCCCccBBB.........",
    "......CCCCCcBBcc.........",
    "......ccCCCcBBcC.........",
    "......BcCCCcBBcCC........",
    "......bBcCCcbBcCC........",
    "......bBccccbBcCC........",
    "......BBBcZZsZcCC........",
    "......BBbkSLLsCCC........",
    "......BBbZTLLTZcc........",
    "......BBBkzTLLSZBb.......",
    "......BBBBZzTLLSzZs......",
    "......BBBBBZzTLLLTz......",
    "......bbBBBBzZSLLLz......",
    ".....qqQQRRRRZzSTSZ......",
    ".....qqQQQQQQQZZZZz......",
    ".....qqqQQQRRRRORq.......",
    ".....QQQqQQQRRRRRQ.......",
    "....qQQQQqQQQRRRRRq......",
    "....qQQQQQqqQQRRRRQ......",
    "...QQQQQQQoooQQRRRQ......",
    "..QQQQQQQo...qQRRRRQ.....",
    ".qoqQQQqQ....oqQRRRq.....",
    ".oooqqQq......qQQQQqOOOo.",
    ".ooooqqq......oqQQqOPPPPO",
    "..ooooOo.......qqqOOOPOO.",
    "...oOOOOo......ooooooO...",
    "....ooooo.......oooo.....",
]


def jambe_miroir(rows, x0, x1):
    """Jambe gauche (x x0..x1, lignes 45+) = miroir de la droite (pied levé dans la référence)."""
    g = grille(rows)
    w = len(g[0])
    for y in range(45, len(g)):
        for x in range(x0, x1 + 1):
            g[y][x] = g[y][w - 1 - x]
    return ["".join(r) for r in g]


CHEMISE = set("abBcC")


def pois(rows):
    """Pois bleu marine en trame régulière (quinconce), seulement à l'intérieur de la chemise."""
    g = grille(rows)
    for y in range(1, len(g) - 1):
        for x in range(1, len(g[0]) - 1):
            if (g[y][x] in "BcC" and y % 3 == 1 and (x + (y // 3) * 2) % 4 == 1
                    and all(g[y + dy][x + dx] in CHEMISE for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)))):
                g[y][x] = "p"
    return ["".join(r) for r in g]


VUE_FACE = pois(jambe_miroir(VUE_FACE, 5, 12))
VUE_DOS = pois(jambe_miroir(VUE_DOS, 5, 12))
VUE_PROFIL_PAS = pois(VUE_PROFIL_PAS)
# bord avant du visage de profil (front, nez) : tons sombres et cheveux laissés par
# l'extraction -> peau claire ; le contour du rendu dessine seul le bord
VUE_PROFIL_PAS = ["".join(r) for r in front_propre(grille(VUE_PROFIL_PAS), 9, 23,
                                                    set("kZzhHiImnK"), set("sSTL"), "S", 3)]


# ======================= MARCHE =======================
LARGE_PROFIL = 25   # toutes les vues de profil ont 25 colonnes : même origine


def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes, bras):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_debout():
    """Haut de la vue en marche, jambes droites redessinées sous la chemise (x 5..16)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 45, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQqQRRRQq"                    # jambe arrière sombre, jambe avant éclairée
    for y in range(45, 55):
        for i, c in enumerate(jambe):
            g[y][5 + i] = c
    for y, (x0, s) in zip(range(55, 59), ((5, "oOOOOOOOOPPPOo"), (5, "oOOOOOOOOOOPPOo"),
                                          (5, "oOOOOOOOOOOOOPO"), (6, "oooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 47, 10, len(g) - 1, {"Q": "q", "R": "Q", "O": "o", "P": "O"})
    remplace(g, 11, 47, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 4), bras_d=(22, 26), jambe_g=(5, 12), jambe_d=(13, 21), jambes=(45, 58), bras=(36, 45))
    cd = dict(cf, bras_d=(21, 25))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cd), pas_face(d, "B", **cd)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
PEAU_MANCHE = {"D": "L", "C": "T", "c": "S", "B": "s", "b": "z", "a": "k"}


def manche_courte(g, nom, x, y, garde, allonge=0):
    """Manches courtes : les tons de manche du motif hors de `garde(r, c)` deviennent peau (avant-bras nu)."""
    motif = perso48.bras_profil_tendu(allonge) if nom == "BRAS_PROFIL_2" else getattr(perso48, nom)
    for r, ligne in enumerate(motif):
        for c, l in enumerate(ligne):
            if l in PEAU_MANCHE and not garde(r, c):
                g[y + r][x + c] = PEAU_MANCHE[l]


def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : chemise derrière
    for y in range(36, 45):
        for x in range(8, 19):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 5, 28)
        manche_courte(g, "BRAS_PROFIL_1", 5, 28, lambda r, c: r < 3)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 5, 28)
        manche_courte(g, "BRAS_PROFIL_2", 5, 28, lambda r, c: c < 5)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 33, 4, 46)
    for y in range(33, 45):
        g[y][5] = "a"
    nom = "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2"
    main = pose_bras(g, nom, 0, 29)
    manche_courte(g, nom, 0, 29, lambda r, c: r < 4)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 22, 33, 25, 46)
    for y in range(33, 45):
        g[y][21] = "a"
    g = marge_droite(g, 6)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 21, 24)
        manche_courte(g, "BRAS_DOS_1", 21, 24, lambda r, c: r >= 6)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 22, 21)
        manche_courte(g, "BRAS_DOS_2", 22, 21, lambda r, c: r >= 8)
    for y, r in enumerate(VUE_DOS[:26]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue14", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

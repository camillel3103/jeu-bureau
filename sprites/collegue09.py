"""Collègue n°9 : Chrystelle (assistante), version détaillée.

Cheveux châtains mi-longs ondulés, lunettes rondes (monture brune à reflets bleu-vert), pull de Noël
jacquard (bandes noires, bordeaux, rouges, vertes, flocons crème), pantalon noir, bottines marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 5,6). Le pull est séparé par familles de couleur
(noir, vert, crème, bordeaux, rouge, vieux rose) puis k-means par famille ; les tons du pull sont
légèrement resaturés (le rééchantillonnage mélange les motifs).
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux châtains
    "h": ((81, 55, 41), "hair"), "H": ((103, 71, 52), "hair"), "i": ((125, 88, 61), "hair"),
    "I": ((123, 99, 86), "hair"), "m": ((145, 104, 70), "hair"), "n": ((167, 125, 97), "hair"),
    "K": ((200, 144, 110), "hair"),
    # pull jacquard : noir, verts (B c C D : manches des motifs partagés), bordeaux, rouges,
    # vieux rose, crème
    "a": ((36, 33, 35), "haut"), "b": ((60, 42, 44), "haut"),
    "B": ((50, 100, 72), "haut"), "c": ((80, 140, 102), "haut"),
    "C": ((122, 172, 132), "haut"), "D": ((184, 214, 186), "haut"),
    "y": ((108, 46, 52), "haut"), "Y": ((140, 64, 66), "haut"),
    "x": ((184, 80, 76), "haut"), "X": ((210, 112, 102), "haut"),
    "v": ((86, 66, 62), "haut"), "V": ((166, 124, 112), "haut"),
    "w": ((200, 184, 172), "haut"), "W": ((232, 224, 212), "haut"),
    # peau
    "k": ((176, 134, 118), "skin"), "Z": ((189, 142, 120), "skin"), "z": ((210, 161, 136), "skin"),
    "s": ((211, 179, 163), "skin"), "S": ((232, 177, 149), "skin"), "T": ((247, 194, 162), "skin"),
    "L": ((240, 204, 182), "skin"),
    # lunettes : monture brune, reflets bleu-vert, verres
    "g": ((72, 56, 48), "verre"), "G": ((94, 71, 60), "verre"), "l": ((66, 98, 98), "verre"),
    "j": ((89, 90, 86), "verre"), "J": ((129, 128, 122), "verre"),
    # pantalon noir
    "q": ((40, 38, 43), "pant"), "Q": ((64, 62, 68), "pant"), "R": ((90, 88, 96), "pant"),
    # bottines marron
    "o": ((56, 45, 40), "shoe"), "O": ((72, 58, 50), "shoe"), "P": ((101, 85, 75), "shoe"),
}
CONTOUR = {"hair": (52, 34, 26), "haut": (22, 18, 20), "pant": (16, 15, 20), "skin": (110, 70, 58),
           "shoe": (28, 20, 18), "verre": (40, 32, 28)}
SOMBRES = set("hHabyvqQoOgG")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "..........IHHHHHHh...........",
    "........iHimmiiHiHhhhI.......",
    ".......immiiiiHHHHHimmI......",
    "......immmmnnmiiHhHHimiI.....",
    ".....immnKmHhhhHiHHHimmin....",
    "....ImmnzmhhhhhhHHHimnKni....",
    "....HmmKnHhHHHhhHiHHhiZniI...",
    "...IHmnKHhmZSSSSSTzZHHmzmH...",
    "...HHimnhizTTTTTTTTTzhHmmH...",
    "...hiimmHnSTTTTTTTTTTnhimH...",
    "..HHiimhmzTTTTTTTTTTTZhimiH..",
    "..HHimihnTTTTTTTTTTTTSihmiH..",
    "..HimmHmZnnZTTTTTzZnnzIhHiH..",
    "..HmmGgIIGGGmzTTzGGGjIGggmH..",
    ".ImmGglnGGgGiIZkgIgGgkllgimH.",
    ".immggGnnngGkgGgGzgIkIJgGHmH.",
    "ImmHHiHzsnhnzHzZIsHhLznimHimI",
    "hmiHHnmZLLsLnnTSmzssLsnnmhHmH",
    "hmHHHmnnZZZZnSTTZnZZZnZZHhHmH",
    "hmiHhHizZZKZSTKKTzZKZznihhimH",
    ".ImihnhZTTTTTTSTTTTTTSiIHHmi.",
    ".nmiHhhiKTTTSzKSSTTTSZhhHHiH.",
    "..mmHhhhmKTTTSSSTTTSKHhHiHmI.",
    ".HmHHhhhhmSTTTTTTTTZHhhHihiiI",
    ".HmhhhhhhhinTTTTTZnhhhhhHhhh.",
    "..vvvbvBBabxxVVxxxyabvvbvvvv.",
    "....vbvVcbavxXXXXYbaBVvvb....",
    "....vYYVVvbayYYYYbavvxxxvv...",
    "...vVVVVXxYaaaaaaavVXVXVVy...",
    "..vYyYVVVVxYbbvvbyYxVVVYyyb..",
    "..vyYybyVwVVVwWWVVVwVvayYyy..",
    "..cwVYbyYYYbyYYyybYyyybyVVVv.",
    ".BBCcVbYYyybYYyyybYbYYvVcccb.",
    ".BCDcbaVwVVVxxxXYVVVVVvaBcDB.",
    "...CBBaBBcCcCcCCcccccBaaBcCc.",
    "bxVwcBaBBCDBBcDCBBcDcBBavVWVy",
    "axXxxbBBcDDcBcDDcBCWCBBaYYxXY",
    "ayYxxbYVcCccBcCccccCcVVbyXYVb",
    "aaaayaxYxXVVVVVVVVXXXYxbaaaaa",
    "baaaaaYXxXXYXXxxXxXxxxxbaaaaa",
    "vvvvbayyxXXYxXxXXXxXYYyaavvVv",
    "ysLZxbabbYyyyyYYyYyyybaavzTLZ",
    "kSLkkqqqqqqqqqqqqqqqqqqqkkSLz",
    "kZzkkQqqqqqqqqqqqqqqqqqqkkZsk",
    ".kkk..qqqqqqqqqqqqqqqqqQ.....",
    "......qqQQQQQQQQQQQQQQqQ.....",
    "......qQQQQQqqqqqqQQQQqQ.....",
    "......QQQQQQQqqqqQQQQQqQ.....",
    ".......qQQQQQq.QqQQQQQQ......",
    ".......qqQQQqq.QqQQQQqQ......",
    ".......Qqqqqqq.RqQQQQqQ......",
    ".......Qqqqqqq..qqQQQq.......",
    ".......Qqqqqqq..qqqqqq.......",
    ".......oOOoooq..qqqqqq.......",
    ".......OPPPOoq..qqoooo.......",
    ".......OPPPoo...ooOPPPO......",
    "........oooo....ooOOOOo......",
    ".................oOPPOO......",
    "..................oooo.......",
]

VUE_DOS = [
    "...........HhHHHHHHk.........",
    "........HhhhiiimmmmiHI.......",
    ".......HimHHHHHHimmmmiH......",
    "......HmmmHHimiiimmmmmmi.....",
    ".....HmmmmiiimmmmimmmmmiH....",
    ".....HnmmmmmimmmmmmmmmmnH....",
    "....IiKnnmmmmmmmmmmmmmmniH...",
    "....hmKKnnnmmmmmmmmmmnKmmh...",
    "....HmmnmnKmnmmmmmmnmmnmmh...",
    "...hHmmmmmmmnnmnKmmmmmmmmHH..",
    "...himmmmmmmmmmmmmmmmmmmmmH..",
    "...himmmmmmmmmmmmmmmmmmmmmH..",
    "...himmmmmmmmmmmmmmmmmmmmmh..",
    "...HmmmmmmmmmmmmmmmmmmmmmmHI.",
    "..hmmmmimmmmmmmmmmmmmmmimmih.",
    "..hmmmmHmmmmmmmmmmmmmmmimmmh.",
    "..hmmmiimmmmmmmmmmmmmmmiimmiI",
    ".himmmimmmmmmmmmmmmmimmmiimmh",
    ".hmmmiimmmmimmmmmmmmimmmiimmh",
    ".hmmmimmmmmHmmmmmmmmimmmiimmh",
    ".hmmmimmmmmHmmmmmmmmmimmmHiHI",
    ".kHmmimmmmiimmmmmimmmiimmHiH.",
    "..hmmHimmmimmimmmiimmmHimHiH.",
    "..HimHHmmiimmimmmmHmmmHimHHH.",
    ".HHhHHHimmHmmimmmmHmmiHiiHHHi",
    "..vbvvyyYYyYVYyYYyyYYyyyyvvv.",
    "....bbyyyYyyyYYYYyyyyvbvy....",
    "....YVYYbvvyyyYYYyyyyyYYYv...",
    "...bVVVVYYyvyyyyyvyyYYVVVb...",
    "..vayYvVVxxvVVVYYVVVxVVvyyy..",
    "..vyyybaVVVVVVVVVwVXVvbbyyy..",
    "..vVVvbbyyyvbyYyYayYyybvVwVB.",
    ".vBBccvYyyybbyYyyabyyxvVccCb.",
    ".vcDcBaVVVVVVxVVxVVVVVvBBCCB.",
    ".vcCBBaBBccccccccccCcBaaBcCB.",
    "vYVwcBaBcCCBBcDCBBcDcBaaBVWVv",
    "vxxxxbBBcDDBBCWDcBCDCBBayYXXy",
    "vVYxYbVVCCccccCccccCcVVbyxYVb",
    "baabybYYXXXXVVVVVXXXXxYbyybaa",
    "baaaabYXxXXYxXYxXYxXxXxbaaaaa",
    "vvvvbabyYXXYXXxXXxXxxybabvvvv",
    "YzTzXaaabyyyyyyyyyyyyaaaYZTLV",
    "kzTkkqqqqqqqqqqqqqqqqqqqkkTLk",
    "kkkkkQqqqqqqqqqqqqqqqqqqkkZzZ",
    ".kk...qqqqqqqqqqqqqqqqqq.kkk.",
    "......qqqqQQQQQQQQQQQQqq.....",
    "......qqqqqqqqqqqqQQQQqq.....",
    "......QqqqqqqqqqqqQQQQqQ.....",
    ".......qqqqqqq.qqQQQQQQ......",
    ".......qqqqqqq.QqQQQQQQ......",
    ".......qqqqqqq.QqQQQQQq......",
    ".......qqqqqqq.QqQQQQqQ......",
    "......qqqqqqqq.QqQQQQq.......",
    "......qoqqqqqq.QqqQQqq.......",
    "......qoOOOOoq.Qqqqqqqq......",
    ".......Oooooo..Qqqqqqqq......",
    "........oooo...oooooooo......",
    "................oOOOOoo......",
    "................oooooo.......",
]

VUE_PROFIL_PAS = [
    "............................",
    "..........Hhhhhhhh..........",
    ".......HHHmmmmmiHHhhhI......",
    "......HimmmmmmiHHHimmiH.....",
    ".....innmmmmmmiiminmmmmi....",
    "....IiZKnmmmmiimmnnHHHmH....",
    "...HinnnKmnnmimnKnHhhhHmH...",
    "...HinmmmnnmmmnnKmhnKmhHH...",
    "...HimmmmmmmimnnnimSTSmhH...",
    "..HimmmmmmmmHmmmiHSTTTzhH...",
    "..HimmmmmmmimmmihnSTTTSiI...",
    "..HimmmmmmiimmihIzTSSSTn....",
    "..HimmimiiiiiihizTSiimsn....",
    "..HHmiimiiiHhgGnszIGiIgg....",
    "..HmmimmiHHIhggGjjGJgkJj....",
    "..HmmimmHiSSniZsLkGsGkIj....",
    ".HimiimiHiSnSTTTTTnLIZnn....",
    ".hmmHimiHHzKSTTTTTSzTznSn...",
    "himmimmiHhizTTTTTTTZnnzSm...",
    "hiiiimiiihHizTTTTTTTTSzmL...",
    "hiHHiiiimHHszSTTTTTTzKKI....",
    "hHHHiiHmmiHInSTTTTTTKKmn....",
    ".HHHiiHimiHhmKSTTTTTTSZ.....",
    "..hHimHHmmHhiKKzKSTTLzn.....",
    "..hHHHHHHHhhHnKKnmImmk......",
    ".HHHHHHHhhhhhhInKiIks.......",
    "..yvVyybaVBBbaavYvv.........",
    "......vvBBBcVvbaaaa.........",
    "......vBBVVVVVyYvvbv........",
    "......vvVXVVVVyVVVVV........",
    "......vaYxYyYbbvVVVVYv......",
    "......vavyyyYvabyyxyyYv.....",
    "......vavYyxVVBbbvyvyyv.....",
    "......vavYVwccBvVVVVwVv.....",
    "......vcBccBBccBccccccv.....",
    "......vBBBccBBcBaBCccBv.....",
    "......vaaBccBCWvaBDCBB......",
    "......vVcaBcVXxXvBccBc......",
    "......yYYvBVxXXxyaVVv.......",
    "......yxXYvYxxYvaabXY.......",
    "......ayXxybYybavVVyY.......",
    "......aabbbaaaavzSSxy.......",
    "......vaaabbaavZTTTZy.......",
    ".......aaaaaaavZSTSYa.......",
    ".......aabvvvvvYxxVba.......",
    "......RqqQQQQQQQqqqqqQ......",
    ".......qQQQQQQQqqqqqqq......",
    "......QqQQQQQQqqqqqqqq......",
    "......qQQQQQQQqqqqqqqqQ.....",
    ".....QQQQQQQQQqqqqqqqqqQ....",
    "....QqQQQQQQq...qqqqqqqQ....",
    "...QqqQQQQQQ....Qqqqqqqq....",
    "...qqqQQQQq......qqqqqqqoooR",
    "..qoooqqqq.......QqqqqooOPPP",
    "..oooooqqQ........qqqqoooPPP",
    "...oooOOOO.........qoooooooP",
    "....oOOOPPO........ooooooO..",
    ".....OoOPPO.........ooo.....",
    "......ooooo.........o.......",
]


# retouches de l'extraction : bas de la main de profil (rose du pull), liserés clairs
VUE_PROFIL_PAS[44] = VUE_PROFIL_PAS[44][:15] + "kZZk" + VUE_PROFIL_PAS[44][19:]
VUE_PROFIL_PAS[45] = VUE_PROFIL_PAS[45][:6] + "q" + VUE_PROFIL_PAS[45][7:]
VUE_PROFIL_PAS[52] = VUE_PROFIL_PAS[52][:27] + "P"


# ======================= MARCHE =======================
LARGE_PROFIL = 28   # toutes les vues de profil ont 28 colonnes : même origine


def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes, bras):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_debout():
    """Haut de la vue en marche, jambes droites redessinées sous le pull (x 7..19)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 46, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQQQQQQQqq"                   # ombrage par colonne, lumière à l'avant
    for y in range(46, 55):
        for i, c in enumerate(jambe):
            g[y][7 + i] = c
    for y, (x0, s) in zip(range(55, 59), ((7, "oOOOOOOOOPPPOo"), (7, "oOOOOOOOOOOPPOo"),
                                          (7, "oOOOOOOOOOOOOPO"), (8, "ooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 47, 13, len(g) - 1, {"Q": "q", "O": "o", "P": "O"})
    remplace(g, 14, 47, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O", "O": "P"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 4), bras_d=(24, 28), jambe_g=(5, 14), jambe_d=(15, 23),
              jambes=(48, 58), bras=(34, 44))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cf), pas_face(d, "B", **cf)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : bas du pull (bande noire) derrière
    for y in range(40, 46):
        for x in range(14, 22):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "a"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 9, 28)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 8, 28, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 31, 4, 44)
    for y in range(31, 42):
        g[y][5] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 24, 31, 28, 44)
    for y in range(31, 42):
        g[y][23] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 22, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 23, 20)
    for y, r in enumerate(VUE_DOS[:25]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue09", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

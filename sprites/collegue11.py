"""Collègue n°11 : Jérémie (projeteur), version détaillée.

Cheveux gris en pointes, lunettes rectangulaires noires, moustache et bouc gris, chemise en jean bleue
(poches, boutons clairs), jean foncé, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 6,2), k-means par matière (boutons à part).
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
De dos, la référence a un pied levé : la jambe droite est refaite en miroir de la gauche.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux, moustache et bouc gris
    "h": ((84, 73, 73), "hair"), "H": ((107, 102, 100), "hair"), "i": ((129, 125, 123), "hair"),
    "I": ((150, 147, 143), "hair"), "m": ((165, 162, 159), "hair"), "n": ((181, 179, 175), "hair"),
    "K": ((200, 196, 193), "hair"),
    # chemise en jean (D : reflet), boutons clairs
    "a": ((36, 52, 78), "haut"), "b": ((44, 64, 94), "haut"), "B": ((51, 77, 111), "haut"),
    "c": ((63, 98, 138), "haut"), "C": ((80, 122, 163), "haut"), "D": ((108, 148, 188), "haut"),
    "w": ((214, 222, 230), "haut"),
    # peau
    "k": ((121, 81, 75), "skin"), "Z": ((145, 103, 94), "skin"), "z": ((183, 116, 100), "skin"),
    "s": ((166, 129, 119), "skin"), "S": ((198, 144, 127), "skin"), "T": ((215, 162, 145), "skin"),
    "L": ((240, 175, 147), "skin"),
    # lunettes noires
    "g": ((30, 28, 32), "verre"), "G": ((52, 46, 50), "verre"), "j": ((96, 72, 70), "verre"),
    # jean foncé
    "q": ((32, 36, 50), "pant"), "Q": ((50, 58, 80), "pant"), "R": ((72, 82, 108), "pant"),
    # chaussures marron
    "o": ((54, 41, 38), "shoe"), "O": ((75, 57, 50), "shoe"), "P": ((109, 75, 63), "shoe"),
    "U": ((130, 96, 78), "shoe"),
}
CONTOUR = {"hair": (62, 58, 60), "haut": (24, 34, 54), "pant": (18, 20, 30), "skin": (100, 62, 54),
           "shoe": (34, 24, 20), "verre": (20, 18, 22)}
SOMBRES = set("hgGaqoO")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    ".............mnIH...............",
    "............InmmimnHH...........",
    "..........minnmnnIKiin..........",
    ".........KnIKnmKnmKmIKIH........",
    "......H.mKmmKnmKKKKIIKIHHH......",
    ".....HmimKIiKnimmKIiIKiim.......",
    ".....HnIinmHIniiImiimIimIH......",
    "....hhiiiiniHIIHiiHiiHIiHHH.....",
    "....HiiissssZiiHHiiZsZZZiHhH....",
    ".....IisTLLLSSsssSSTLLTSsIiH....",
    ".....nsSLLLLLLLLLLLLLLLTSImH....",
    ".....nsSLLLLLLLLLLLLLLLLSnmH....",
    ".....KTSLLLLLLLLLLLLLLLLSKmH....",
    ".....IsSSSSSSTLLLLSSSSSTSIIH....",
    ".....jssjjjjjSLLLTjjjjjZSHHj....",
    "....jGjGkjjjGjTTTjGjjjjGkjjG....",
    "..ZsGggssjjGZZGjGGskjjZsggGsZ...",
    "..kTjggssSjGTZZssjLigiSSGGjSZ...",
    "..kSZGGSLTGGLZSLTjTsgsLTGjGSz...",
    "..kSzGkzLLTTSkTLLZZTTLLSZjkSZ...",
    "...ZSGSkZZZZjsLLLTjZZZZkSkzzs...",
    "...SZjLTsssZZzTLTzZzzssTTZjZ....",
    "....sZTLLLLzkhkZkhkzSLLLTks.....",
    ".....kSLLLSkhHhhhHHkZTLLSZ......",
    ".....sZTLTkhkZZZZZkHkSLLZs......",
    "......ZzLTksTTTTTLSsZSLSk.......",
    ".......kSSsLTSZZZSTTszSZ........",
    "........kZsLTTSKTTTnSZk.........",
    "........ahHnnnKKKKKKihhb........",
    ".....bBaacBbmmnKnKIHbcaaaa......",
    "....BBccaCCBabbbkkbBCCaBccBb....",
    "...BcCCcaCccbkZzzZbcCCaBCCcB....",
    "..BCCCCcacBBBbZSsbBBBcBcCCCCB...",
    "..aCCCCCBaccBBasCaBCcaBCCCCCB...",
    ".CcCCCcCCCCCCcBBBcCCCCCCcCCCcC..",
    ".BCCCcaCccccCCcawCCccccCBBCCCc..",
    ".aCCCBaCcCCccCcaCCccCCccBBCCCc..",
    "wBCCcaaCcccccCcacCccccccBacCCcc.",
    "BCCCcaBCcCCCcCcBwCccCCCccaBCCCcb",
    "BcCCcaBccCCccCCBwCCcCCccBaBCCCcB",
    "aBBBBaBCccccCCCBCCCccccCBaaBBBBb",
    "BCCcaaBCCCCCCCCBwCCCCCCCBaacCCBb",
    "bbBBaaBcCCCCCCCBCCCCCCCCBaaBBBbb",
    "ZTTsZaBcCCCCCCCBwCCCCCCCBaksSTSk",
    "zLLzzbBBCCCCCCcBwCCCCCCcBbSzTLTk",
    "zLLkZbaacCCCCCcBCCCCCCcBaaZkTLSZ",
    "szLSkbaaaBcCCCBaBCCCCBaaabkzTSZ.",
    ".sZZ..qqqqQQQQqqqQQQQqqqq..ZZZ..",
    "......qQQQqqqqqqqqqqQQQQq.......",
    "......qQQQQQQqqqqqQQQQQQq.......",
    ".......qQQQQQqQ.qqQQQQQq........",
    ".......qQQQQQq...qQQQQQq........",
    ".......qQQQQQq...qQQQQQq........",
    ".......qqQQqqq...qQQQQqq........",
    ".......qqqqqqq...qqqqqqq........",
    "......QOooooqq...qqoooOOO.......",
    ".....qPUUPOOOq...qoOPPUUPO......",
    ".....qPUUPOOOq...qoOOPUPPo......",
    ".....qPUUUPOo.....qoPUUUPo......",
    "......oooooq.......oooooo.......",
]
VUE_DOS = [
    ".................K..............",
    ".............niIKnm.HHmH........",
    "..........nHnnmnKnmnHi..........",
    ".........iKmnnmKKmnKInn.........",
    "........HIKnImmnIImmInmiH.......",
    ".......mIImnIimmiIIIIIIIIm......",
    ".......nIIImIiImiIiIIImImm......",
    "......nnIIiiiiiiIIIIIIIImm......",
    "......mIIIiiHiiiiiIiIIIIInn.....",
    "......mIIIIiiiIIiiIIIIIIImK.....",
    "......nmIIIiIiIIIHIIIIIImmK.....",
    "....HnmnmIIImIIIIiIIIIImnnn.....",
    "....HmmnnmIIIIIIIIIIIIInKnI.....",
    "....HimnKnnmIImIInmmmnInnmI.....",
    "....HimmnmnnnImIIKmmnnmnmIih....",
    "....hHmmnmmmnImImKnmmmImmIih....",
    "...sSHiIIIIIIIIIImmIIIIIIIHZsZ..",
    "..SzThHIIIIIIIIIIIIIIIIIiikzSk..",
    "..SzThHHIiIImIIIIIIIIiIIiHkSSk..",
    "..SZSkHHiIiIIIIIIiIIiIiiiHkSSZ..",
    "...ZZZhHHIIiIIiiiiiiiiiiHHkzZ...",
    "....kkkHHiiiiiiiiiHiHiiHHkkZS...",
    ".....ZZkiHHHiHHHHiHiHHHHZZkT....",
    "......ZZHHHHHHHHHHHHHHHHZZZ.....",
    "......ZZzkHHHHHHHHHHHHkZzk......",
    ".......kzzkHHHZssZZiHkZzks......",
    "........ZkZHiiIssssiHZZks.......",
    ".........haaaaaaaaaaaah.........",
    ".......bbaBCCCCCCCCCccaab.......",
    "......aBBBBcccccccccBBBBBa......",
    "....cBccCCCcccccccccccCCCcBB....",
    "....BCCcCCCCCCCCCCCCCCCCCcCCB...",
    "...aCCCcCCCCCCCCCCCCCCCCCCCcBb..",
    "...BCCCcCCCCCCCCCCCCCCCCccCCCB..",
    "..CcCCcBcccCCCCCCCCCCCcccBCCCc..",
    "..cCCCBacCCccccCCCccccCCBaCCCCa.",
    ".CBCCcBaCCCCCCCcccCCCCCCBacCCCa.",
    ".ccCCcaaCCCCCCCCCCCCCCCCBaBcCCB.",
    "bBCCcBaBCCCCCCCCCCCCCCCCcaBcCCca",
    "bBcCcBaBCCCCCCCCCCCCCCCCcaacCCca",
    "bBBBBaaBcCCCCCCCCCCCCCCCcaaBBBca",
    "bccccBaccCCCCCCCCCCCCCCCcaaBcCCa",
    "bbccBaaBcCCCCCCCCCCCCCCCcaaBBcba",
    "kTTZkbaBcCCCCCCCCCCCCCCCcabbZsTk",
    "kTLzzsaBBcCCCCCCCCCCCCccBakzZSLk",
    "ZSLzkkaaaBcCCCCCCCCCCCcBaabkkSTk",
    ".ZSSzkbaaaBcCCCCCCCCcBaaaabbzSkT",
    "..ZZZ.qqqqqqqqqqqqqqqqqqqq.ZZZ..",
    "......qqqqqqqqqqqqqqqqQQqq......",
    ".......qQQQQqqqqqqqqQQQQqq......",
    ".......qQQQQqqqQ.qqqQQQQqq......",
    ".......qqQQQqqq..qqqqqqqq.......",
    "........qQQQqqq..qqoOOqqq.......",
    "........qQQQqqq..qoOOOOqq.......",
    "........qQQQQQq..qooooooq.......",
    ".......qqqQQQqq..QqooooOO.......",
    ".......oOoqqqqq..Qqoooooo.......",
    ".......oOooooOo...ooooooq.......",
    ".......qoOOOOOo....qqqqq........",
    "........qooooo..................",
]
VUE_PROFIL_PAS = [
    "..........H.......H.........",
    "...........m.iI...H.........",
    "..........inmmnKK.HK........",
    "....HHnnnnmmmmmmnnmnK.iI....",
    "...HiIIImmnImnmIIKnmKIiK....",
    "..hHiIIIIimIInKKiIKInIKK....",
    "....iiimIInnIiiImHIImInm....",
    "..HiiiiImIIImiiiiHHiIiI.....",
    ".hiHHIIiiiiiHkZsssZZIHH.....",
    "hHiHImiimmmIiZSLLLLTLSkT....",
    "hiIIIImmmImmmSLLLLLLLLZT....",
    "hiiImnnnnmKKKmTLLLLLLLLz....",
    "hiImKnnKKnKKKmTLLLLLLLLzT...",
    "himmmmnnmnnmIsTLLSssssLzT...",
    "hiimnImmmnnnITLLTZGGGGSz....",
    "hiiIiImHHHIIITSSjGjjjjjj....",
    "hHHiiiksTShhGGGGgZkGgskg....",
    "HHHiiHkLZzSHsTTTksLmgSkg....",
    ".hHHHHkTZzTZsLLLssLmhSZTs...",
    ".hHHHHkTzzTTLLLLTZLTSsZLTs..",
    ".HHHHHkzTTLLLLLLLSZZZkSLLZ..",
    "..hHHHHkzSTLLLLLLLTSsZzzzZ..",
    "...hHHHhkZSLLLLLLLLsHHkhk...",
    "....HHHkzzzLLLLLLLsHHHhh....",
    ".....HHZzzzSLLLLLSHHSSsZ....",
    "......hZzzzzSLLLLTZTLLs.....",
    "......ahkzzzzSLLLTTTLT......",
    "......BcBhhkZzzSSsKKKK......",
    ".....cBBCCCBhhZZZkiK........",
    ".....BBaBBCCCcbbabb.........",
    "....cBcccBaBCCCCBbb.........",
    "....BcccCCcBBcCCaaBb........",
    "...aBcBcCCCCcaBcaBBa........",
    "...aBcBcCCCCccBaccBa........",
    "...aBaBcCCCcBCCCCCca........",
    "...aBaacCCCcaCCccCcCC.......",
    "...aBaacCCCcacCcCCcwa.......",
    "...aBaacCCCCcBCcccBCa.......",
    "...aBaaBcCCCcBCcwwcCa.......",
    "...aBBaBcCCcBBCccccCa.......",
    "...aBBaBcccCCcBCCCcca.......",
    "...aBBBaBBCCCcaBCCcwa.......",
    "...aBcBaacccbZSbaccCa.......",
    "...aBccBaBBbTLLTbccCa.......",
    "...aBBBBaabTLLLSbcBBa.......",
    "....baaaaakSLLLSacBB........",
    "....qqqqqqkZSTTzqqqq........",
    "....qqqqqqqkZZZkqqqqQ.......",
    "....QqqQQQQQQqqqqqqqq.......",
    "...QqqQQQQQQQqqqqqqqqQ......",
    "...qqQQQQQQQQQqqqqqqqq......",
    "..qqQQQQQQQQ..QqqqqqqqQ.....",
    ".qqqQQQQQQQ....qqqqqqqqqoOU.",
    ".oqqQQQQQq......qqqqqqoPUUO.",
    "OooqqqQQq.......qqqqqoOOOOOq",
    "Oooooqqqq.......qqqqoooOooq.",
    ".OoooOOOOo.......qoooooooo..",
    "..QoOOOUUUo......QoooooQ....",
    "...qOPUUUUo.......ooo.......",
    "....Qooooo..................",
]


def jambe_miroir(rows):
    """Jambe droite (x 16..26, lignes 48+) = miroir de la gauche (pied levé dans la référence)."""
    g = grille(rows)
    w = len(g[0])
    for y in range(48, len(g)):
        for x in range(16, 27):
            g[y][x] = g[y][w - 1 - x]
    return ["".join(r) for r in g]


VUE_DOS = jambe_miroir(VUE_DOS)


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
    """Haut de la vue en marche, jambes droites redessinées sous la chemise (x 5..17)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 46, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQQqQRRRRQq"                  # jambe arrière sombre, jambe avant éclairée
    for y in range(46, 56):
        for i, c in enumerate(jambe):
            g[y][5 + i] = c
    for y, (x0, s) in zip(range(56, 60), ((5, "oOOOOOOOOOPPUOo"), (5, "oOOOOOOOOOOPPUOo"),
                                          (5, "oOOOOOOOOOOOOPPO"), (6, "ooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 48, 13, len(g) - 1, {"Q": "q", "O": "o", "P": "O", "U": "P"})
    remplace(g, 14, 48, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(26, 31), jambe_g=(6, 15), jambe_d=(16, 25),
              jambes=(47, 59), bras=(34, 47))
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
    # la main pendante disparaît : chemise derrière
    for y in range(41, 46):
        for x in range(9, 18):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "c"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 7, 29)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 6, 29, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 32, 5, 47)
    for y in range(32, 46):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 29)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 26, 32, 31, 47)
    for y in range(32, 46):
        g[y][25] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 25, 24)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 26, 21)
    for y, r in enumerate(VUE_DOS[:27]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue11", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

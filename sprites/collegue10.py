"""Collègue n°10 : Christina (assistante), version détaillée.

Cheveux longs ondulés brun foncé avec mèches grises, lunettes rondes (monture brun-rouge),
petites boucles d'oreilles, pull bleu marine, pantalon gris-vert foncé, chaussures sombres.
Carrure large (~34 px).

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 5), k-means par matière.
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
De face et de dos, la référence a un pied plus haut que l'autre : la jambe gauche est refaite
en miroir de la droite, et le bas des jambes devient chaussure.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux brun foncé, mèches grises (n, K)
    "h": ((45, 36, 37), "hair"), "H": ((60, 49, 46), "hair"), "i": ((74, 62, 57), "hair"),
    "I": ((84, 71, 65), "hair"), "m": ((97, 82, 75), "hair"), "n": ((112, 98, 92), "hair"),
    "K": ((142, 126, 120), "hair"),
    # boucles d'oreilles
    "E": ((216, 204, 200), "verre"),
    # pull bleu marine
    "a": ((20, 20, 32), "haut"), "b": ((25, 26, 40), "haut"), "B": ((30, 31, 48), "haut"),
    "c": ((38, 40, 60), "haut"), "C": ((48, 52, 78), "haut"), "D": ((68, 74, 106), "haut"),
    # peau
    "k": ((120, 82, 72), "skin"), "Z": ((139, 97, 84), "skin"), "z": ((160, 119, 104), "skin"),
    "s": ((185, 139, 122), "skin"), "S": ((207, 162, 144), "skin"), "T": ((230, 183, 162), "skin"),
    "L": ((247, 200, 174), "skin"),
    # lunettes : monture brun-rouge
    "g": ((67, 44, 37), "verre"), "G": ((88, 65, 55), "verre"), "j": ((112, 78, 66), "verre"),
    "J": ((124, 95, 83), "verre"),
    # pantalon gris-vert foncé
    "q": ((30, 33, 32), "pant"), "Q": ((47, 51, 48), "pant"), "R": ((68, 72, 68), "pant"),
    # chaussures sombres
    "o": ((24, 20, 22), "shoe"), "O": ((38, 32, 33), "shoe"), "P": ((62, 54, 54), "shoe"),
}
CONTOUR = {"hair": (34, 26, 26), "haut": (14, 14, 24), "pant": (16, 18, 18), "skin": (100, 64, 56),
           "shoe": (14, 11, 12), "verre": (40, 28, 24)}
SOMBRES = set("hHabBqQoOgG")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    ".............iHHHHHh..............",
    "...........IiHHiiiiHHI............",
    "..........hHiiImmIiiHHHH..........",
    ".........HiImmmIimIIiHiiH.........",
    "........iIInnIIIiHmiHIIIIi........",
    ".......iIInnHhhHiHHIimnnnii.......",
    "......nHImniiImIiIZsszmInnHm......",
    "......IhimnIsLLTSSLLLLSZimiH......",
    "......hHinmSLLLLLLLLLLLSiiih......",
    "......HiInzTLLLLLLLLLLLLzmiHI.....",
    ".....gHmjjSLLLLLLLLLLLLLSJniG.....",
    ".....gmmGsTLLLLLLLLLLLLLTjjnm.....",
    ".....gIHJTzjjjsLLLLSjjjZTzGnn.....",
    ".....GihKZjzzZGSLTSjZzzjJzGIG.....",
    ".....iHgjjSjGGJjSSjZjGjsjJgHg.....",
    ".....IHggssZGgsggggsGGjssgghg.....",
    ".....igjGzTsgjSGssgSJGsLSgjHg.....",
    ".....HimmzTTSSTITLmTSsTLzZnHH.....",
    ".....hiizZsTTTZsLLSZTLLszzIHhm....",
    "....HiIHITsmImsTSSLSmIISTZHHHh....",
    "....HIihiTLTTLLTssTLLTTLTmhiHHi...",
    "...HIiihHsLLLLSTLLTSLLLLsihIiIKm..",
    "..InKHIHhITLLLTssssTLLLSZhhIIHKH..",
    "..IKIHmIhhZTLLLLLTLLLLTZhhImIHKh..",
    "..IIhHmmihhZSTLLLLLLTSZhhimmIHhI..",
    "...HhHInIHhhmZsTTTTsZmHhhImIihH...",
    "....hhHImIhhZzZZZZZmZZHhHIiiHh....",
    "....hhhHIIhhhmzsssssnHhhIihhha....",
    "...CBcBhhihBBhHnKKKihcBhIHBBccB...",
    "...BCCCBBCBccBBBaaBBccCcCcBCCCBC..",
    "..CcCCCBcBcCCCcBBBBcCCCcccBCCCCa..",
    "..BCCCcBBcCCCCCCCCCCCCCCCcBccCCB..",
    ".ccCCcBBcCCCCCCCCCCCCCCCCCcacCCcc.",
    ".BCCCcacCCCCCCCCCCCCCCCCCCcacCCCB.",
    ".BCCCBaBCCCCCCCCCCCCCCCCCCcacCCcB.",
    "CcCCCBaacCCCCCCCCCCCCCCCCcBaBcCCcC",
    "aCCCcBaaBccCCcBBBBBBcCCCcBBaBcCCCa",
    "BCCCBaaaBBBccccccccccccBBBBaaBCCca",
    "cCCcBaaBBBcCCCCCCCCCCCCcccBaaBccca",
    "BcBBaaaBCCCCCCCCCCCCCCCCCCcBaaaCca",
    "kTTSkBaBcCCCCCCCCCCCCCCCCCcBaZsLLk",
    "kTLSSkaBBcCCCCCCCCCCCCCCCcBaCTLLLk",
    "kTTZSkaaBBcCCCCCCCCCCCccBBaakTZTLZ",
    "zSTzkkBaaaaBcCCCCCCCCcBaaaaaksZTSz",
    ".sszs.QQQQqqqqqqqqqqqqqqqQQq.zzzz.",
    "..zZ..RQQQQQQQQQQQQQQQQQQQQq......",
    "......RQRRRRRQQQQQQQQRRRRRQq......",
    ".......QQRRRRRQqqqqQRRRRRQQR......",
    ".......RQRRRRRQQqqQRRRRRRQR.......",
    ".......RqQRRRRQqRRQRRRRRRQR.......",
    "........RqQRQQQq..qQRRRRQQ........",
    ".........qqqqqqq..qQQQQQQR........",
    ".........qqqqqqq..qQRRRQQR........",
    ".........OoOOOOP..PQRRRRO.........",
    ".........QRRRRQQ..PPOPOOo.........",
    ".........RRRRQR...OOQRRRQQ........",
    "..........QQQQ....PQQRRRQO........",
    "..................oQQQQPOo........",
    "...................oooooO.........",
]
VUE_DOS = [
    "..............iHHHHHH.............",
    "...........mmIhiIIiiHHi...........",
    "..........ihHHHHHiIiiiiHn.........",
    ".........HHiiHHHiiiiiiiiHm........",
    "........iHIIiiHHiiiiiiInIHn.......",
    "........HmnIiiHHiiiiiiIInIi.......",
    ".......iInmmiIiiiiiiiinnnnin......",
    ".......HInImInIIiiiiiimnnmIi......",
    ".......HimImnmmIIiimmmmmmiiH......",
    ".......HiiiInmmmnmInnnIImiiHn.....",
    "......hHiiiImIImnmIImnIIIiiHH.....",
    "......HHiiiimIIIIIIiIIiiiiiHh.....",
    "......hHHiiiIiiiiiiiiiiiiiiHh.....",
    "......hiHiiiiiiiiiiiiiiiiiiHh.....",
    ".....HhiHiiiiiiiiiiiiiiiiiiihn....",
    ".....KHiHiiiiiiiiiiiiHiiiiiiH.....",
    ".....EHIHiHHiiiiiiiiiHHiiiiiHE....",
    "......iIHiHHiiiiiiiiHHHiiHHHH.....",
    ".....IiIHiHhiiHiiiiiHiiiIHHiH.....",
    ".....HIIHiiHHiHiiiiiHiiiIHHIIi....",
    "....HIIiiiIHHHHiiiHiHiiiIHHInin...",
    "....imIHiimHHiiiiiiiHiiiIiHimmH...",
    "...HmmiHiImHiIiiiiiIiiiimmHHImii..",
    "...HIiHHimIHImiiiiiIiHiiImIHHIiH..",
    "...HiiHHIIiHImiiiiiIIHiiimIHHiHH..",
    "...HHHhimiiHImIiHiIImHHiHiiHhiHm..",
    "....hhhHiihHImiIHiIImHHiHiiHhhi...",
    "....hhhHiihHiIIiHHIIIHHiHHHhhh....",
    "....BcBhHHHhHiIiHHiIiHHHHHhhhBB...",
    "...BCCcBhHHhHHiiHhHiHHHHHhhhcCcC..",
    "..CcCCCBBhHhhHHiihHHHhhHHhBcCCCc..",
    "..cCCCcBBBHhhhHHHhHHhhhhHhBcCCCcC.",
    ".mcCCCcaBBBBchhHhhhhhBBBhBBBCCCCB.",
    ".HCCCcBaBccccBBhhhhhBccccBBacCCCB.",
    ".cCCCcaaBCCCCccBBBBccCCCCcBaBcCCB.",
    ".cCCCcaaBcCCCCCCccCCCCCCCcBaBcCCCC",
    "ccCCcBaaBBcCCCCCCCCCCCCccBBaaBcCCB",
    "ccCCBaaBccCCCCCCCCCCCCCCCcBBaBcCCB",
    "cccBBaaBcCCCCCCCCCCCCCCCCCcBaBBBBa",
    "cBBBaaaBcCCCCCCCCCCCCCCCCCcBaaaaaa",
    "kSzkkcaBccCCCCCCCCCCCCCCCCBBaCkkz.",
    "kTTsSkaaBBcCCCCCCCCCCCCCcBBaaZzSTz",
    "ZTSkzkBaaaBBCCCCCCCCCCcBBaaaaZZzTz",
    ".sTsk.CaaaaaBBBBBBBBBBBaaaaakZzZsz",
    "..ZZ..RqQQQQQQQQQQQQQQQQQQQq..ZzZ.",
    ".......qQQRRRRRRRRRRRRRRRRQq......",
    ".......qQQRRRRQQQQQQQQRRRRQq......",
    ".......QQQQQQqqqqqqqQQRRRRQq......",
    ".......RqQQQQQQqqqqQRRRRRQq.......",
    ".......RqQQQQQQqR.qQRRRRRQq.......",
    "........RqQQQQQq..qQRRRRQqQ.......",
    ".........qQQQQQq..qQRRRRQq........",
    ".........qqQQQqq..qqqqqQQq........",
    ".........Ooooooo..oQQQQPPR........",
    ".........PQQQQPO..OQRRRQOR........",
    "..........QQQQQQ..OPQQPQOP........",
    "..........RQQQQ...OOOOOOPoR.......",
    "..................OOOOOOOOR.......",
    "...................QoooooR........",
]
VUE_PROFIL_PAS = [
    "..............................",
    "............HHHHHHHHI.........",
    "..........iiiiiiiiiiHHI.......",
    "........IiIIIiiiiiiiiiHi......",
    ".......HImIIIIIIIIiiImmIH.....",
    "......IHmIIInnnIIiimnnnnmi....",
    "......HiIImnmImmiinKmgGGmG....",
    ".....iHiiimiIImmimKmGzszJi....",
    ".....HHiIiiiIIIiInKjsTTTSJ....",
    "....nhHiHHiiiiiimKJzTLLLTzK...",
    "....IhHHhiiiHHimnKjTLLLLLSK...",
    "....hhHhHiHhiiiInjSLLLTTLSK...",
    "....hHHHiHhHiimnmJTLLSzjsSK...",
    "....hHhHHHiImnmijSLLSZjGJZ....",
    "....hHHHHIIiiiGHsTLLJGGjTJ....",
    "....hHHHHHHHhHhgGGGGgKimEn....",
    "....hHHHHHHHnsjjzsSSjSJmE.....",
    "...HHHHiHHiHzZszSLLLSTSjTKs...",
    "..IhHHiiHHIHzssSTLLLLsSzzSTm..",
    ".nHHhiiiHHIiisSTLLLLLTzsSTz...",
    ".HKIHiiiHHImiinSLLLLLLLLTSz...",
    "miKHHimHHiiniHmSTLLLLLSsSSs...",
    "mimHimmHHHinIHmsSLLLLLTTSZS...",
    "nHHHmmIHIHHIniHZsSLLLLLLSZ....",
    ".IHmmiiiIHhiIIiHZzsTLLLTz.....",
    ".HImIiiIihhhiiIihZznmmmK......",
    ".HIiHiIiHhhhhHHIihZzZZ........",
    ".HiiHiiHhhaBBhHiIHhmnI........",
    ".nHHHiHhhhBcccBhHihcccC.......",
    "..mhhihhhacCCCCBHHcCCCCC......",
    "..nhhHhhaacCCCCcBccCCCCCC.....",
    ".ihHIhhaaacCCCCCBcCCCCCCcC....",
    ".....aaBaBcCCCCCBCCCCCCCCB....",
    "......cBBBcCCCCcBCCCCCCCCB....",
    "......CBBBcCCCCcBcCCCCCCcB....",
    "......CBBaBcCCCcaBCCccccBa....",
    "......CBBaBcCCCCcaCCcBBaa.....",
    "......cBBBBBCCCCcacCCcBBa.....",
    ".....CBBBBaBcCCCCBBCCCCca.....",
    ".....CBBBBaaBcCCCCaBCCCCa.....",
    ".....CBBBBBaaBccBCZkcCCCB.....",
    ".....CBBBBBBaaBBkSLTkkCCB.....",
    "......caaaBBaaakSLLLskCca.....",
    "......CaaaaaaaakSLLLscac......",
    ".......aBBBBBBBkzTLTzCBC......",
    ".......qqqQQQQQQkZzZkkQQ......",
    ".......qqqQQQQQQQQRQQkRq......",
    "......RqQqqqQQQQRRRRRRRq......",
    "......QQQQQqqqQQRRRRRRRq......",
    ".....RQQQQQqqqqqQRRRRRRQR.....",
    "....RQQQQQQQqQ.RqQRRRRRRQ.....",
    "....RqQQQQQQq...QqQRRRRRQ.....",
    "...QqqqQQQqq.....QqQRRRRQ.....",
    "...OPPOOPOO.......OQRRRQQQQQR.",
    "...oPPPOooR.......OQRRQPQRR.RQ",
    "....PPPQQQQ.......ROOOPPPPPPQQ",
    ".....OPQQRRP.......POPQQQQPOO.",
    ".....RPPPQQP.......ROQQPPOO...",
    "......RRRRRR........oooP......",
]
# retouches de l'extraction : branches des lunettes hors des cheveux (face), trou au bout du pied
# avant (profil)
def pixel(vue, y, x, c):
    vue[y] = vue[y][:x] + c + vue[y][x + 1:]


for y in (10, 11, 12, 13):
    pixel(VUE_FACE, y, 5, "h")
for y in (10, 14, 15, 16):
    pixel(VUE_FACE, y, 28, "h")
pixel(VUE_PROFIL_PAS, 46, 21, "Q")
VUE_PROFIL_PAS[54] = VUE_PROFIL_PAS[54][:27] + "P" + VUE_PROFIL_PAS[54][28:]
CHAUSSURE = {"q": "o", "Q": "O", "R": "P"}


def jambes_symetriques(rows):
    """Jambe gauche (x 6..16, lignes 46+) = miroir de la droite ; lignes 54+ : chaussures."""
    g = grille(rows)
    w = len(g[0])
    for y in range(46, len(g)):
        for x in range(6, 17):
            g[y][x] = g[y][w - 1 - x]
    remplace(g, 0, 54, w - 1, len(g) - 1, CHAUSSURE)
    return ["".join(r) for r in g]


VUE_FACE = jambes_symetriques(VUE_FACE)
VUE_DOS = jambes_symetriques(VUE_DOS)


# ======================= MARCHE =======================
LARGE_PROFIL = 30   # toutes les vues de profil ont 30 colonnes : même origine


def profil_pas_a():
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 53, LARGE_PROFIL - 1, len(g) - 1, CHAUSSURE)
    return g


def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes, bras):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_debout():
    """Haut de la vue en marche, jambes droites redessinées sous le pull (x 8..21)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 45, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQQqQRRRRQq"                  # jambe arrière sombre, jambe avant éclairée
    for y in range(45, 55):
        for i, c in enumerate(jambe):
            g[y][8 + i] = c
    for y, (x0, s) in zip(range(55, 59), ((8, "oOOOOOOOOOPPPOo"), (8, "oOOOOOOOOOOOPPOo"),
                                          (8, "oOOOOOOOOOOOOOPO"), (9, "ooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = profil_pas_a()
    remplace(g, 0, 46, 14, len(g) - 1, {"Q": "q", "O": "o", "P": "O"})
    remplace(g, 15, 46, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(28, 33), jambe_g=(6, 16), jambe_d=(17, 27),
              jambes=(46, 58), bras=(34, 45))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cf), pas_face(d, "B", **cf)],
        "droite": [(profil_debout(), ox), (profil_pas_a(), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : pull derrière
    for y in range(39, 45):
        for x in range(14, 23):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "c"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 10, 28)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 9, 28, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 31, 5, 45)
    for y in range(31, 44):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 28, 31, 33, 45)
    for y in range(31, 44):
        g[y][27] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 27, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 28, 20)
    for y, r in enumerate(VUE_DOS[:28]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue10", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

"""Collègue n°7 : Eric (suivi de chantier), version détaillée.

Cheveux poivre et sel courts, moustache foncée et barbe grise, chemise noire à col, pantalon gris
anthracite, chaussures marron. Carrure large (figure ~35 px).

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 4,75) pour une tête de ~26 px. Matières séparées par
couleur (peau : (R-B)/R >= 0,33 ; noir bleuté : chemise au-dessus de la ceinture, pantalon dessous),
puis k-means par matière.
Comme pour Héléna et Marc, les deux profils de la référence marchent (en miroir) : profil debout
reconstruit, 2e pas = 1er pas avec ombrage des jambes inversé.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (haut_commun, W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière). (*) = tons ajoutés pour les rôles communs des motifs partagés.
PAL = {
    # cheveux poivre et sel, moustache, barbe grise
    "h": ((64, 52, 47), "hair"), "H": ((86, 70, 63), "hair"), "i": ((104, 91, 83), "hair"),
    "I": ((130, 115, 108), "hair"), "m": ((152, 133, 124), "hair"), "n": ((178, 163, 156), "hair"),
    "K": ((216, 197, 186), "hair"),
    # chemise noire
    "a": ((31, 31, 36), "haut"), "b": ((42, 42, 47), "haut"), "B": ((47, 48, 53), "haut"),   # B (*)
    "c": ((50, 51, 56), "haut"), "C": ((53, 54, 59), "haut"), "D": ((76, 74, 78), "haut"),   # c (*)
    # peau
    "k": ((69, 49, 44), "skin"), "Z": ((110, 79, 68), "skin"), "z": ((139, 96, 79), "skin"),
    "s": ((165, 117, 96), "skin"), "S": ((188, 136, 111), "skin"), "T": ((216, 161, 129), "skin"),
    "L": ((239, 183, 144), "skin"),
    # pantalon anthracite (légèrement bleuté par rapport à l'échantillonnage)
    "q": ((35, 36, 42), "pant"), "Q": ((54, 56, 64), "pant"), "R": ((76, 78, 88), "pant"),
    # chaussures marron
    "o": ((44, 36, 35), "shoe"), "O": ((59, 46, 44), "shoe"), "P": ((86, 69, 64), "shoe"),
}
CONTOUR = {"hair": (44, 36, 32), "haut": (12, 12, 16), "pant": (16, 16, 22), "skin": (84, 54, 42),
           "shoe": (26, 20, 18)}
SOMBRES = set("hHabBcCqQoOkZ")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "............iHHHHHHHHH.............",
    "..........hhHiiiiiiiiihhh..........",
    ".........HiiiiiiiIiiiiiHHH.........",
    "........HHiimiiiiiiiiiiiHHi........",
    ".......iHiiIImiIIiIIiImiiih........",
    ".......HHiiiHIIIIIiimiiiiiHH.......",
    "......HHiiiiHHiiiIiHiHiHiiiH.......",
    "......HiiiSSszHHHHHHZsSSsiiHi......",
    "......HIImLLLTSsssssTLLLTImii......",
    "......HImmLLLLLLLLLLLLLLTImii......",
    "......HInnLLLLLLLLLLLLLLTnnIi......",
    "......hHITLLLLLLLLLLLLLLTTIHi......",
    "......hHITsZZZsLLLLTZZiHsTiHH......",
    ".....znHzTzHiHZsTLTzHHHZzSHiSH.....",
    "....zzKizSzSIhHsTTTzhhnmzSHzLH.....",
    "....zzSHzTSKKHzTLLLTiHKnSSHZSH.....",
    ".....zTzSTTKKizLLLLLZiKKLTszSH.....",
    ".....sszTLLLKsSLLLLLsSKLLTSzsz.....",
    "......ZHTLLLLLTTLLLTLLLLLTSHI......",
    ".......HSLLLLTszTLTzSLLLLTSH.......",
    ".......HSLLLSzZZzZzzzsTLLTSH.......",
    ".......HsLLTziHHiiiHHisTLTsH.......",
    ".......zZSTSHiZzsSszZiZSTsz........",
    "........hZSsinzsssssInISsHh........",
    "......iiahHInKnmIiImKKmIHhaDD......",
    ".....DaaabCHmKKnIInnKKIhhaabbi.....",
    "....abCCaCCbDnKnnnnnKIhbCbaCCCa....",
    "...aCCCCaCCbaimmmmmmnhabCbaCCCba...",
    "...aCCCCaCCbbakZZZZZkabCCbaCCCCa...",
    ".DbCCCCCabaabbksSSSskbbaaaaCCCCCb..",
    ".DbCCCCCaaaaaCbZTTSzbbaaaaaCCCCCb..",
    ".DbCCCaCbbCCabbkSTsabaabCbbbbCCCa..",
    "aabCCCabCCCCCbbaZSCabbCCCCbaaCCCbaa",
    "aCbbbbaaCCCCCCCabCbbCCCCCCbaabbbbba",
    "aCCbaaaabCCCCCCbaabCCCCCCCbaaaabCba",
    "aCCCCaabbCCCCCCCabbCCCCCCCbbabCCbba",
    "kkbbbaaCCCCCCCCCbbCCCCCCCCCCaaaakZk",
    "ZSzZkabCCCCCCCCCbbCCCCCCCCCCabZZsSk",
    "zLTTSbbCCCCCCCCCbbbCCCCCCCCCaZSSLTk",
    "zLLTSbbbCCCCCCCCbbbCCCCCCCCCaZTLLTZ",
    "zLLLTbabCCCCCCCCbbCCCCCCCCCbaZLLLLZ",
    "zLLLTkaabCCCCCCCbbCCCCCCCCbbaZLLLLZ",
    "zLLLTsaabCCCCCCCbbbbCCCCCbaaaTLLLLZ",
    "zLLTSsaaabbCCCCCbbCCCCCCbbaaaSsTLLZ",
    "SsTSzzaaaabbCCCbaabCCCCbaaaakzsTTss",
    ".zssZ.bbbaaabCCbaaaabbbaaabazSssss.",
    "..zzz.QqQQQqqqqqQQqqqqqqQQQq..zzz..",
    "......QqQRRQQQQQQQQqQRRRRRQq.......",
    "......QqQRRRRQqqqqqqQRRRRRQq.......",
    ".......RqQRRRQqqqRqqQRRRRRQQ.......",
    ".......RqqQQQqqq..RqQRRRRQq........",
    "........Rqqqqqqq..RqQQQQQqq........",
    "........Rqqqqqqq..Rqqqqqqqq........",
    "........ooqqqooq..Rqqqqqqqq........",
    ".......ROPPOOOqQ..RqqoOOOOo........",
    "........QPPOOOq...RqoOOPPPOo.......",
    ".........qqqqq.....QOOOPPPPo.......",
    "....................QOOOOOOQ.......",
    ".....................qqqqqq........",
]
VUE_DOS = [
    "............ihhhhhhHHH............",
    "..........hhHiiiiiiiiiHhH.........",
    ".........hHHiiiHiiiHHiHHHH........",
    "........HHiiiiHiiiiiHHHHHHi.......",
    ".......HHiiiHHHiiiHiiiHiiHh.......",
    "......iHiiiiiHHHiiHiiiiiiiHi......",
    "......HHiIIiiHHHHiiiiiiiIiHh......",
    "......HHiIIIiiiHHHiiiiiIiiHh......",
    "......HHiiImiiiiHiiiiiimiiHh......",
    "......HHiiimiiiiiiiiiimiiiih......",
    "......HHiiiIiiIiiiIImiIiiiih......",
    "......HhHiiiiiiiiiIiIiiiiiHh......",
    "......hhHiiiiiiiiiiiiiiiiihh......",
    ".....zSHHHiiiiiiiiiiiiiiiHHmsz....",
    ".....zLZHHiiiiiiiiiiiiiiHHHTSz....",
    "....zzTZhhHiiiiiiiiiiiiHHHHTSz....",
    ".....zTZHHHHHiiiiiiHiiHHHHHSSz....",
    ".....zsZHHHHHHHHiiHHiHHHHHZss.....",
    "......zHZHHHHHHHHHHHHHHHHZzZz.....",
    ".......HsHHHHHHHHHHHHHHHHzzz......",
    ".......HSzHHHHHHHHHHHHHHzszz......",
    ".......zzszZhHhhhHHHhhHzszz.......",
    "........HZzsZZzzzzzzzizzzH........",
    ".........hhHznTKKKKKLSZhhh........",
    "......CCbaabhhhhhhhhhhhaahDD......",
    ".....ibbbbabbCCCCCCCCCaabbbbD.....",
    "....bbCCCCbbbbbbbbbbbbbbCCCCCb....",
    "...aCCCCCCCCbbbaabbbbbCCCCCCCCa...",
    "...aCCCCCCCCCCCCCCCCCCCCCCCCCCa...",
    "..aCCCCCCCCCCCCCCCCCCCCCCCCCCCCaD.",
    "..bCCCbbCCCCCCCCCCCCCCCCCCbbCCCbD.",
    "..bCCCbaCCCCCCCCCCCCCCCCCCbaCCCbD.",
    "bbCCCCaabCCCCCCCCCCCCCCCCbaabCCbaa",
    "aCCbbbaabCCCCCCCCCCCCCCCCbaaabbbba",
    "aCCCbaaabCCCCCCCCCCCCCCCCbbaaaCCCa",
    "abbCCbabCCCCCCCCCCCCCCCCCCbaabCCba",
    "kZkkaaaCCCCCCCCCCCCCCCCCCCCaaaakZk",
    "ZSszZbaCCCCCCCCCCCCCCCCCCCCaaZzzSZ",
    "ZTTTsCabCCCCCCCCCCCCCCCCCCbaazTTLz",
    "ZTLTsCabCCCCCCCCCCCCCCCCCCbaazTLLz",
    "ZTLTskabCCCCCCCCCCCCCCCCCCbakzSTLz",
    "ZTSszZaabbCCCCCCCCCCCCCCCbaaZzsTTz",
    "ZTsZZsbabbCCCCCCCCCCCCCCCbaaszZsTz",
    "zSSzzsbaabbbCCCCCCCCCCbbbaaazssSSz",
    ".sSsszCbbaaabbbbbbbbbbaaabbaZsszz.",
    "..ZZZ.ZbbbbaaaaaaaaaaabbbbbaSZZZ..",
    "......RqqqqqqqqqqqqQQQQQQqqq......",
    "......RqqqqqqqqqqqqqqQQRRQqQ......",
    ".......RqqqqqqqqqqqQQRRRRQq.......",
    "........qqqqqqqq.RqqQQQRQQq.......",
    ".......Qqqqqqqqq..qQQQQQQqq.......",
    ".......qqqqqqqqq..qqqqqqQqq.......",
    ".......qqqqqqqqq..qqQQqqqq........",
    ".......oOooooqqq..qOPPPoqq........",
    "........OOOOOOQ...qOOOOOOo........",
    ".........qqqqq....qooooOOOq.......",
    "..................qoooooOOo.......",
    "..................QqoooooOQ.......",
    "...................Rqqqqqq........",
]
VUE_PROFIL_PAS_A = [
    ".........HHHhhhhhhh..........",
    "......hhHiiiIIiiiiIhhhi......",
    ".....hHiiiiiiiImIiIIiIIH.....",
    "....hHHHiiiiiiIImIiIIIIIh....",
    "...hHHHHiiiiiiHiiiHiiiiIh....",
    "...hiiHiiiiiiiHhhhhHiiHHh....",
    "..HHHiiiiiiiiiHzSTTzHHHH.....",
    "..HiHiIiiIIiiZSTTLLLLTSH.....",
    "..HiiimIImImImTLLLLLLLTz.....",
    "..HiiImmnmnnnnTLLLLLLLLLZ....",
    "..iIImmmnnnnnnmTLLLLLLLLZ....",
    "..iIIImmInnnnnnLLTZHHZTTZ....",
    "..iiIImHHimnnnLLLzHiiHZSH....",
    "..HiIIHsSSImnSLLLSsihHSzm....",
    "..HHiIhSTSSmmSLLLTSKIZLz.....",
    "..hHHHhSSzTImSLLLLKKIzLSs....",
    "..iHHHhSSsTImSLLLLLKSsLLSz...",
    "...hHHhHSTTsSTLLLLLTTLLLLZ...",
    "...HHHHHHTTTTLLLLLLLTSSSss...",
    "....hHHHhsssSTLLLLLLzZiiH....",
    "....HHHHzszzSTLLLLTZHiiiH....",
    ".....iHsssszsSTLLLzHISSsH....",
    "......HzsSSZzsSTTSinnIImH....",
    ".....bbhisSszzSTTsIKKIImH....",
    ".....abbhhhsSZZzzimKKnKKi....",
    ".....aabCCbhhhZZiHmnKKK......",
    "...iabbbaCCCChhhhhiiIm.......",
    "...DabCCCabCCCahHzhhhH.......",
    "...DabCCCCabbCCCaZzkk........",
    "..ZbbCCCCCCaaaCaabZZk........",
    "..DabCCCCCCCbabaaaCZka.......",
    "..DaabCCCCCabbaaCCaaba.......",
    "..DaabCCCCCabCCCCCCbCa.......",
    "..CaabCCCCCabCCCCCCCbb.......",
    "..CaabbaaaaabCCCCCCCbCbD.....",
    "..CaaaabCCCCabCCCCCCCCbb.....",
    "..CaaabCCCCCabCCCCCCbbbb.....",
    "..CaabCCbbbbbbCCCCCCbbba.....",
    "..CaabbCZSTTZbCCCCCCbbba.....",
    "..DaaabZsTLLskCCCCCCbbba.....",
    "..DbbaCsTLLLLZkbCCCCbbba.....",
    "..DabbbZSLLLLSzZbCCCbbba.....",
    "..DabbbkzLLLLLLSCCCCbaab.....",
    "....aaabkSLLLLSzCbbbaaD......",
    "....aaaakzTLLLTzbabaaaZ......",
    "....abbaaksTLLLsbaaaabD......",
    "....abbbbkZsSSsZCCaabbD......",
    "....qqqQQQQQQRQQQqqqqqqq.....",
    "...qqqQQRRRRRRqqqqqqqqqq.....",
    "..RqqQRRRRRRRQqqqqqqqqqq.....",
    ".RqQQRRRRRRRQ..Qqqqqqqqqqqqq.",
    "RqqqQRRRRQQQR...RqqqqqqqqQRRR",
    "qqqqQRRRQqQ......qqqqqqqqQRRQ",
    "qooqqRRQqR.......RqqqqqOOOOOQ",
    "qqooqqqqR.........qqqqOooooq.",
    ".qoOOOOOQR.........qqOOoqqR..",
    "..qOOPPPPO.........Rqoqq.....",
    "..RqOPPPPo..........QRQR.....",
    "...QqoooqR...................",
]
VUE_PROFIL_PAS = [
    ".........hhhHHHHHHH...........",
    "......hhhiiiiIiiiiIIhhh.......",
    ".....hHHiiiiiiiIIiIIIimi......",
    "....HHHHiiiiiiiiIIIImIIIi.....",
    "...iiiHHHiiiiiHHiiiiIiIIH.....",
    "...HHiiiiiiiiiHhhhhhiHHHh.....",
    "..HHHiiiiiiiiiHHzSSzHHhh......",
    "..hHiiiIiImIiHmSTLLLTTTH......",
    "..hHiiImimIIIISTLLLLLLLzn.....",
    "..hiimmmmmmnnmnTLLLLLLLTZ.....",
    "..hIIImImmnnnnnTLLLLLLLLz.....",
    "..hIIIImmmnnnnnTLLzHZzsLz.....",
    "..hiIIIIiiImnmLLLszzHHHsZ.....",
    "..hHiIiismiInmLLLTszHhzsz.....",
    "..hHHiiZSSTmmmLLLLSKnhnSm.....",
    "..hHHHHZTzSmIsLLLLLKniTTs.....",
    "...hHHHZLzSssSLLLLLKnsTLTnm...",
    "...hHHHHzSTSsLLLLLLLLLLLLSz...",
    "...ihHHhHTLSSLLLLLLLTSSTSzm...",
    "....hHHHhiszSTLLLLLLsZHZZ.....",
    ".....hHHzzSzsSLLLLLsiHHHH.....",
    "......hZsSSzmSTLLLSiizzzH.....",
    "......hZsSSszmSLLTiInsssH.....",
    ".....CbhhsSSZImSSsinnIIni.....",
    ".....abCbhhHIiImmminKnnK......",
    ".....aaaCCChhhiiZiHnKKK.......",
    "....bbCbbbCCCbhhhhHiIm........",
    "....abCCCbaCCCbhHiHhhDD.......",
    "....abbCCCbabCCCbkssk.........",
    "...CbCCCCCCCaaCCaaZskD........",
    "...abCCCCCCCbbaaaaazbab.......",
    "...abbCCCCCbbbabCCCabba.......",
    "...aabCCCCCbbCCCCCCCbbb.......",
    "...aabCCCCCbbCCCCCCCbCb.......",
    "...aabCbaaaaabCCCCCCbCCD......",
    "...aaaabCCCCbbCCCCCCCbCa......",
    "...aaaabCCCCbbCCCCCCCbCa......",
    "...aaabCbbbbabCCCCCCCbCa......",
    "...aaabCZSTSZCCCCCCCCaCa......",
    "...abaakzTLTSkCCCCCCCbCa......",
    "...abbaZSLLLLzkCCCCCCbCa......",
    "...abbakzLLLLSzkCCCCCbCa......",
    "...abbbaZTLLLLLTCCCCbaba......",
    "....aaaakzTLLLLzDbCbbaa.......",
    "....aaaaaZSLLLLSDabbaaa.......",
    "....abbaabZTLLLSDaaaaCa.......",
    "....abbbbbkzSSSzCCabbba.......",
    "....qqqQQQQQQQQQQqqqqqqq......",
    "...QqQQQRRRRRRQqqqqqqqqq......",
    "..RqqQQQQRRRRQqqqqqqqqqq......",
    ".RqqQQQQQRRRQR..qqqqqqqqqqqqR.",
    "RqqqQRRRQQQqQ....qqqqqqqqQRRQR",
    "qqqqQRRRQqqQ.....qqqqqqqqQRRQQ",
    "qqoqqQRRqQR.......qqqqqOOOOOOR",
    "qqooqqqqq.........QqqoOOOOoqR.",
    ".qqooOOOORR........RqOOOqqQ...",
    "..qoOOPPPOQ.........qqqq......",
    "...qoOPPPOQ.........QQQQ......",
    "....qoqqqR....................",
]


# ======================= MARCHE =======================
LARGE_PROFIL = 30   # toutes les vues de profil ont 30 colonnes : même origine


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
    efface(g, 0, 47, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQRRRRRRQq"                   # ombrage par colonne, lumière à l'avant
    for y in range(47, 55):
        for i, c in enumerate(jambe):
            g[y][5 + i] = c
    for y, (x0, s) in zip(range(55, 59), ((5, "oOOOOOOOOPPPOo"), (5, "oOOOOOOOOOOPPOo"),
                                          (5, "oOOOOOOOOOOOOPOo"), (6, "ooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS_A, LARGE_PROFIL)
    haut_commun(g, grille(VUE_PROFIL_PAS, LARGE_PROFIL), 45)   # même buste (nez, contour) que les autres frames
    remplace(g, 0, 47, 12, len(g) - 1, {"Q": "R", "q": "Q", "o": "O", "O": "P"})
    remplace(g, 13, 47, LARGE_PROFIL - 1, len(g) - 1, {"R": "Q", "Q": "q", "O": "o", "P": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(29, 34), jambe_g=(6, 16), jambe_d=(17, 27),
              jambes=(50, 58), bras=(38, 46))
    cd = dict(bras_g=(0, 5), bras_d=(28, 33), jambe_g=(6, 16), jambe_d=(17, 27),
              jambes=(50, 58), bras=(38, 46))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cd), pas_face(d, "B", **cd)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # l'avant-bras pendant devant le ventre disparaît : chemise derrière
    for y in range(37, 47):
        for x in range(6, 18):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 8, 28)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 7, 28, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 30, 5, 46)
    for y in range(31, 45):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 28, 30, 33, 46)
    for y in range(31, 45):
        g[y][27] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 26, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 27, 20)
    for y, r in enumerate(VUE_DOS[:27]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue07", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

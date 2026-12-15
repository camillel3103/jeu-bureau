"""Collègue n°5 : Héléna (projeteur structure et suivi de chantier), version détaillée.

Cheveux châtain clair attachés en queue de cheval (élastique gris), boucles d'oreilles,
pull noir à manches longues, pantalon bleu nuit, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
grille ~4,97 px rééchantillonnée (BOX, période 4,52) pour une tête de ~26 px ; figure plus petite
que les collègues (~55 px), comme sur la référence. Cheveux et peau séparés par la teinte
((R-B)/R > 0,44 : cheveux), puis k-means par matière.
La référence n'a pas de profil à l'arrêt : les deux profils marchent (l'un est le miroir de l'autre).
Profil debout reconstruit (jambes droites) ; le 2e pas reprend le 1er en inversant l'ombrage
des jambes (jambe proche / jambe éloignée).
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (haut_commun, W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière). (*) = tons ajoutés pour les rôles communs des motifs partagés.
PAL = {
    # cheveux châtain clair
    "h": ((71, 49, 37), "hair"), "H": ((94, 65, 47), "hair"), "i": ((114, 77, 54), "hair"),
    "I": ((129, 91, 62), "hair"), "m": ((146, 107, 72), "hair"), "n": ((163, 125, 81), "hair"),
    "K": ((188, 144, 101), "hair"),
    # pull noir
    "a": ((30, 29, 30), "haut"), "b": ((42, 41, 42), "haut"), "B": ((47, 46, 47), "haut"),   # B (*)
    "c": ((50, 50, 51), "haut"), "C": ((54, 54, 55), "haut"), "D": ((76, 76, 78), "haut"),   # c, D (*)
    # peau
    "k": ((92, 66, 55), "skin"), "Z": ((129, 94, 81), "skin"), "z": ((165, 123, 106), "skin"),
    "s": ((196, 152, 123), "skin"), "S": ((220, 171, 148), "skin"), "T": ((247, 198, 168), "skin"),
    "L": ((247, 211, 187), "skin"),
    # yeux gris-bleu, élastique, boucles d'oreilles
    "e": ((81, 74, 76), "oeil"), "E": ((92, 112, 140), "oeil"), "w": ((148, 147, 149), "oeil"),
    "W": ((212, 210, 208), "oeil"),
    # pantalon bleu nuit
    "q": ((33, 33, 37), "pant"), "Q": ((46, 47, 56), "pant"), "R": ((67, 68, 82), "pant"),
    # chaussures marron
    "o": ((59, 47, 44), "shoe"), "O": ((74, 62, 58), "shoe"), "P": ((96, 83, 79), "shoe"),
}
CONTOUR = {"hair": (52, 34, 24), "haut": (12, 12, 14), "pant": (14, 14, 22), "skin": (92, 58, 46),
           "shoe": (30, 22, 20), "oeil": (60, 50, 50)}
SOMBRES = set("hHabBcCqQoOkZe")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    ".................z.............",
    "...........hHHiIIiiiz..........",
    "........ZHHiiInnnnnniHZ........",
    ".......ZimIiInnnnnnnnzmZ.......",
    "......ZInmIInnnnnnnnnnszZ......",
    ".....ZIzKnIInnnnnnnnnnKsmk.....",
    "....ZZnssnIimnnnsnnnssssnHZ....",
    "....HmsszIiiiZnnnsmsmnssniH....",
    "....HmKKIiSTIimnKsKssIInmIH....",
    "...kznnmiSTLTIimnKssssmimmHH...",
    "...HmmminTLLLTzIImnnnKnIiIIh...",
    "...hImiisTLLLLLSzmiImnnniIIh...",
    "...hImimSTLLLLLLTSnIHiiIIiIh...",
    "...hIiHmTLLLLLLLLTSSmHHiIIih...",
    "...hHHisTLLLLLLLLLLTSszHHiHh...",
    "..ZzZhnSLTSSTLLLLLTSssSSHHizZ..",
    "..ZszksTSikkILLLLLikkisTnHISZ..",
    "..IszksTiswEzLLLLLZewSITSHISI..",
    "..ZSsZSTSLwEsLLLLLsEwLLTSkzSI..",
    "..ZS.ZTLLLwEsLLLLLSEwLLLSIzSZ..",
    ".....zSLLLTSTLLLLLTSTLLLSZTz...",
    ".....ZSLLLLLLLsTTLLLLLLLSZ.....",
    ".....ZzTLLLLLLSSTLLLLLLTsiZ....",
    "......ITLLLLLLLLLTLLLLTSmkZH...",
    "......szTLLLLTTTTTTLLTSsHIzzk..",
    ".......zzSLLLTSSSTLLTsZkHInzk..",
    "........kisTLLLLLLLSskkkhHIzk..",
    "......aabbkZzzzzzzzZkaaaabCCk..",
    "....CabbbbbkZZZZZZZkbCCCbabC...",
    "....bbCCCCbaZssssskbbCCCCbbb...",
    "...bCCCCCCbbaCCCCCbbCCCCCCCaC..",
    "..bbCCCbCCCbbbbbbbbCCCCCCCCbb..",
    "..bCCCCbCCCCCbbbbbCCCCCbbCCCb..",
    ".abCCCabCCCCCCCCCCCCCCCbaCCCCb.",
    ".abCCCabCCCCCCCCCCCCCCCbaCCCCb.",
    ".aCCbbabCCCCCCCCCCCCCCCbabCCCb.",
    "abCCbaaabbCCbbbbbbbCCCbaaabCCba",
    "abCbaaaabbbbbbbbbbbbbbbaaaabCba",
    "abbaaaaabbbbCCCCCCCbbbbaaaabbba",
    "abaaaaaabCCCCCCCCCCCCbbbaaaaabb",
    "ZSszzaabCCCCCCCCCCCCCCCbaazzSTZ",
    "ZLTzSbabCCCCCCCCCCCCCCCbaasZSLZ",
    "ZTTskaaaabCCCCCCCCCCCbbaaakzSTZ",
    "SzszZ.aabbbbbbbbbbbbbbbaa.ZzzzS",
    "..ss..qQQQqqqqqqqqqqqQQQQ..zz..",
    "......qQRRRQQQQQQQQQRRRQQ......",
    "......qQRRRQQQQQQQQQRRRQQ......",
    ".......RQRRRQQqqqqQRRRRQ.......",
    ".......RQRRRRqQ.qqQRRRQQ.......",
    ".......RqQRRQqR.QqQRRQqQ.......",
    ".......OqqqqqqR.QqqqqqqQ.......",
    ".......qOOoooqR.RqoqoOOoP......",
    "......qPZZOooqP.RqooPPZPo......",
    "......qPPZPOoO...OoOPPPPo......",
    "......PooooqP.....PqooqqP......",
    ".......PPPRR.......RPP.........",
]
VUE_DOS = [
    "...........ZiiiiiiiHs...........",
    ".........HHInnnnnnnmiiz.........",
    ".......ZimnnnnnnnnnnnnIZ........",
    "......ZInnnnnnnnnnnnnnnIZ.......",
    ".....zinKnnnnnnnnnnnnnnnIH......",
    ".....inSSsnnnnnnnnnnnnssnH......",
    "....kIzTssnnnnnnnnnmKssssIk.....",
    "....HInsSKKKnnnnnnnmKsssKIH.....",
    "...HHInKKnSsKnnsnmnsKsSSKnik....",
    "...hInnnnnsKKnnsnnnKnnKKKnIH....",
    "...HInnnnnnnnnnnnnnnnnnnKnih....",
    "...HInnnnnnnnnnnnnnnnnnnnnih....",
    "...HInnnnnnnnnnnnnnnnnnnnnih....",
    "...HimnnImnnnnnnnnnnnmmnnmih....",
    "..ZzHInnImnmmnnnnnnnnmmnnIHZZ...",
    "..ZTHimnmmmnmmnnnnIInmmnmiiTZ...",
    "..ISHiImnmImmInnmIImIInnIiiTZ...",
    "..ISkiiImmmImHhhhHImImmIIiiTZ...",
    "..ZsZHiiimmiHHZEekHiImIiiisTZ...",
    ".....kiiiiiihkekkHhiiiiiikS.....",
    ".....ZHHHiiHhhiZZhhHiiiHHz......",
    ".....ZiHHiihhimmmIhhiiiHIz......",
    ".....zZIHHHhiInnmmihiHHzzZ......",
    "......szzihHmmssmmmHhizzs.......",
    ".......zzsiHmmznmmmHizzz........",
    ".......ZkZiHmnnnmmmHHZkk........",
    "......abbabHIImnmImhbbbbbC......",
    "....CbCCCCbhHiImnIIhbbCCCbC.....",
    "...CbCCCCCCbhHinIIHbbCCCCCbC....",
    "...bCCCCCCCCbhHmiHbbCCCCCCCb....",
    "..CbCCCCCCCCCbhIhCbCCCCCCCCbb...",
    "..abCCbbCCCCCbCCbbCCCCCbbCCba...",
    ".bbbCCaabCCCCCbbbCCCCCCaaCCCba..",
    ".bbCCCaabCCCCCCCCCCCCCCaaCCCCa..",
    ".bCCCbaabCCCCCCCCCCCCCbaabCCCa..",
    "bbCCbaaabCCCCCCCCCCCCCbaaaCCCCa.",
    "bCCCbaabbCCCCCCCCCCCCCbbaabCCCa.",
    "bbCbbaabCCCCCCCCCCCCCCCbaaaCCCa.",
    "bCaaaaabCCCCCCCCCCCCCCCbbaaaaba.",
    "ZTzzzbabCCCCCCCCCCCCCCCbbbzzsTz.",
    "ZLSzzbabCCCCCCCCCCCCCCCbbbzzTLzS",
    "ZTTzZaaaabCCCCCCCCCCCbaaaaZsTLz.",
    ".zzZz.aaaabbbbbbbbbbbaaaaCZzzz..",
    "......QqQQqqqqqqqqqqqqQQq...zs..",
    "......QQQQQQQQQQQQQQQQQQq.......",
    "......QQQQQQQqqqqqqQQQQQR.......",
    ".......QQRRQqqqqqqqQQQQQ........",
    ".......RQRRRQqq.RqqQQQqq........",
    ".......RQRRRRqq.RqQQQQqqq.......",
    "......PoqQRRRQq.Rqqqqqqoq.......",
    "......qqqqQQQqQ.Rqoqqqooq.......",
    "......oqoqoooqQ.Rqoooooo........",
    ".......ooOOOOoq...ooooP.........",
    "........OqqqqO..................",
]
VUE_PROFIL_PAS_A = [
    "...........ziiiiiiiiz.........",
    ".........ZiImnnnnnnnIiHZ......",
    "........imnKKnnnnnnnnnmIH.....",
    ".......ZKKssKnnnnnnnnnnnIH....",
    "......knsssnnnnnnnnnnnKnnmi...",
    ".....kInssnnKsnnnnnnnnssnnIk..",
    ".....kInKnnsssnKKKnnmsSKniIH..",
    ".....HmmmnnnnnnKKnnIKsKnmHHh..",
    "....hImmmnnnnnnnnmImsKnIizHh..",
    "....hmIInnmmnnnnmimKKnnIzSZk..",
    "....hmimmmImnnmIImKnnmImSLsZ..",
    "....hiInImmnmIIImnmIIIKSLLsZ..",
    "....hiIIImnmIiiIIIIIIsssSLsZ..",
    "....hiiimnIiHHHHHiIzSzkkZLsZ..",
    "....hiiInmHiSSZhhIzTszwzsLsZ..",
    "....hiimmIHZTTsiisTLzTWkzLsZ..",
    "...hHhiiiiHISKKizSLLLLWZzLLz..",
    ".ZiHEhkiiiiITssKSLLLLLLzSLLTs.",
    "sHmkhEhHiiiZzTTsLLLLLLLLLLLTZ.",
    "ZnnihkhhiiiHkSTSLLLLLLLLLLSzT.",
    "inmiihhhHiiHinsTLLLLLLLLLLZS..",
    "iKIIiHhZhHiHIsKSLLLLLLLSTSZ...",
    "inImiHh..ZhHnKKsSLLLLLLTTmZ...",
    "ZImmiHh....HZKssKSTLLLLLSz....",
    ".hmmiHH....hhZzzsssSSSSSz.....",
    ".imIiH....aaakkksssIikHZ......",
    "ZzZih.....aabCCCCkzSsZZ.......",
    ".kHH.....babCCCCCbkzszC.......",
    ".........abCCCCCCCbbCCaC......",
    "........bbCCCCCCCCCCCCCC......",
    "........bCCCCCCbbCCCCCCCC.....",
    ".......CbCCCCCbabCCCCCCCbC....",
    "......CbCCCCCbaabCCCCCCCCb....",
    "......CbCCCCCaabCCCCCCCCCb....",
    ".....CaCCCCCbabbCCbbCCCbbC....",
    ".....CaCCCCbabbbCCCbbbaaC.....",
    ".....CabCCCaabbbCCCCbbbaC.....",
    ".....CbbbaaaabbbCCCCCCCbC.....",
    ".....CCCCCaaabbbbCCCCCCCC.....",
    ".....ZTLLSZCabbbbCCCCCCbC.....",
    ".....ZTLLTsoqqqqqqQQQqqQ......",
    ".....ZSLLSZoqqqqqqqqqqqR......",
    "......ZsSZooQQQqqqqQQQQR......",
    ".......ZOooqQQQQQRRRRRQR......",
    "........qQQqqQQQQRRRRRRQq.....",
    ".......RQQQQQqQQQQRRRRRRq.....",
    "......QQQQQQQQqQqqQRRRRRQQ....",
    ".....QqQQQQQQQ...QQQRRRRRqoOO.",
    "....oqoqQQQQq.....QQQRRRQqOPPO",
    "....oooqqqqq.......QQRRQooOPPo",
    ".....oooqqqq.......qqQQoooOOoq",
    "......oooooqo.......qqoooooqq.",
    ".......qooooqR......ooooqqo...",
    "........qqqqo........qqqO.....",
]
VUE_PROFIL_PAS = [
    "...........ziiiiiiiiZ.........",
    "........siHinnnnnnnnIHH.......",
    "........HnnnnnnnnnnmmmIiZ.....",
    ".......isSsnnnnnnnnnmmnnIZ....",
    "......hnSsKnnnnnnnnnmiInnzk...",
    ".....HIsKKsnKKnnnnnnmiiInnzk..",
    ".....HnnnnnsKKnKKKnmizsmiIzk..",
    "....SHnmmmnnnnnKKKnIITLTmiZk..",
    "....HmnImnnnnnnnnnIisLLLSiHh..",
    "....hmIInnnInnnnnmHmTLLLLSih..",
    "....hIImmmInnnnnmIHsLLLLLTZh..",
    "....hHmmIImnnnnmIiiSLLLLLTmZ..",
    "....hHIiimnmImIiiHsLLLszSLzS..",
    "....hiIimmmiHHiiimSLLzZZzLzS..",
    "....hiiinIimSSIhHsLLZZwwsLzS..",
    "....hiimmIHzTSzkzTLLZWWZsLzs..",
    "...eehiiiiHzSKsksTLLTLTZsLTZ..",
    ".ZkkehiiiiHzTSsnTLLLLLLzSLLSz.",
    "sIZkeeHiiiHZSLTSLLLLLLLLLLLTZ.",
    "ZnmihehHiiiiZLTTLLLLLLLLLLSZ..",
    "inniHhhhHiiiHzsTLLLLLLLLLTIS..",
    "inmmiHhzhHiHissSLLLLLLLSTSZ...",
    "inImmHh..HhisKKsSLLLLLLSSnz...",
    "ZImmmih....HzssKsSTLLLLLSZ....",
    ".HnmIiH....hkZzssKsSSSSSZ.....",
    ".imiHk....aaaaakzssmkkHZS.....",
    "ZzZHh....CaabbCbbksszk........",
    ".kkH.....bbCCCCCCbkzskC.......",
    "........CbCCCCCCCbbbCbb.......",
    ".......CabCCCCCCCCCCCCbC......",
    ".......CbCCCCCCbCCCCCCCCC.....",
    ".......CCCCCCCbaCCCCCCCCCC....",
    "......bbCCCCCbabCCCCCCCCbC....",
    "......abCCCCbabbCCCCCCCCbC....",
    ".....bbbCCCCaabbCCbCCCbaaC....",
    ".....bCCCCCbabbbCCCbbbbaC.....",
    ".....bbCCCCabbbbCCCCCCbbC.....",
    ".....babbbaabbbbCCCCCCCbC.....",
    ".....kZZZkaabbbbCCCCCCCb......",
    ".....kLLLSzCabbbbbCCCCbb......",
    ".....ZTLLSsqqqqqqqqqqqqR......",
    ".....ZTLLsZqqqqqqqqqqqqR......",
    "......zssZqqQQQQqqQQQQqR......",
    "........ZqqqQQQQQRRRRRQR......",
    ".......qqQQqqQQQQRRRRRRQR.....",
    ".......QQQQQqqQQQQRRRRRRR.....",
    "......qQQQQQQQqQqQRRRRRRQR....",
    ".....qqqQQQQQQ...QQQRRRRRqOOO.",
    "....qqqqQQQQq.....qqQRRRQqOPOO",
    "....qqoqqqqQ.......qQQQQoOOPOo",
    ".....qooqqqO.......qQQqqOOOooq",
    ".....RqoooooO.......qqoooooqO.",
    "......oqooooq.......Oooooqo...",
    ".......OqqqqQ........qqqO.....",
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
    """Haut de la vue en marche, jambes droites redessinées sous les hanches (x 11..22)."""
    g = grille(VUE_PROFIL_PAS)
    efface(g, 9, 43, LARGE_PROFIL - 1, len(g) - 1)
    efface(g, 0, 44, 8, len(g) - 1)
    jambe = "qQQQRRRRRRQq"                    # ombrage par colonne, lumière à l'avant
    for y in range(43, 50):
        for i, c in enumerate(jambe):
            g[y][11 + i] = c
    for i, c in enumerate(jambe[1:-1]):
        g[50][12 + i] = c
    for y, (x0, s) in zip((51, 52, 53), ((11, "oOOOOOOOOOPPOo"), (11, "oOOOOOOOOOOOPOo"),
                                         (12, "ooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS_A)
    haut_commun(g, grille(VUE_PROFIL_PAS), 24)   # même tête (mèche du front) que les autres frames
    remplace(g, 0, 14, 9, 21, {"E": "e"})       # élastique gris (classé en « iris » à l'extraction)
    remplace(g, 0, 43, 14, len(g) - 1, {"Q": "R", "q": "Q", "o": "O", "O": "P"})
    remplace(g, 15, 43, LARGE_PROFIL - 1, len(g) - 1, {"R": "Q", "Q": "q", "O": "o", "P": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(25, 30), jambe_g=(6, 15), jambe_d=(16, 24),
              jambes=(47, 55), bras=(38, 44))
    cd = dict(bras_g=(0, 5), bras_d=(26, 31), jambe_g=(6, 15), jambe_d=(16, 25),
              jambes=(45, 53), bras=(38, 43))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cd), pas_face(d, "B", **cd)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : pull puis pantalon derrière
    for y in range(37, 45):
        for x in range(4, 12):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C" if y < 40 else ("q" if x >= 9 else ".")
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 9, 29)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 8, 29, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 30, 5, 44)
    for y in range(31, 42):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 26, 30, 31, 44)
    for y in range(31, 42):
        g[y][25] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 23, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 24, 20)
    for y, r in enumerate(VUE_DOS[:31]):
        for x, c in enumerate(r):
            if c in "hHiImnKe":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue05", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

"""Collègue n°6 : Marc (suivi de chantier), version détaillée.

Cheveux gris ras, barbe grise courte, lunettes rondes écaille, veste zippée rouge sur tee-shirt
bleu nuit, pantalon bleu nuit, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 5,5) pour une tête de ~26 px. Matières séparées par
couleur (veste : G < R/2 ; gris : (R-B)/R < 0,25 ; lunettes dans une boîte autour des yeux), puis
k-means par matière.
Comme pour Héléna, la référence n'a pas de profil à l'arrêt (les deux profils marchent, en miroir) :
profil debout reconstruit, 2e pas = 1er pas avec ombrage des jambes inversé.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière). (*) = tons ajoutés pour les rôles communs des motifs partagés.
PAL = {
    # cheveux et barbe gris
    "h": ((83, 75, 73), "hair"), "H": ((107, 95, 92), "hair"), "i": ((144, 124, 118), "hair"),
    "I": ((166, 145, 136), "hair"), "m": ((187, 165, 154), "hair"), "n": ((204, 179, 167), "hair"),
    # veste rouge
    "a": ((100, 27, 31), "haut"), "b": ((146, 34, 38), "haut"), "B": ((183, 45, 47), "haut"),
    "c": ((200, 50, 50), "haut"), "C": ((220, 55, 52), "haut"), "D": ((240, 96, 84), "haut"),   # D (*)
    # tee-shirt bleu nuit (col)
    "x": ((49, 40, 48), "haut"), "X": ((64, 62, 69), "haut"),
    # peau
    "k": ((108, 68, 58), "skin"), "Z": ((136, 91, 78), "skin"), "z": ((158, 111, 97), "skin"),
    "s": ((182, 129, 111), "skin"), "S": ((199, 149, 128), "skin"), "T": ((224, 171, 146), "skin"),
    "L": ((245, 191, 161), "skin"),
    # lunettes écaille, yeux
    "g": ((79, 44, 31), "verre"), "G": ((105, 62, 42), "verre"), "j": ((123, 78, 58), "verre"),
    "e": ((62, 53, 57), "oeil"), "E": ((196, 168, 158), "oeil"), "w": ((226, 196, 178), "oeil"),
    # pantalon bleu nuit
    "q": ((37, 31, 39), "pant"), "Q": ((43, 45, 56), "pant"), "R": ((62, 66, 79), "pant"),
    # chaussures marron
    "o": ((47, 39, 37), "shoe"), "O": ((64, 54, 49), "shoe"), "P": ((92, 81, 72), "shoe"),
}
CONTOUR = {"hair": (60, 52, 50), "haut": (60, 14, 18), "pant": (16, 14, 22), "skin": (92, 56, 46),
           "shoe": (26, 20, 18), "verre": (50, 28, 20), "oeil": (60, 50, 50)}
SOMBRES = set("hHabxXqQoOkZge")
ISOLES = set("hHiImn")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "...........hhhhhhhh...........",
    "..........Hiiiiiiii.H.........",
    "........H.IiiIIIIIIIi.h.......",
    ".......HiSTSmIIIISSSSsiH......",
    "......HiSLLLTSSSSSTLLLS.......",
    "......HsLLLLLLLLLLLLLLLsH.....",
    "......ITLLLLLLLLLLLLLLLTi.....",
    "......ILLLLLLLLLLLLLLLLTIH....",
    "......SLLLLLLLLLLLLLLLLTsH....",
    ".....zSLLLLLTTTTTTTLLLLTSH....",
    ".....zSLLLLLLLLLLLLLLLLTSZ....",
    ".....zTSzZZZTTTLTLSZZZsTSZ....",
    "....kzTzjGGGZSTLTSjGGGZsSZH...",
    "..IsjjzGszzzGjsSsjZszszjZGjS..",
    "..ZTZGjzSZkzSGGjGGTZgISzgGssi.",
    "..ZTSzgzwieiwGsTZGwHhITjgjssi.",
    "..ZTSjzZwihiSjTLsGwZkETjzjssi.",
    "..kSSkSzsTTSksLLTZkSSSzssZss..",
    "...ZskSTzkkkzSLLTszkkksTskZi..",
    "....kksTTSszzZTTSZsssSLTzki...",
    "......iSLTszzkkZZZZzSTLTZ.....",
    ".......STTZZzZZZZZzZzTSsH.....",
    ".......iSsSsZsssssZSzSSi......",
    ".......HsSLLSsssssSLSI........",
    ".......HZsTLLSssSTLLnih.......",
    "......ZkaZSLLLTSTLLTsaakZ.....",
    "....zabbbbbsLLTLTLTsabaaba....",
    "....bBCbbCBaZzzsssZbBCbbBBb...",
    "...bBCCBbBCBaaXXaaaBBBbBCCBb..",
    "..sbCCCBbabbbaXXXabbbbbBCCCb..",
    "..bCCCCCBBBbbaaxaabbBBBBCCCBa.",
    "..bCCCBBCCCBBbaaabBCCCCBBCCCa.",
    ".sbCCCbBCCCCCCBabBCCCCCbBCCCbc",
    "zbCCCBbbCCCCCCCsBCCCCCCbbBCCCb",
    "ZBCCCBabCCCCCCCsCCCCCCCbbBCCCb",
    "ZBCCCbabCCCCCCCBCCCCCCCbabBCCb",
    "ZBCCBaabCCCCCCCbCCCCCCCbabBCCb",
    "ZbBBbaabBCCCCCCBCCCCCCCbabbBBb",
    "ZbBBbaabBCCCCCCBCCCCCCBbaabBBa",
    "ZbBbbaabBCCCCCCBCCCCCCBbaabbba",
    "ZSLTSZabbBCCCCCbCCCCCBbbaZSTLs",
    "ZSLssZaabbBBBBBbBBBBBbaaassTLs",
    "zsTTzZkaaaaaaaaaaaaaaaaacZzTTZ",
    "..Zzk..QQqqqqqqqqqqqQQQq..Zzz.",
    ".......QRRRRQQQQQQRRRRRQ......",
    ".......QRRRRRQQQQQRRRRRQ......",
    ".......QQRRRRQQRQQRRRRRQ......",
    ".......RQRRRQQQ.QQRRRRRQ......",
    "........QQQQQQQ.QQQRRRQ.......",
    "........QQQQQQQ.QQQQQQQ.......",
    ".......POOooooQ.QQQoOOOP......",
    ".......OPPPOOOO.QooOPPPPO.....",
    ".......OPPPPOO..QoOOOOOOo.....",
    "........ooooo...QooOOOOoo.....",
    ".................Qoooooo......",
    "..................OOOOO.......",
]
VUE_DOS = [
    "...........hhhhhhhh...........",
    "........HH.iiIiiiiiHH.........",
    ".......HiiIImImIIIIIHH........",
    "......HHIIImmmnmmmmmIiH.......",
    ".......ImmmnnmnmnnnnmIih......",
    ".....hImnnmnmmmnmmnmmmIH......",
    "....HiInnnnmnmmmmnmmmmmiH.....",
    "....hImnmnmnmmmmmmmmmnmIH.....",
    "....himnnnnmmmmmnmnmmmnIH.....",
    "....hImnmmnmmmnnmmmmmnmIH.....",
    "....hIImmmmmmmmmnmmmmmmiH.....",
    "....hiImmmmmmmmmmmmmmmIiH.....",
    "...HhIIImmmmmmmmmmmmmmIiHk....",
    ".nsZkiIImmmmmmmmmmmmmIIikZSi..",
    ".zSskzIIIImmmmmmmmmmIIIiZzTk..",
    ".zsSzzzIIIIImmIImIIIIiizzSTZ..",
    ".iSSzzziIiIIIIIIIIIIIizzzSTZ..",
    "..zsZzziiIiIIIIIIIIiiizszSsz..",
    "..IkkzszziiiIiIiiiiiizzsZzz...",
    "...iazSsziiiiiiiiiiizzSsaZ....",
    "....mZSSsziiiiiiiiizzSTzz.....",
    ".....kzSSszzzzzzzzzzSSsk......",
    ".....IkzsssSSSSSSSSsssZZ......",
    "......IZabBLLLTTTTSbabZ.......",
    ".......abBbbaaaaaaabBas.......",
    ".....zZaBBBBBBBBBBBBBbaz......",
    "....ZbbbbBCCCCCCCCCBbbBba.....",
    "...zBCCCBBBBCCCCCBBBBCCCBb....",
    "..ZbCCCCCCCBBBBBBBCCCCCCCba...",
    "..bBCCCCCCCCCCCCCCCCCCCCCBb...",
    ".kBCCCBCCCCCCCCCCCCCCCBBCCBa..",
    ".bBCCBbCCCCCCCCCCCCCCCBBCCCb..",
    ".bBCCbaBCCCCCCCCCCCCCCbbCCCbc.",
    "aBCCCbaBCCCCCCCCCCCCCCbbBCCBb.",
    "aCCCBbaBCCCCCCCCCCCCCCbabBCCb.",
    "aBCCbabBCCCCCCCCCCCCCCBaaBCCb.",
    "aBBBbabBCCCCCCCCCCCCCCBaabBBb.",
    "abbbbabBCCCCCCCCCCCCCCBaabbbb.",
    "abbbbabBCCCCCCCCCCCCCBbaabbba.",
    "aaaaaabBBCCCCCCCCCCCBBBaaaaaa.",
    "ZTszBaabBBCCCCCCCCCBBBbaZzzSz.",
    "ZTszTaaabbBBBBBBBBBBbaaazzZTz.",
    "ksSsZaaaaaaaaaaaaaaaaaaaazSTZ.",
    ".zZZS.QQqqqqqqqqqqqqqQQ..kZk..",
    "......QQQQQQQQQQQQQQRRQ.......",
    "......QQQQQQQQQQQQQRRRQ.......",
    "......QQQRRQQQ.QQQRRRRQ.......",
    "......QQRRRQQQ.RQRRRRRQ.......",
    ".......QRRRRQQ.RQRRRRQQ.......",
    ".......QRRRRRQ.RQRRRRQ........",
    "......RQQQQQQQ.RQRRRRQ........",
    "......QQQooooQ.RQQQQQQ........",
    "......QoOOOOOQ.RoPPPPoO.......",
    ".......Oooooo..PoOOOOOo.......",
    "................Ooooooo.......",
    ".................POOOO........",
]
VUE_PROFIL_PAS_A = [
    "........hhhhhhhh..........",
    ".......Hiiiiiiii..........",
    "....Hh.iImIIIIIIi.HH......",
    "...HHiiImImImnmSSII.......",
    "...HiiIIImmnTLLLLLTSzI....",
    "..HiiImmnmnTLLLLLLLLLZ....",
    "..HiImmmnnmLLLLLLLLLLSz...",
    "..iInmmmmnmTLLLLLLTTTLz...",
    ".HimnmmnmmnnLLLLLLLLTTzn..",
    ".HImmnmmmnnnTLLLLLLTTTTz..",
    "..ImmnnmnnnmTLLLLLTTTLLz..",
    "..IImmEEEEEELLLLLTzjjsLZ..",
    ".HimmmEEEEESTLLLTzZGjZsj..",
    ".HiImmszzGgggGZzGgGgzsgg..",
    ".HiiizZSSsZzzssSZGEkZskk..",
    ".HiiiZzTZsSTTLTSzZnkZsZSS.",
    ".HiiiZzTsSTTLLLLTSSZzszTSS",
    "...iiZzTSSTTLLLLLLSzZsSTLs",
    "..hiizZsTSTmTLLLLLLTZsSTTz",
    "....izzZZZSmTLLLLLTzZZZZZz",
    "....ZsssssSInLLLLSZzsiZk..",
    ".....ZsSSSSnnmLLTzSzzsH...",
    ".....kZsSSsSnnnTSSnSzzZ...",
    ".....aabzsssSnmmTnnLSsi...",
    ".....aabbaZssSnnnnnnn.....",
    ".....abbBBBbbksIImnnn.....",
    ".....abbbBBCBBbkkhHHH.....",
    "....kabBBbbbBCCBaahH......",
    "....abBBCBBbbbBCbaa.......",
    "....abBCCCCBBbbBBba.......",
    "...abbBBCCCCBBBbbBa.......",
    "...abbaBCCCCbbCCCBbz......",
    "...abbaBCCCCbbCCCCsk......",
    "...abbabCCCCbbCCCCCb......",
    "...abbabBCCCbbCCCCCb......",
    "...abbabbCCCCbBCCCCb......",
    "...abbbabBCCCBbBCCCb......",
    "...abbbabBCCCCBbBCCb......",
    "...abBbbabBCCCCabBCb......",
    "...abBBbbbbBCCbBBbBb......",
    "...kabbBbbbbBbzTTzba......",
    "....aabbbbaabzTTTSac......",
    "....RqqqqqqqqzTTTzq.......",
    "....RQQQQQQQqqsssRqR......",
    "....RQQQQQQQQqqqqRRQ......",
    "....QQQQQQQQQQRRRRRR......",
    "...QQQQQQQQQQQQRRRRRR.....",
    "..QQQQQQQQQ..QQQRRRRRR....",
    ".OQQQQQQQQ....QQRRRRRQR...",
    ".oooQQQQQ.....RQQRRRRQOPP.",
    ".oOOoQQQ.......QQRRQoOPPPo",
    ".OoOOooo.......RQQQooPPPOP",
    "..OoOOOOo.......RQoOOOOOP.",
    "...POOOOo........oOOooO...",
    "....OOOoO........RQQQ.....",
]
VUE_PROFIL_PAS = [
    ".......hhhhhhhhh..........",
    ".....H.iiiiiiiIiHH........",
    "....hHiiIIIIImIIIiH.......",
    "...HHiiIIIIIISmSmIIH......",
    "..HiiIImmmmSTLLLLTTm......",
    ".HiiImnmmmmTLLLLLLLLnZ....",
    ".HiIInnnnnnLLLLLLLLLLsi...",
    "..imnnnnnnnLLLLLLLTTTTZ...",
    "hiImmnnnnnnTLLLLLLLTTTZ...",
    "hiImmnnnnnnnLLLLLLLTTLSz..",
    "hiImmnnnnnnnLLLLLLTTTLTZ..",
    "hIImmmEEEEETLLLLLsGkjSTj..",
    "hiImmmEEEEELLLLLSjGjzZsk..",
    "hiiImmszzgggGZZjgGGGEZgg..",
    "hiiiIZsLTsZzssssgZSgEZjG..",
    "hiiiikSszSsSTTTzkzTkmZszI.",
    ".HiiikTTZSSTLLLTTsSkmZSLz.",
    ".hiiikSTsTTTLLLLLLsZkzTLLZ",
    "..HiiZkSTTSSLLLLLLTszSTTTZ",
    "..HHizZkZsSSTLLLLTSszZZZZm",
    "...hHzsszsSmTLLLLszzzsZZ..",
    "....HZsssssmnTLLSSzzzzk...",
    ".....kzSsSsSnnTTSTSzzzk...",
    ".....aaBssssnnmnSnnLTs....",
    ".....abbbbBzzSmnmnnnn.....",
    ".....abBBBBbbZSsImnnmH....",
    "....IabbBBBBBBbaahhHH.....",
    "....abBBBbbBCCBbaaH.......",
    "....abBBBBbbbBBBbaa.......",
    "...cabBCCCCBBbbbbbk.......",
    "...abbbCCCCCBCBBBbk.......",
    "...abbbCCCCCbCCCCBb.......",
    "...abbbCCCCCbCCCCCSa......",
    "...abbaBCCCCbCCCCCsa......",
    "...abbaBCCCCbBCCCCCa......",
    "...abbabCCCCCbBCCCCa......",
    "...abbbbBCCCCBbCCCBa......",
    "...abbbabCCCCCbbCCBa......",
    "...abbbbbbCCCCBbBCBa......",
    "...abbbbabBBCBbbbbBa......",
    "...aabbbbaabbbSTSBaa......",
    "....aabbbaaabsTTTza.......",
    "....qqqqqqqqRsTTskq.......",
    "....QQQQQQQQqZzzZqQR......",
    "....QQQQQQQQRQqqqRRQ......",
    "...RQQQQQQQQQRRRRRRQ......",
    "..RQQQQQQQQQQQRRRRRRQ.....",
    "..QQQQQQQQR.RQQRRRRRQ.....",
    ".oQQQQQQQR...QQQRRRRRQP...",
    "oooQQQQQR.....QQQRRRQOPPP.",
    "ooooQQQR......QQQRRooPPPPO",
    ".ooooooO.......QQQoOOPOPOO",
    "..ooOOOOo......RQoOOOOOo..",
    "...oooooo.......OoooooP...",
    "....oooOR........ooo......",
]


# ======================= MARCHE =======================
LARGE_PROFIL = 26   # toutes les vues de profil ont 26 colonnes : même origine


def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes, bras):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_debout():
    """Haut de la vue en marche, jambes droites redessinées sous les hanches (x 6..16)."""
    g = grille(VUE_PROFIL_PAS)
    efface(g, 0, 45, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQRRRRRQ"                     # ombrage par colonne, lumière à l'avant
    for y in range(45, 51):
        for i, c in enumerate(jambe):
            g[y][6 + i] = c
    for y, (x0, s) in zip(range(51, 55), ((6, "oOOOOOOOPPPOo"), (6, "oOOOOOOOOOPPOo"),
                                          (6, "oOOOOOOOOOOOPOo"), (7, "oooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A (même vue, donc même contour), jambe proche et jambe éloignée
    inversées par l'ombrage. La 2e vue de marche de la référence (VUE_PROFIL_PAS_A) n'est plus
    utilisée : son contour différait trop du pas A."""
    g = grille(VUE_PROFIL_PAS)
    remplace(g, 0, 45, 10, len(g) - 1, {"Q": "R", "q": "Q", "o": "O", "O": "P"})
    remplace(g, 11, 45, LARGE_PROFIL - 1, len(g) - 1, {"R": "Q", "Q": "q", "O": "o", "P": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 6), bras_d=(24, 29), jambe_g=(7, 15), jambe_d=(16, 24),
              jambes=(47, 55), bras=(38, 43))
    cd = dict(bras_g=(0, 5), bras_d=(23, 29), jambe_g=(6, 14), jambe_d=(15, 23),
              jambes=(47, 55), bras=(38, 43))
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
    # la main pendante disparaît : veste puis pantalon derrière
    for y in range(39, 45):
        for x in range(11, 20):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C" if y < 42 else "Q"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 8, 27)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 7, 27, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 30, 6, 43)
    for y in range(31, 42):
        g[y][7] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 23, 30, 29, 43)
    for y in range(31, 42):
        g[y][22] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 21, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 22, 20)
    for y, r in enumerate(VUE_DOS[:26]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue06", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

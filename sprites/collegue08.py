"""Collègue n°8 : Alexandre K (suivi de chantier), version détaillée.

Cheveux bruns courts en épis, barbe courte, lunettes rectangulaires gris foncé, pull camionneur
bleu marine zippé sur chemise grise, pantalon gris-bleu, chaussures marron foncé.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 4,7). La référence est élancée (tête petite) : la
hauteur est limitée à ~60 px pour tenir dans le cadre, la tête fait donc ~23 px (au lieu de ~26).
Matières séparées par couleur (bleu : pull au-dessus de la ceinture, pantalon dessous ; gris neutre :
lunettes dans leur boîte, col de chemise), puis k-means par matière.
Profil de la référence regardant à gauche : pas très court, utilisé (retourné) comme profil neutre ;
le profil regardant à droite est le pas A ; le pas B reprend A en inversant l'ombrage des jambes.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière). (*) = tons ajoutés pour les rôles communs des motifs partagés.
PAL = {
    # cheveux et barbe bruns
    "h": ((59, 44, 41), "hair"), "H": ((73, 55, 49), "hair"), "i": ((83, 64, 56), "hair"),
    "I": ((101, 77, 67), "hair"), "m": ((136, 91, 72), "hair"), "n": ((120, 95, 86), "hair"),
    # pull bleu marine
    "a": ((30, 36, 55), "haut"), "b": ((43, 52, 77), "haut"), "B": ((48, 57, 80), "haut"),   # B (*)
    "c": ((56, 63, 82), "haut"), "C": ((66, 70, 85), "haut"), "D": ((99, 102, 115), "haut"),  # c (*)
    # chemise grise (col, poignets)
    "x": ((52, 47, 55), "haut"), "X": ((127, 126, 132), "haut"),
    # peau
    "k": ((93, 58, 52), "skin"), "Z": ((146, 102, 84), "skin"), "z": ((152, 120, 107), "skin"),
    "s": ((178, 125, 99), "skin"), "S": ((202, 151, 124), "skin"), "T": ((213, 181, 164), "skin"),
    "L": ((241, 187, 150), "skin"),
    # lunettes : monture, verres
    "g": ((64, 52, 58), "verre"), "G": ((87, 78, 80), "verre"),
    "j": ((114, 108, 116), "verre"), "w": ((160, 154, 156), "verre"),
    # pantalon gris-bleu
    "q": ((34, 37, 47), "pant"), "Q": ((44, 49, 62), "pant"), "R": ((64, 69, 83), "pant"),
    # chaussures marron foncé
    "o": ((36, 32, 37), "shoe"), "O": ((51, 44, 44), "shoe"), "P": ((66, 59, 58), "shoe"),
}
CONTOUR = {"hair": (40, 28, 26), "haut": (14, 18, 30), "pant": (14, 16, 24), "skin": (84, 52, 44),
           "shoe": (20, 16, 18), "verre": (36, 30, 34)}
SOMBRES = set("hHabBcCxqQoOkgG")
ISOLES = set("hHiImn")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "............i..............",
    ".........hiHHHHHH..........",
    ".......hhhHiiHHihhH........",
    "......hHiiHiIiHIiHHh.......",
    "......HHiHIiiIHHHHHHH......",
    ".....hHHHhHIihhHhhhHhi.....",
    "....HHHiIhhhHhhhIszihh.....",
    "....hHmSsmmhhhmsLLLSHh.....",
    "....hHSLLLssssLLLLLLZhh....",
    "....HISLLLLLLLLLLLLLsih....",
    "....imSLLLLLLLLLLLLLsIh....",
    "....HmSLLLLLLLLLLLLLsIH....",
    "....HsLLLLLLLLLLLLLLSmH....",
    "...GHSLsmmsLLLLSzmnSLZH....",
    "...IiZmihghITLSHggHmzzH....",
    "..ZTiGznIgIiiIHIIgnnmGnS...",
    "..nSiITSzgSznSiTzGTSzgmS...",
    "..nSnITLSnTzzLmTSzLLzmZs...",
    "..zsnnSLLLTnTLszTLLTzmss...",
    "...znZznnnnsLLLnzzzZsisz...",
    "....nnLLLLLsLLSSLLLLSHz....",
    ".....mSLLSSnnnnsSLLLs......",
    ".....mnSSnmnnnnnnsLsm......",
    "......IZsZsssssZsnsnm......",
    ".......mnSLLSSLLLsni.......",
    ".......hIZLLsnSLSnHh.......",
    "......bbhInsZnsSnHab.......",
    "....DabCbxikZZZkkxCCaa.....",
    "...CbaCDCbxkkkkkxCDDaba....",
    "...bCbabDCxsSSSZCDCbabbb...",
    "..bCCCbaabCCzsZxCbabbCCbD..",
    "..CCCCCCbabCXXxDbbbCCCCCb..",
    ".DCCCCCCCbabDDCbbbCCCbCCb..",
    ".bCCCbCCCCCbbDabCCCCbbCCCa.",
    ".bCCCaCCCCCCCDCCCCCCbaCCCa.",
    "DbCCbabCCCCCCDCCCCCCaaCCCb.",
    "bCCCaabCCCCCCCCCCCCCaabCCCb",
    "bCCbaabCCCCCCCCCCCCCaaaCCCb",
    "bCCbaabCCCCCCCCCCCCCaaabCCb",
    "bCbaDDbCCCCCCCCCCCCCaDbbCCb",
    "abba..abCCCCCCCCCCCba.xabba",
    "xDDD..abbbCCCCCCCbaaa.xxxxx",
    "zLLLz.abbbbaaaabbbbbxSZTLLZ",
    "sLSSz.xaaabbbbbbbaaax.SsLLZ",
    "zLSZz.bbbaaaaaaaaabbx.zZLSZ",
    ".ZzZ..QRRRRQQRRRRRRRQ..zZz.",
    "......QRRRRQqqQQRRRRQ......",
    "......QRRRRRQRQRRRRRQ......",
    "......QRRRRRR.QRRRRRQ......",
    "......QRRRRQR.qRRRRRq......",
    "......RQRRQQR.qQRRRQR......",
    "......RqQQQqR.qQRRRq.......",
    ".......qqqqq..qQQQQq.......",
    ".......ooooo..qQQQQq.......",
    "......Pooooo..qQQQQq.......",
    "......OOOOOO..oQoooo.......",
    "......POPPOP..ooOPPO.......",
    "........P.....oOOPPPO......",
    "..............oOPPPPO......",
    "...............PPPPPP......",
]
VUE_DOS = [
    "..............i............",
    "...........iihHhHh.........",
    ".........hHHHHHHHiHh.......",
    ".......hhiHHiHHImIiHh......",
    "......HhiiHHHhiiiIHHh......",
    "......HiiHHHhhhHHIIiHh.....",
    ".....hiiiiiHHHHHHiiHHHH....",
    ".....himiiiHHHHHHHiIiHi....",
    "....hHimIiHHHHHHHHImIihi...",
    "....hHHHIiiHHHHHiiIiiihi...",
    "....hHHHiIiIHHiIImiHHih....",
    "....hHHHHiiIiHiIiiHHHHh....",
    "....hhHHHHHHiHHHHHHHHHhi...",
    "....hhHHHHHHHHHHHHHHHhhi...",
    "....hhhHHHHHHHHHHHHHhhhH...",
    "..zSZhhhHHHHHHHHHHHhhhHSn..",
    "..zSshhhhhHHHHHHHhhhhhILZ..",
    "..zSSihhhhhhhhhhhhhhhhsLZ..",
    "...sSmhhhhhhhhhhhhhhhHSsz..",
    "...TZnhhhhhhhhhhhhhhhisZ...",
    ".....InhhhhhhhhhhhhhImZ....",
    "......smhhhhhhhhhhhism.....",
    "......ZSmhhhhhhhhhisSn.....",
    "......znSmIImmmmIIZSZ......",
    "........iiSTLLLLSmII.......",
    "........ahiIIIIIihah.......",
    ".......abCCbbbCCbbbbD......",
    ".....CbbbbCCbbbbCbbbba.....",
    "...DbCCCCCbbaaabbbCCCCbC...",
    "...bCCCCCCCCCCCCCCCCCCCbD..",
    "..DbCCCCCCCCCCCCCCCCCCCCC..",
    "..bCCCCCCCCCCCCCCCCCCCCCb..",
    "..bCCCbCCCCCCCCCCCCCCbCCbD.",
    ".aCCCbbCCCCCCCCCCCCCCaCCCb.",
    ".aCCCaaCCCCCCCCCCCCCbabCCb.",
    ".bCCbaaCCCCCCCCCCCCCbabCCbD",
    "bCCCbaaCCCCCCCCCCCCCbaabCCb",
    "aCCCbaabCCCCCCCCCCCCbaabCCb",
    "aCCbaaabCCCCCCCCCCCCbaabCCb",
    "abbbaDabCCCCCCCCCCCCbDCbbba",
    "aaaba.abbCCCCCCCCCCbbDXbbba",
    "xxxxx.aaaabCCCCCCbaaa.Xxxxx",
    "ZTZZskxaaabbbbbbbbaaaDZzzSs",
    "ZSZks.xaaaabbbbbbaaaazZkZSS",
    "ZsZsZ.xbbbbbbbbbbbbba.zZZSz",
    ".ZZz..QQQRRRRRRRRRRRQ..zZZT",
    "......QQQQqqqqqqQRRRQ......",
    "......QQQQQQq.QQQRRRQ......",
    "......qQQQQQq.RQRRRRQ......",
    "......qQQQQQq.RQQRRRQ......",
    ".......qQQQQq.RQQQRRQ......",
    ".......qQQQQq.RQRRRR.......",
    ".......qQQQQq.QRRRRR.......",
    "......OoQQQQo.PRRRRQ.......",
    "......Oooqqoo.PQQQQQ.......",
    "......OoooooO.PoOOoO.......",
    ".......ooOOOP.PPPPOo.......",
    "........PPPP..PooooOo......",
    "...............oooooO......",
    "................OOOOP......",
]
VUE_PROFIL = [
    "........hhhhhhh........",
    ".....HhhHHHiiiHhHhh....",
    "....hHHHHHiIIHHiIihHH..",
    "...HHHHHHHHHHHiiIiHIi..",
    "..hHHHHHHHHHhhhhHiIiHh.",
    ".HhhHHHHHHHhHnnmhhHhh..",
    ".hHHiHHHHHHiSLLLsmhhi..",
    ".hHiiiIiIihZLLLLLLSZz..",
    "hHIIIIIIIiimLLLLLLLLz..",
    "hHIIIIIIIIIIsLLLLLLLz..",
    "hHIIIIIIIIIIZLLLLLLLSz.",
    "hHiIIIIIIIImSLLLszsLTz.",
    "hhHiIIiIIImTLLLLzIinS..",
    "hhHHiHmIHggnZnnmgggjm..",
    "hhhhhzSSngGIIIIgjTGwg..",
    ".hhhhSssSHmLLLLszTGwZz.",
    ".hhhhsSsLnnLLLLLSTzSSsT",
    "..hhhmSsLSSLLLLLSSSnSSs",
    "..ihhhmLLSsSLLLLLSSSLLZ",
    "...hhhHnSsZsLLLLLLSsnnS",
    "....hhisLsZZsLLLSSZnmT.",
    ".....hnSLZZZZsLLsZZnm..",
    "......nsSZmZnZsssLLST..",
    "......isSsmInnnnsLLSz..",
    ".....aahIssiimnnnsSZZ..",
    ".....abCCCimnhhiIIIi...",
    ".....aaaaCCCxmhhmmm....",
    "....aabbaaaDDXxx.......",
    "....abbCbaaaDDDC.......",
    "....aabCCCbbaaDb.......",
    "....aaCCCCCCCbCC.......",
    "....aaCCCCbCCCCD.......",
    "....abCCCCaCCCCDC......",
    "....abCCCbaCCCCCC......",
    "....abCCCbaCCCCCCC.....",
    "....abCCCbaCCCCCCC.....",
    "....abCCCbaCCCCCCC.....",
    "....abbCCCabCCCCCC.....",
    "....aabCCCbabCCCCC.....",
    "....aaabCCbabCCCCx.....",
    "....aaaabCbxbbbCbx.....",
    "....aaaaaxZSDabaax.....",
    "....xaaxZSLLSxaab......",
    ".....xbxsLLLZxbbC......",
    ".....xbxkSLSZxaaC......",
    "......xCxkZkCCxbC......",
    ".......CCxxxCCxbC......",
    "......QqRRRRRRqqR......",
    ".....RqqRRRRRRqq.......",
    "....RQQqQRRRRRq........",
    "...QqQQqQRRRRQ.........",
    "...qqqQqQRRRRq.........",
    "...oooooQRRRRq.........",
    "...OoOooQQRRRq.........",
    "....OOOoOOPQQo.........",
    ".....oooooooOOO........",
    "......oooooOPPPOO......",
    ".......POOOPPPPPP......",
    "........POOOOOOOP......",
]
VUE_PROFIL_PAS = [
    "........Ihhhhhh...H.......",
    "......hhhHHHiIiHHHh.......",
    "....HhHHHHHiIIiIIiHhH.....",
    "...HHHHHHHHHHHiiiiHiin....",
    "..HhHHHHHHHHhhhhhHIIIH....",
    "..hhhhHHHHHHhInnihHHHH....",
    "..hHHHHHiHHHnLLLSziHhm....",
    ".HhiIiiIIIHiLLLLLLSsm.....",
    ".hiIiIIIIiiISLLLLLLLS.....",
    ".hHIIIIIIIIIZLLLLLLLSz....",
    ".hHIIIIIIIIImSLLLLLLLz....",
    ".hHiIIIIIIIIZLLLLssSLz....",
    ".hHHiIIIIIIZLLLLSnImzz....",
    ".hhhHiImihgIZZnnmiHIGm....",
    ".hhhhHSSShgGIIIGGTjwGg....",
    ".IhhhHSssnHSLLLLmTjwmnT...",
    "..hhhHSsssmSLLLLSTSSnLZ...",
    "..hhhhSSsLsSLLLLSSSzSLs...",
    "...hhhiSLTssLLLLLSSSLLLn..",
    "....hhhissnZSLLLLLLsZnz...",
    ".....hhZSsnZsSLLLSsZZm....",
    ".....hHsSsnnZsSLSZnmm.....",
    "......isSsmnnZZSZSLSS.....",
    "......hZSSminZZZnSLLZ.....",
    "......hhHnsnimnmnZSsm.....",
    "......abChHIZmhHImmii.....",
    ".....baabbCCxDmhIm.n......",
    ".....abbaaabDDXx..........",
    "....CbbCCbaaCDCDx.........",
    "....abbCCCCbbbbDb.........",
    "....aabCCCCCCCbDb.........",
    "....aabCCCCbCCCCD.........",
    "....aabCCCbbCCCCD.........",
    "....aabCCCbaCCCCCC........",
    "....aabCCCbaCCCCCb........",
    "....aabCCCbaCCCCCb........",
    "....aabCCCCabCCCCb........",
    "....aaabCCCbaCCCCa........",
    "....abaaCCCCbbCCCa........",
    "....aaaabCCCbabCCb........",
    "....aaaaabbbxDxbCa........",
    ".....aaaaaxkTLZxaa........",
    ".....aaaaxZSLLSkab........",
    ".....xbbbxZSLLLkxb........",
    ".....xbCCCCZSSZkxb........",
    ".....xCCCDCxkkkxbbC.......",
    ".....bCCCDDDxxbbbbbx......",
    ".....RRRRRRQqQQQQQQQ......",
    "....qRRRRRRQ.qQQQQQQ......",
    "...QRRRRRRR...qQQQQQ......",
    "..QQRRRRRR....RqQQQQq.....",
    "..QRRRRRQ......qQQQQq.....",
    ".oPRRRRQ.......oQQQQqoooO.",
    "OooQRRQ.........QQQooOOPPP",
    "oOoooo..........OqoOOOOOO.",
    "OOOOooP..........oOOOOOO..",
    ".PPPPPOO.........oOOoP....",
    "..PPPPPP..........OP......",
    "...PPPPP..................",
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


def profil_neutre():
    """Profil au pas court, décalé d'une colonne pour s'aligner sur la vue en marche."""
    return grille(["." + r for r in VUE_PROFIL], LARGE_PROFIL)


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 47, 9, len(g) - 1, {"R": "Q", "Q": "q", "P": "O", "O": "o"})
    remplace(g, 10, 47, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O", "O": "P"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(21, 26), jambe_g=(6, 13), jambe_d=(14, 20),
              jambes=(50, 59), bras=(38, 45))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cf), pas_face(d, "B", **cf)],
        "droite": [(profil_neutre(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_neutre()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante (et son liseré de poignet) disparaît : pull derrière
    for y in range(40, 47):
        for x in range(7, 16):
            if g[y][x] in "kZzsSTLx":
                g[y][x] = "C"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 9, 28)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 8, 28, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 30, 5, 45)
    for y in range(31, 44):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 28)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 21, 30, 26, 45)
    for y in range(31, 44):
        g[y][20] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 19, 23)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 20, 20)
    for y, r in enumerate(VUE_DOS[:27]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue08", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

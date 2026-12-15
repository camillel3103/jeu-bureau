"""Collègue n°4 : Florent (projeteur structure), version détaillée.

Cheveux blonds courts en épis, lunettes rondes noires, yeux bleus, tee-shirt noir à imprimé
jaune et vert, montre au poignet, jean brut, baskets gris foncé.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
échantillonnées à la résolution native (tête ~26 px). Cheveux blonds et peau ayant des teintes
voisines, ils ont été séparés par une règle de teinte (G-B > R-G : cheveux), puis chaque matière
a été regroupée (k-means) séparément. Profil immobile retourné (la référence regarde à gauche).
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
from perso48 import (W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière). (*) = tons ajoutés pour les rôles communs des motifs partagés.
PAL = {
    # cheveux blonds
    "h": ((103, 77, 50), "hair"), "H": ((131, 103, 70), "hair"), "i": ((156, 122, 81), "hair"),
    "I": ((174, 139, 92), "hair"), "m": ((190, 156, 105), "hair"), "n": ((206, 171, 119), "hair"),
    "K": ((223, 189, 135), "hair"),
    # tee-shirt noir
    "a": ((29, 26, 27), "haut"), "b": ((41, 39, 39), "haut"), "B": ((46, 45, 46), "haut"),   # B (*)
    "c": ((49, 49, 50), "haut"), "C": ((53, 54, 54), "haut"), "D": ((76, 76, 78), "haut"),   # c, D (*)
    # imprimé du tee-shirt (jaune-ocre et vert), ravivé par rapport à l'échantillonnage
    "x": ((32, 33, 31), "haut"), "X": ((52, 55, 47), "haut"), "y": ((128, 92, 32), "haut"),
    "e": ((196, 152, 52), "haut"), "Y": ((62, 108, 48), "haut"), "E": ((118, 172, 78), "haut"),
    # peau
    "k": ((76, 47, 39), "skin"), "Z": ((117, 76, 63), "skin"), "z": ((150, 103, 84), "skin"),
    "s": ((175, 129, 102), "skin"), "S": ((206, 153, 125), "skin"), "T": ((230, 178, 151), "skin"),
    "L": ((248, 200, 170), "skin"),
    # lunettes : monture, verres
    "g": ((40, 30, 30), "verre"), "G": ((84, 60, 50), "verre"),
    "j": ((126, 112, 109), "verre"), "J": ((174, 157, 152), "verre"), "w": ((217, 201, 193), "verre"),
    "l": ((84, 112, 150), "verre"),   # iris bleu derrière les verres
    # montre
    "u": ((96, 96, 100), "metal"), "v": ((150, 150, 156), "metal"), "V": ((200, 200, 206), "metal"),
    # jean brut
    "q": ((30, 31, 37), "pant"), "Q": ((47, 51, 63), "pant"), "R": ((66, 75, 91), "pant"),
    # baskets gris foncé, semelle claire
    "o": ((32, 30, 32), "shoe"), "O": ((58, 53, 55), "shoe"), "P": ((94, 91, 91), "shoe"),
    "p": ((153, 146, 143), "shoe"),
}
CONTOUR = {"hair": (74, 52, 30), "haut": (12, 12, 14), "pant": (14, 16, 26), "skin": (92, 56, 44),
           "shoe": (18, 16, 18), "verre": (24, 18, 18), "metal": (50, 50, 56)}
SOMBRES = set("hHgGabBcCxXqQoOkZ")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "............hKH.H.............",
    "..........HiHKKHmIH...........",
    ".........iimnmnKmnniH.........",
    ".......ssnKiniIInImmnIH.......",
    "......HmnmiinImmniiiImnH......",
    "......InmsssmnnniszsssmmI.....",
    ".....HnIsTTSsImnizSTTSsmi.....",
    "....ImssTLLLSsiisSTLLTSsmI....",
    "....hmzSLLLLLTSSTLLLLLTsIH....",
    "....hmsTLLLLLLLLLLLLLLLSsH....",
    "....hmSTLLLLLLLLLLLLLLLSsZ....",
    "....hsSTLLLLLLLLLLLLLLLSsZ....",
    "....hzSTLLLLLLLLLLLLLLLTzZ....",
    "....hzSLLLLLLLLLLLLLLLLTzZ....",
    "....hGSsggggGzzzzGggggsSzG....",
    ".....gGgJsJlgzsszgsllsgGgZ....",
    "...ssggJJlllJgGGgslGGJSggsL...",
    "..ssSsgJwJlJwgTTgJJllwwgzSTZ..",
    "...zSSGJwJJwwgLLZJwJJwwgsTS...",
    "...ssSsGTLLLGTLLTGwLLLgSssZ...",
    ".....GzSGGGGTTSSTSGGGGTsgs....",
    "......zSLLLLLLssTLLLLLTs......",
    "......ZSLLLLLLLLLLLLLLSz......",
    ".......zSTLLLSSSSTLLLTs.......",
    ".......szSLLLLLLLLLLTsZ.......",
    ".........zSLLLLLLLLTzZ........",
    "........baZSTTTTTTSZba........",
    ".....CbCCbakkZZZZkkabbaaa.....",
    "....CCCCCCaakssssZaaCCCCCa....",
    "...bbCCCCCbbakkkbbbbCCCCCCa...",
    "..CbCCCCCCCCCbbbbbCCCCCCCCCa..",
    "..bbCCXXXCXXXXXCCCXXCCCCCCCa..",
    ".abbCCxbYeXYXXEeyXEEXXXaCCCCa.",
    ".abCCbxbeyeSyEyeSyXYEYXabCCCa.",
    ".babbaaXXyesyyssSyYEEEXaaCCaa.",
    ".ZzkaaaxCyeyyyySyYYEEYXaaakkZ.",
    ".ZTTZkabyseyXSSseYXEEYXaCzSSk.",
    ".ZLLTzabyssYCysseCXEEyXaZTLLZ.",
    ".ZLLSzaxXeyXCyseyXXEEXXaZTLLz.",
    "zTLLSbabXyXeCXyeSXXYXEXaasTvvk",
    "ZLLLsbabXXCbXXCXXXXXXXxaaCvvVk",
    "ZLLLSZaabCXCXXCCXXXXCabaaLTvvk",
    "ZLLTTsaaxxXCXXCCXXCbbbxazLTLLZ",
    "ZTLsSsaaxxxCCCCCXXCbaaxaZTZLLZ",
    ".zSSzzaXXxxaaaaaaaaxxXbaZZSTzz",
    "..ZzZ.QqQQQQQQQQQQQQRQQq.kzZs.",
    "......QQQRRRRQQQQRRRRQQq......",
    "......QQRRRRQqqqqQRRRRQq......",
    "......CQRRRRQq..qQRRRRQq......",
    ".......QRRRRQq..qqRRRRQQ......",
    ".......QRRRQQq..qQQRRRQ.......",
    ".......qQqQQQq..qQQQQQq.......",
    "......OppOoOoo..ooooOppPP.....",
    "....POOPPPOoOo..oOoOPPOOOP....",
    "....OOOPOOOPPo..oOPOOOOOOo....",
    "....OppppppoP....POppppppo....",
    ".....Oooooo........oooooo.....",
]
VUE_DOS = [
    ".................H............",
    "............KinniI............",
    "...........KiKIIKmHH..........",
    "........IimmKKnKnnKniH........",
    ".......iImKKKmmmmmnKKmH.......",
    "......HmKmmmmIiiIIiimKIH......",
    "......IKKmmmIiHHIImmmKKmi.....",
    ".....hnKKKnmssiiiiImmnnnh.....",
    ".....ImnKmmmmIiiimmmnmnnmi....",
    "....hmmKKKnmmmiImmmmKKmmmh....",
    "....hmmmKmnKnmImmmnnmKmmmh....",
    "....hmmmmmKnmmmmmmmnnmmmmh....",
    "....hmmmmmnmmKnnmnmmmmmmmh....",
    "....hImmmmmmmmnnmmmmmmmmih....",
    "....hiimmmmmmmmmmmmmmmmIih....",
    "....hiimmmmmmmmmmmmmmmmiih....",
    "...sshiimmmmmmmmmmmmmIiihHs...",
    "...sThiiIImImmmmmmmmIIsihST...",
    "...sTzHiiIIIImIIImIIIIiiZST...",
    "...sSSZiiiiIiIIIIIiiiiiHsSS...",
    "....sSZiiiiiiiiiiiiiiiihSs....",
    ".....ZZzHiiiiiiiiiiiiiisZ.....",
    "......zsZiiiiiiiiiiiiHss......",
    "......zsSziiiiiiiiiiisSz......",
    ".......sSSziiiiiiiiisSSZ......",
    ".......SzsSSsTTTSSSsszz.......",
    ".........ZzSTLLLLTSsZZ........",
    "........CbbZSLLKLSzkbb........",
    ".....CbCCCbbkCCCCkbbCCCbC.....",
    "....bbCCCCCCCCCCCCCCCCCCCb....",
    "...bbCCCCCCCCCCCCCCCCCCCCba...",
    "..CCCCCCCCCCCCCCCCCCCCCCCCCa..",
    "..CCCCbCCCCCCCCCCCCCCCCbCCCa..",
    ".bCCCCbbCCCCCCCCCCCCCCCaCCCCa.",
    ".aCCCbabCCCCCCCCCCCCCCCabCCCa.",
    ".CbbbbabCCCCCCCCCCCCCCCabbbba.",
    "..skbaabCCCCCCCCCCCCCCCaaaaZZ.",
    ".ZLTzbabCCCCCCCCCCCCCCbakZTLZ.",
    ".ZLLTsabbCCCCCCCCCCCCbaazTLLZ.",
    ".ZLLTzabbbCCCCCCCCCCbaaaZSLLZ.",
    "ZTLLSkabbbbCCCCCCCCbbbaaasLLTZ",
    "ZLLLskabCCCbbCCCCCCCCCbaasLLLZ",
    "ZLLSskaabCCCCCCCCCCCCCbaksSLLZ",
    "ZLTzssaabbbCCCCCCCCbbbbazSzTLZ",
    "ZLSZZsaaaabCCCCCCCCbbaaasZzSLZ",
    ".SSSzkbbCaaaaaaaaaaaaCCaZzTTsz",
    "..ZzZ.CqQQQQRRRRRRQQQQQq.Zzzs.",
    "......CqRRQQRRRRRRQQRRQq......",
    "......kQRRRQQqqqqqQRRRQq......",
    "......ZQRRRQQq..qQRRRRRq......",
    "......ZQRRRRQq..qQRRRRQq......",
    "......ZQRRRRRq..qQRRRRQq......",
    "......qQRRRRRq..qQRRRRQqQ.....",
    ".....oOoOOOOOo..oOOOOOoOOP....",
    ".....OoOoooooo..ooooooOOOP....",
    ".....PPOOOOOOo..oOOOOOOPPP....",
    "......oOpppppo..OpppppOo......",
    ".......Pooooo....oooooP.......",
]
VUE_PROFIL = [
    ".........HHHH..HI.......",
    ".......iHnnnniHHKH.im...",
    ".....HimKnnKnmmKKIHim...",
    "....HmnmmmmmmmIIInnnms..",
    "..IiInmIInmImIIIInIKmi..",
    "..hIIImnnKnnIiiiHiIKKm..",
    ".hHsiIImmnnIsSLLTiiiIK..",
    ".hiimIIiImiITLLLLTSsi...",
    "hHimmmmmmmITLLLLLLLLSZ..",
    "himmmmmmmmnTLLLLLLLLLs..",
    "hmmmmmmmmmmTLLLLLLLLLLZ.",
    "hImmmmmmmmmSTLLLLLLLLLZ.",
    "hiImmmmmmmmSTLLLTLLLLLZ.",
    "hiImmmmmmmmTLLLTsZGGSLG.",
    "hiiiIIIiiiisSSSSzgGllsG.",
    "hiiiiszssggggggggJllJgG.",
    ".hiiiGSSSSzzSSSsgJllJgG.",
    ".hsiiGSSsTSTLLLTswllJTG.",
    "..HiiHsSSLTTLLLLSSSTzLTs",
    "..hiiiZsLTTTLLLLLszZSLLz",
    "...hiizZZzTLLLLLLLTTLTZ.",
    "....hizzSSTLLLLLLLLLLTZ.",
    ".....HzsSSzTLLLLLLTSzzZ.",
    "......zZSSssTLLLLLLLTTZ.",
    ".......ZSSSzsTLLLLLLTz..",
    ".......ZSSSszzSTTLTTZ...",
    "......ZaabzSszZZZZkZ....",
    "......bCCCabkSskC.......",
    ".....bbbCCCCCbkbb.......",
    ".....bbCCCCCCCCCCX......",
    ".....abCCCCCCCCCXXX.....",
    "....aabCCCCCaCXXYYX.....",
    "....abbCCCCCaCYYyyXX....",
    "....aabCCCCCbCYEEYYX....",
    "....aCZkaabbaCYEEYYX....",
    "....akSsszkaaCXEEyYX....",
    "....akTLLTZbaCXEEYyx....",
    "....akTLLLskbCXXEXXb....",
    "....akSLLLSkbCXYXYXb....",
    "....akzTLLSkbCXXXXXx....",
    "....abZuVVuCbCbCXXCb....",
    "....abCuVVvSkbXCCbbb....",
    "....abksvVLLSkabbab.....",
    ".....qkTLLLTsqqqqqq.....",
    ".....QkzTLLTQQRQqQQq....",
    ".......QssssQRRQqQQQ....",
    ".......qQQQQRRRQQQQQ....",
    ".......qQQQRRRRqQQqC....",
    ".......qQRRRRRRqQQQ.....",
    ".......qQRRRRRqQQq......",
    ".......qQRRRRRqQqq......",
    ".......qQQRRQQqqQQq.....",
    ".......oOOOooOOoOOOoP...",
    ".......ooooOOpPooPPPo...",
    ".......oOOOOOOOOOoOO....",
    ".......OPPPppppppoPP....",
    "........ooooooooo.......",
]
VUE_PROFIL_PAS = [
    "...........HHH.nmH.........",
    ".......iHHmnKniinns.i......",
    ".....HHnKKKKnnnnKnHHKi.....",
    "....hmnKmImmmmmmnKnnKH.....",
    "...HiIIiInmmIsssiInKKIH....",
    "..HiiIImmKnmIzzzzssImKH....",
    "..HiiiImIInIsSLLTszsImm....",
    ".HiiiIIIImIsTTLLLLTszs.....",
    ".himmmmImmsSLLLLLLLTSZ.....",
    ".immmmmmmmSSLLLLLLLLTZs....",
    ".immmmmmSSSSLLLLLLLLLLZ....",
    ".HIImmmnSSSSTLLLLLLLLLZ....",
    ".HImmInnnSSSSLLLLLLLLLZ....",
    ".HimImmnSSSSTLLLzzGGsLG....",
    "hHiimImszzssSSSSSggGGzg....",
    ".HiiiszsSGggggggglJGwgg....",
    ".HHiiHzTsTzsTTTSgJwgwgg....",
    ".HHiiHzTzTSTLLLLSJwlwsG....",
    "..HiiHZTSTSTLLLLTsSTzsTT...",
    "..hHHiHzTTSTLLLLLSZZzLLs...",
    "...hHHiZZZSTLLLLLLLTTTZ....",
    "....hHizSSSTLLLLLLLLLLZ....",
    ".....hHsSSzSLLLLLLTSssZ....",
    "......HkSSSsTLLLLLLLTTz....",
    ".......kSSSsSTLLLLLLLS.....",
    ".......ksSSSzzsSTTTTs......",
    ".......abbksSszZkZZZs......",
    ".....ZbbCCCbksSza..........",
    "....ZbbCCCCCCakaaZ.........",
    "....CaCCCCCCCCCCba.........",
    "....bCCCCCCCCXXXCxX........",
    "...aCCCCCCCaCXyeeXx........",
    "...abCCCCCbaCCyyssex.......",
    "...zz.abCbaaCXCCysyb.......",
    "..szTTskaaabCCCyyyXa.......",
    "..zSLLTzaaaCCCCeeeXaX......",
    ".ssLLLTZbbbCCCCesebasZ.....",
    ".ssLLLzkbbbCCCCYeybasLZ....",
    ".ssLLLZbbbbbCCCXyXExsSTz...",
    ".SLLLTkbbbbCCCCCCCCaeZTS...",
    "ZTLLLLskbbbbbCCCCCCazzss...",
    "ZTLLLLskbbbbbbCCCCbazSTZ...",
    "ZTLLLsskaaaaaaaaaaa.ZZZ....",
    ".zSTLzqQQQQQQQQQQQq........",
    "..ZZZkqqQQQRRRRRRRQQ.......",
    ".....qqqqQQRRRRRRRRq.......",
    ".....QQQqqQQQRRRRRRRR......",
    "....QQQQQqqqQQRRRRRRQQ.....",
    "...qQQQQQQQqqQQRRRRRRQ.....",
    "..ooOOOOOOo..OOOPPPPPOoOOO.",
    "OOOoOOOOOoP....OOOPPOooPOPO",
    "OOOOooOOo......OOOOOoOOPOpO",
    "OPoOooooP......PoOOoOOOOPpP",
    ".OpOOOOOO.......OooOOOPP.P.",
    "..OPOOOOOo.......ooOOPPO...",
    "...PPppppO.......PoppOP....",
    "....OooooO........OoP......",
]


# ======================= RETOUCHES =======================
def imprime_vert(g, y0, y1, x0, x1):
    """La vue en marche montre la partie ocre de l'imprimé, le profil immobile la partie verte :
    on harmonise en vert pour que le profil ne clignote pas pendant la marche."""
    remplace(g, x0, y0, x1, y1, {"y": "Y", "e": "E", "s": "E", "S": "E"})
    return g


# ======================= MARCHE =======================
def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes=(48, 56), bras=(36, 45)):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_pas_b():
    return imprime_vert(grille(VUE_PROFIL_PAS), 28, 41, 12, 19)


def profil_pas_a():
    """Haut du corps immobile (mêmes colonnes) sur les jambes du pas."""
    return grille(VUE_PROFIL[:45], 27) + profil_pas_b()[45:]


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(24, 29), jambe_g=(6, 14), jambe_d=(15, 23))
    cd = dict(bras_g=(0, 5), bras_d=(24, 29), jambe_g=(5, 14), jambe_d=(15, 25),
              jambes=(49, 57), bras=(37, 46))
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cd), pas_face(d, "B", **cd)],
        "droite": [grille(VUE_PROFIL), (profil_pas_a(), (W - 24) // 2), (profil_pas_b(), (W - 24) // 2)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = grille(VUE_PROFIL)
    ox = (W - len(g[0])) // 2
    # le bras pendant (main, montre) disparaît : tee-shirt puis jean derrière
    for y in range(33, 46):
        for x in range(4, 14):
            if g[y][x] in "kZzsSTLuvV":
                g[y][x] = "C" if y < 43 else "Q"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 8, 30)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 7, 30, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 31, 5, 45)
    for y in range(32, 44):
        g[y][6] = "a"
    main = pose_bras(g, "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2", 0, 29)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 24, 31, 29, 46)
    for y in range(32, 45):
        g[y][23] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 22, 24)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 23, 21)
    for y, r in enumerate(VUE_DOS[:28]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue04", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

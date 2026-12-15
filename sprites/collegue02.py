"""Collègue n°2 (version détaillée, d'après la référence fournie par l'utilisateur).

Cheveux bruns ondulés en volume, sourcils épais, barbe de quelques jours, pull ocre,
pantalon marine, chaussures marron. Proportions ~4,5 têtes (non chibi).

Source : les quatre vues ci-dessous ont été extraites de l'image de référence par
outils/extraire_ref.py (image non versionnée), puis retouchées ici en texte.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.

Cadre : 48x64 px, pieds sur la ligne 61.
Sorties :
  collegue02_sheet.png   marche : 3 colonnes (neutre, A, B) x 4 lignes (bas, gauche, droite, haut)
  collegue02_action.png  tendre le bras : 2 colonnes (mi-course, tendu) x 4 lignes
  *_x4.png, collegue02_walk.gif, collegue02_action.gif : versions agrandies
  collegue02_mains.json  position de la main par frame d'action (accroche de l'objet)
"""
import sys
from perso48 import (haut_commun, grille, copie, ecrit, colle, remplace, efface, decale, construit,
                     BRAS_PROFIL_1, BRAS_PROFIL_2, BRAS_FACE_1, BRAS_FACE_2, BRAS_DOS_1, BRAS_DOS_2)

# lettre -> (couleur, matière)
PAL = {
    # cheveux, sourcils, pupilles
    "h": ((26, 21, 22), "hair"), "H": ((42, 35, 36), "hair"),
    "i": ((62, 51, 49), "hair"), "I": ((88, 75, 72), "hair"),
    # peau et barbe (du plus sombre au plus clair)
    "k": ((108, 70, 58), "skin"), "Z": ((132, 94, 80), "skin"), "z": ((156, 116, 98), "skin"),
    "s": ((188, 138, 116), "skin"), "S": ((216, 168, 142), "skin"), "L": ((240, 196, 168), "skin"),
    "w": ((236, 232, 230), "skin"),
    # pull ocre (les lettres reprennent les tons de la chemise d'origine)
    "a": ((92, 58, 22), "pull"), "b": ((128, 84, 30), "pull"), "B": ((160, 108, 38), "pull"),
    "c": ((188, 132, 48), "pull"), "C": ((212, 156, 62), "pull"), "D": ((232, 184, 92), "pull"),
    # pantalon marine
    "q": ((30, 30, 37), "pant"), "Q": ((48, 49, 58), "pant"), "R": ((66, 66, 76), "pant"),
    # chaussures marron
    "o": ((58, 40, 36), "shoe"), "O": ((88, 63, 54), "shoe"), "P": ((124, 90, 72), "shoe"),
}
CONTOUR = {"hair": (20, 15, 16), "skin": (84, 50, 40), "pull": (64, 38, 14),
           "pant": (16, 16, 22), "shoe": (36, 24, 20)}
# lettres déjà assez sombres pour servir de contour (on n'en rajoute pas autour)
SOMBRES = set("hHiIkqQoa")   # les cheveux n'ont jamais de contour ajouté
ISOLES = set("hHiI")         # pixels de cheveux isolés = bruit d'extraction
HALO = set("RQq")            # reste de halo gris autour des chaussures
REFLET = ("C", "D")          # reflet haut-gauche sur le pull

VUE_FACE = """
............iHHHHH........
....Ii..iHHHHiiIIIHH......
....HI.iiHHHiiiiiiiii.....
...HiHhHiihHHiIIIiiiiiIIi.
...HiiiiiHiIIiHiIIiiiHiHi.
...HiIIiHiIHHIIiiiiiiIIi..
..iHiIIHhiiHHHIIiHiIIIiH..
.IHiHiiiHihhHHHIIiiiiIiiH.
IHIIHHHHHHHhhHHHiiiIIiiiHi
IiIiIHHHIzsssziHHiIIIHhIiH
IHiiIHHZsSLLLSskiHHHHHiiiH
IhHiiHZSLLLLLLLsZiiiHhiiiH
IhHHHHzLLLLLLLLLLsssIHHHh.
.ihhhZSLLLLLLLLLLLLSzihHh.
.IHhZSLLLLLLLLLLLLLLSzHHh.
.IHHzSZZZZzSLLLsZZzzssHHH.
.IHHzIHHHHHZLLsiHHHHizHHH.
.IiHziIIIIiILLziIIIkIzHiI.
zSSHsssIiizsLLszIIIZssizLZ
ZSSHsskIhhiSLLLziHiisSizLI
ZSSzssLsHHSSLLLSIiIwzSkssI
ZsszsSLLiHSLLLLLZiIwSsZSSI
.ZszzLLLiiSLLLLLZiILSsZSIL
..ZZzSLLLLLLLLLLLLLLLzIzz.
...HiSLLLLLsSLsSLLLLLZII..
....iZsLLzzZZsZZzsLLZi....
....iIzSzZsSSSSsZZSzZI....
.....iZZZSSzzsssSsZZI.....
......iIzSLSSSSSSsii......
.......ikzSzzzzssIi.......
.......IIIIIkkIIIiII......
......wIIIIiiiiiIIIw......
.....CCbcccazSZBCCbCC.....
....CCCcBCcbzsabCcBCCCCa..
....CCCCBBbcBbcbBBCCCC....
...CCccCCBccBBcCBcCccCC...
...CCccCCCCccccCCCCccCCCa.
...CCBBCCCCccccCCCCBBCC...
..CCcaBCCCCccccCCCCBaBCC..
acCCBaBCCCCccCCCCCCBabCC..
aBcBBaBCCCCCcccCCCCBabcBc.
acCcaabCCCCCcCcCCCCBaaccc.
abBBaabccCCCcccCCCcBaaBBBa
asSSbHbBcCCCcccCCBBbazsssP
OSLSSoQoPPPPPRRRRROoosSLLP
OLLZSooooooZPRPooooooszSLZ
.sSszoQQQQQRRRRQQQoqqPsLSz
.Szz.QQRRRRQQRRRRRRQq.zsz.
.....RQRRRQQQQQQRRRRQ.....
.....RQRRRQqqqqqQRRQQ.....
.....RQRRRQq..qqQRRQQ.....
.....RQRRRQq..qqQRRQq.....
.....RQQRRQq..QqQRRQq.....
.....RqqQRQq..QqQQQqq.....
.....RqQQQQq..QQQQQqq.....
....Roooqqqq..RqqqoooO....
....OZPOoooq..RqooOOZOR...
...ROzzPOooR..RqoOOPzOq...
...RoOOOOoO.....ooOOOOQ...
....Roooq........Qqooo....
""".split()

VUE_DOS = """
........HHHHHH............
......IiiiiiiiHhhh..H.....
......iiIIIiiiHHHHH..H....
..I..HHiIiiiiiiHHiiHHHH...
.IH.hHHiIIiHHHHiiiiiiiH...
.iHHiiiiiiHiIIHHiiiiIIi...
..iiiIiiHiiiIIHHiiiiiIiiI.
..iiiiiiiiiiiHiiiiiiiiiii.
.iiIIIIiIiiHHHiiiiiiIIiiii
.HiIIIIiIiiHHiiiiiiIIIIiih
iiiiIIIIiiiiiiiiiIIIIIiiih
iiiiiiIIIIiiiiIiiIIiIiiiHH
.iiiiiiiIIiiIIIIiiIiiiiiHH
.IHHiiiiiiiiiiIiiiiiiiiHH.
.IHHiiiiiiiiiiIiiiiiiHHHH.
.IHHiHiiiiiiiiiiiiiiiHHHH.
.IHhiiiiiiiiiiiiiiiiiiHHH.
.IHhiiiiiiiiiiiiiiiiiiHHi.
ZLsHHiHiiiiiiiiiiiiHiHHISI
kLSHHHHHiHiiiiiiHiiHHHHILI
ZLLiHHHHiiHiiiiHHiHHHHHZLI
ZsSZHHHHHHHiiHHiHHHHHHksSk
SzsZHHHHHHHHHHHHHHHHHHZsz.
..zZHHHHHHHHHHHHHHHHHHZz..
...IiHHHHHHHHHHHHHHHHiII..
....IzHHHHHHHHHHHHHHzi....
....iZZHHHHHHHHHHHHzZi....
......ZZZHHHHHHHHIZZI.....
......kZZHiZzzZkHzzZ......
.......IiSssssSsIii.......
........bccccccccBb.a.....
.......cccCCCCCCcBccBa....
......CCCcBBBBBBBCCCCca...
....CCCCCCCCCCCCCCCCCCCa..
....CCCCCCCCCCCCCCCCCCCa..
...CCccCCCCCCCCCCCCCcCCCa.
.acCCcBCCCCCCCCCCCCcBCCCa.
...CCBbCCCCCCCCCCCCcbCCC..
a.CCCaacCCCCCCCCCCcBacCC..
acCCBaaBCCCCCCCCCCcBaBCC..
acBcBabcccCCCCCBcCcBaBBcca
accBBibcccccBBcCCCcBaaccca
aBBBbHbccccCcccCCCcBiaBBBa
asbbbHiaccCCCCCCcBaaHabzSP
PLLssoqqRRRRPPPRRRQqosssLP
PLLPsooqqoooooooqqqooSPsLP
.zSSOoqQQQRRRRRRRQQQoOsSss
..ZZZoQQQRRRRRRRRRQQq.ZZz.
.....QQQQQQQQQQQRQQQq.....
.....QQQQQqqqqqqQQQQq.....
.....QQQQQQq..QqQQQQq.....
.....QQQQQQq..QqQQQQq.....
.....QQQRRQq..QqQRQQq.....
.....qQQRRQq..QqQRQQq.....
....ooQQRRQq..QQRRQQqo....
...qooqRRRQq..RQRRQqooq...
...QoOoqqqqQ..RqqqqoOOq...
...QooOooooo..RoooooOOq...
.....oOooooo..RoooOOo.....
......ooooo....Roooo......
""".split()

VUE_PROFIL_ARR = """
........Hhhhhhhh...HH.....
......HHHiIIiiiHHH.HiH....
.....iHiIIIiHiiiiHhiIii...
..iIIHIIiiiiiiiiIiiiIIH...
.iiiHiiiiiHiiHHHHiiiIIHIi.
..IiHiiiiiiiHHIIiHiiIiiHI.
..iiIiiiiiiiiIIIiHHiiiIHI.
.IiiIIIIiiiiiIiiiHHHHiiiii
.HiiiIIIiIIiiiiHHHHHHHiIii
iHiiiiIiIIiiIIHHhIZZZHHiHi
HiiHiiiiiiiIIIHiZSSSSZHHHI
HiHHiiiiiiHiiHizSLLLLshhi.
HiHiiiiiiHHHHHZSLLLLLLH...
HHHiHiiiiiiHHzSSSSSSLLi...
HHHHHiHHiiHHiSLiHHHHsSi...
.HHHHHHHHHhhiSIHHHHHhSi...
.HHHHHHHhhhHsSZsszzZILi...
.HHHHHHZkihHsSSSIiiIsLI...
.HHHHHiSLZHHsSSSZwHiLLI...
..hHHHILzSiHSLLSLwHhLLI...
..hhhHILzzZISLLLLwiILLSs..
...hhhiSSLzZsLLLLLsSLLLss.
...hhHHISSzZZLLLLLLLLLSzZ.
....hHHHHZZZzzLLLSzzzzI...
.....HHHIzzZZzzLszzSSSI...
.......HZssZZZZzzSLsssI...
........IsssZZZZZsSSLIz...
........IIzzZIZZZZzszZ....
.........IwIIIiIIIIIi.....
.........wwwwIIIi.........
.........BbcCCcBa.........
......a.CCCBbccb..........
......aBCCCCBBBBB.........
......acCCCccCBCcCa.......
......acCCCBBCCCcCa.......
.....aBCCCCBBCCCc.........
.....aBCCCBbBCCCc.........
.....aBCCCBbBCCCc.........
.....aBCCCBbBCCCcCa.......
.....aBCCccbbCCCcCa.......
.....abBcCCbbbcCBCa.......
......abCcBszzbcBCa.......
......QRRPSLSszRRRQ.......
......RQZSLLLsOoRRq.......
......QqZSLLLZOQRQ........
......RqOsLLLZORQQ........
.......ooOZzzORRQq........
......RqqqQQQRRRQq........
.....RqQQqQQQRRRRQ........
....RqQQQqqQQRRRRRq.......
....qqQQQQqqQRRRRRq.......
..RooqQQQQqqQQRRRRq.......
..RooooQQQQqqQQRRRq.......
..RoooooqRR.qQQQRRq.......
...QooooooO.QQQQQqooq.....
....qoooooO.RqqqqOOPzo....
.....qooooO..ooooOOOOo....
......ooooO..ooooooOoo....
.............qqqqoooo.....
""".split()

VUE_PROFIL_AV = """
.........hhhhHHH...ihi....
......HHHiiIIiiiHH.IIiI...
.....HHiiiIIHiiiIiHHIiHI..
..IiihIIiIIHiHHiiIiiIIiI..
.iHHHHIiiiiiiiHHHiIIIIHii.
...HiiiiiiiiiiiIIHiIIiHHH.
..HiiIiiIiiiiIIIIHHiHiiHH.
.IHiiIIIIiiiiiIiHHHHHiiiii
.HHiIIIIIIiiHiiHHHHHHHiiiH
iHiiiiIIIIiHiIiHHIkZZHiHHH
iHiiHiiiiiiiIIiHzSSSLZHHHi
iiiiiiiiiiiiiHHZSLLLLSIHi.
iiHHiiiiiHHHHhISLLLLLLZI..
iHHiHHiiHiiHHIsLSSSSLLZ...
iHHHHHiHiiHHHsSsiHHHzSZ...
.HHHHHHHHHhHisSHiiHHHsZ...
.iHHHHHHHHhhZSSZsszzIsZ...
.iHHHHHIZZhhZSSSIiiizSZ...
.HhHHHHsSSihzSSSISIHSLZ...
..HHHHHssSZHzLLLswIhLLzS..
..HhHHHSSzsZsLLLLwIkLLsz..
...HHHHsSSSZsLLLLLSsLLLSZ.
....HHHisSSZzSLLLLLLLLLsI.
....IHHHHiZZzzSLLSzzzzZs..
.....IHHissZzzzSSZssSSI...
.......HisSzZZZZZSSsszI...
........ZzssZZZZZsSLLZZ...
.........IzZzZZZZZzzsI....
.........IwwIIIIIkIkZ.....
.........wwwwIIIII........
........BBBccCCBZa........
........cCCBBcCBB.........
.....a.CCCCCcbcBcB........
.....acCCCCCCCbCcC........
....acCCCCCBCCCCcCba......
....aCCCCCbbcCCCcCb.......
.....CCCCBbBcCCCcCbb......
...acCCCcabcCCCCcCbbB.a...
...acBBBbaBcCCCCccbbcazz..
...aCCCcabBcCCCCcCbbbZzSZ.
...abbBBabBBBcCCccbaPSSLZ.
..PSLLLsabBBBBcCccbaSszsZ.
..OLLLLSOoRRRRRRRRROZSSZS.
..OLLLLSOooooOOORR...OO...
...zLLLZOQQQRRORRQ........
...ZsssOqQQQRRRRRQR.......
....ss.qqQQQRRRRRRQ.......
.......qqqQQQRRRRRRq......
......qQQQqqQQRRRRRq......
.....RQQQQQqqQQRRRRRq.....
....qqQQQQQQRQQQRRRRq.....
...QqQQQQQQQ..RQQRRRRq....
..qooqqQQQR....QqQRRQqoooo
..qoooqqqQ.....RqQQQqOOPPo
..qoOoooq.......qQQQoOOOOo
...ooOOOOo.......qooOOOoo.
....ooOOOOq......Qoooooo..
.....oooooq......Rqoooo...
......RRRRR.......Rqq.....
""".split()



# ======================= OUTILS =======================
CEINTURE_EN_PANTALON = {"o": "q", "O": "Q", "P": "R"}

# ======================= RETOUCHES : CHEMISE -> PULL OCRE =======================
def face():
    g = grille(VUE_FACE)
    ecrit(g, 6, 31, "abBcBcBcBcBcBa")        # col rond côtelé à la place du col de chemise
    ecrit(g, 11, 32, "cCCc")                  # plus d'encolure en V
    ecrit(g, 12, 33, "CCCc")
    remplace(g, 6, 32, 19, 34, {"b": "c", "B": "C", "a": "c"})   # plis du col de chemise
    ecrit(g, 5, 43, "cCCCCCCCCCCCCCCc")       # bas du pull par-dessus la ceinture
    ecrit(g, 5, 44, "BcBcBcBcBcBcBcBc")       # bord côte
    ecrit(g, 5, 45, "abababababababab")
    ecrit(g, 5, 46, "qQQQQQRRRRQQQQQq")
    ecrit(g, 0, 42, "abBba")                  # poignets
    ecrit(g, 21, 42, "abBba")
    for x, y in ((0, 44), (0, 45), (25, 43), (25, 44), (21, 46)):
        g[y][x] = "k"
    return g


def dos():
    g = grille(VUE_DOS)
    ecrit(g, 7, 30, "abBcBcBcBcBcBa")         # col
    ecrit(g, 20, 30, "_._")
    ecrit(g, 5, 43, "cCCCCCCCCCCCCCCc")
    ecrit(g, 5, 44, "BcBcBcBcBcBcBcBc")
    ecrit(g, 5, 45, "abababababababab")
    ecrit(g, 5, 46, "qQQQQQRRRRQQQQQq")
    ecrit(g, 0, 42, "abBba")
    ecrit(g, 21, 42, "abBba")
    for x, y in ((0, 44), (0, 45), (25, 43), (25, 44), (25, 45), (4, 46)):
        g[y][x] = "k"
    return g


def profil_haut(src):
    """Col et bas du pull communs aux deux vues de profil."""
    g = grille(src)
    remplace(g, 8, 26, 20, 28, {"w": "s"})    # pointe du col de chemise -> cou
    ecrit(g, 9, 29, "abBcBcBa")               # col rond
    return g


def profil_arr():
    g = profil_haut(VUE_PROFIL_ARR)
    ecrit(g, 9, 28, "_s")
    ecrit(g, 6, 42, "aBc")                    # bord côte du pull, de part et d'autre de la main
    ecrit(g, 15, 42, "BcBa")
    remplace(g, 5, 43, 19, 46, CEINTURE_EN_PANTALON)
    g[42][9] = "k"
    efface(g, 0, 58, 25, 58)
    return g


def profil_av():
    g = profil_haut(VUE_PROFIL_AV)
    haut_commun(g, profil_haut(VUE_PROFIL_ARR), 27)   # même tête (nez) que les autres frames
    ecrit(g, 8, 42, "aBcBcBcBcBca")
    ecrit(g, 8, 43, "qQQQQQQQRR")
    remplace(g, 7, 44, 19, 46, CEINTURE_EN_PANTALON)
    efface(g, 0, 58, 25, 58)
    efface(g, 18, 43, 20, 43)
    return g


# jambes jointes de profil (regard à droite), lignes 47 à 58
JAMBES_PROFIL = [
    ".......qqQQQRRRRQq",
    ".......qQQQQRRRRRq",
    ".......qQQQQRRRRRq",
    "........qQQQRRRRq.",
    "........qQQQRRRRq.",
    "........qQQQRRRRq.",
    "........qQQQRRRRq.",
    "........qQQQRRRRq.",
    "........qqQQQRRRq.",
    ".......qoooOOOOPPo",
    ".......ooOOOOOPPPPo",
    "........oooooooooo",
]


def profil_neutre():
    g = profil_arr()
    efface(g, 0, 47, 25, 58)
    colle(g, JAMBES_PROFIL, 0, 47)
    return g



# ======================= MARCHE =======================
def pas_face(base, cote):
    """Vue de face/dos : une jambe levée de 2 px, le bras opposé descend de 1 px."""
    g = [r[:] for r in base]
    if cote == "A":
        decale(g, 13, 49, 25, 59, -2)          # jambe droite (écran) levée
        decale(g, 0, 43, 4, 47, 1, vide=False)  # main gauche (écran) en avant
    else:
        decale(g, 0, 49, 12, 59, -2)
        decale(g, 21, 43, 25, 47, 1, vide=False)
    return g


def marche():
    f, d = face(), dos()
    return {
        "bas": [f, pas_face(f, "A"), pas_face(f, "B")],
        "haut": [d, pas_face(d, "A"), pas_face(d, "B")],
        "droite": [profil_neutre(), profil_arr(), profil_av()],
    }



# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
def tend_profil(etape):
    g = profil_neutre()
    # la main pendante disparaît : on remet pull / bord côte / pantalon derrière
    for y, fond in ((41, "C"), (42, "c"), (43, "Q"), (44, "Q"), (45, "Q"), (46, "Q")):
        for x in range(7, 15):
            if g[y][x] in "kZzsSLP":
                g[y][x] = fond
    if etape == 1:
        colle(g, BRAS_PROFIL_1, 9, 32)
        main = (17, 42)
    else:
        colle(g, BRAS_PROFIL_2, 10, 32)
        main = (28, 35)
    return g, main, 0


def tend_face(etape):
    g = face()
    efface(g, 0, 33, 4, 47)
    for y in range(36, 43):
        g[y][5] = "a"
    if etape == 1:
        colle(g, BRAS_FACE_1, 0, 35)
        main = (4, 46)
    else:
        colle(g, BRAS_FACE_2, 0, 35)
        main = (5, 49)
    return g, main, 0


def tend_dos(etape):
    g = dos()
    efface(g, 21, 36, 25, 47)
    for y in range(36, 43):
        g[y][20] = "a"
    if etape == 1:
        colle(g, BRAS_DOS_1, 17, 27)
        main = (25, 28)
    else:
        colle(g, BRAS_DOS_2, 19, 23)
        main = (23, 24)
    return g, main, 0



if __name__ == "__main__":
    construit("collegue02", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

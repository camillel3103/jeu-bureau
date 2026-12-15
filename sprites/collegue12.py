"""Collègue n°12 : Guillaume (ingénieur structure), version détaillée : « le mage glacé ».

Il fait froid dans son bureau : chapeau pointu et longue robe bleu glacier à flocons, liserés blancs,
cheveux blancs, lunettes rondes, chaussures brunes. Bâton = attente de fer à béton (crosse en haut,
retour en pied), crénelé comme une barre HA.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 6,1), k-means par matière.
Le bâton n'est pas extrait : il est redessiné par gabarit (`baton()`), à la même forme sur toutes les
vues et toutes les poses (marche, bras tendu), derrière la main qui le tient.
Les deux profils de la référence marchent (en miroir) : celui regardant à droite sert de base.
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
import perso48
from perso48 import (W, grille, copie, colle, remplace, efface, decale, construit, marge_gauche)

# lettre -> (couleur, matière)
PAL = {
    # chapeau et robe bleu glacier (C : ton principal, D : reflet)
    "a": ((50, 67, 94), "haut"), "b": ((67, 89, 117), "haut"), "B": ((80, 114, 147), "haut"),
    "c": ((103, 140, 169), "haut"), "C": ((110, 168, 199), "haut"), "D": ((156, 201, 223), "haut"),
    # liserés, bande du chapeau, flocons (blanc bleuté)
    "e": ((151, 165, 179), "haut"), "E": ((187, 206, 219), "haut"), "F": ((217, 235, 243), "haut"),
    # cheveux blancs ; h, H : montures de lunettes et ombres
    "h": ((75, 72, 88), "hair"), "H": ((108, 94, 102), "hair"), "i": ((134, 129, 139), "hair"),
    "I": ((176, 171, 177), "hair"), "m": ((195, 197, 203), "hair"), "n": ((231, 233, 237), "hair"),
    # peau
    "k": ((122, 87, 86), "skin"), "Z": ((150, 109, 105), "skin"), "z": ((172, 130, 125), "skin"),
    "s": ((200, 140, 129), "skin"), "S": ((205, 161, 152), "skin"), "T": ((231, 172, 158), "skin"),
    "L": ((239, 188, 173), "skin"),
    # chaussures brunes
    "o": ((64, 55, 61), "shoe"), "O": ((79, 69, 73), "shoe"), "P": ((110, 86, 80), "shoe"),
    # bâton (acier) : u clair, U moyen, V crénelure
    "u": ((150, 156, 168), "baton"), "U": ((104, 110, 124), "baton"), "V": ((70, 74, 88), "baton"),
}
CONTOUR = {"hair": (58, 56, 70), "haut": (34, 46, 72), "skin": (100, 62, 58), "shoe": (34, 26, 28),
           "baton": (30, 32, 40)}
SOMBRES = set("ahoO")
ISOLES = set("hHiImn")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "..........................bb................",
    "........................BcDDcb..............",
    ".......................BDDCCCCBB............",
    ".....................BCDDCCCCcCcBB..........",
    ".....................CDDCCCCCccccb..........",
    "....................bDDCDCCCCBbBcBB.........",
    "...................bCDCDDCCCCBbbBcb.........",
    "...................BDCCDCCCCCcBaabBb........",
    "..................bCDCCCccCCCCBaeBab........",
    ".................ccDCCcBDcccCCCb............",
    ".................bCCCcDCDcDCcCCcb...........",
    "................BBCcBBCFFFDBBBBBa...........",
    "................bBeEECcDDFDcDEeBa...........",
    ".................EFFFcDDDCDcDFEEeb..........",
    "...............bEEEDCBBBDcBBcCCeeB..........",
    "...............bBccCCCCCccCCCccbBbB.........",
    ".............BbCCCCDDDDDDDDDDDDCccbb........",
    "...........cBcCCDDDDCcccccccCDDDDCCcBb......",
    ".........BBcDDCCcihhhHHkkHHHHhhHcCDDDCbb....",
    "........bCDcBaahhHZzzsssssssszZHHhabBCCCBb..",
    "........bBaaaaaIZsSzzsTTTTLSzzssZIbaaaabccb.",
    "........aaaaaaamzSzkkHSLLLLZZkzSzmHaaaaaabBb",
    ".........bbbbbhiZskHiiHLLLZZzZhzzihaaabbBbb.",
    ".........babbaHkkkzIHiiHZiHIHiIHkkZhabbbbB..",
    "............hhZZZHmIhHIkzZiihinHZkzhaaa.....",
    ".............iZZzzSLImzZTSkmiLLksZz.........",
    "..............izZTkSSSkSLTZZLSZSskz.........",
    "...............ikTSzzZSsTSszZZZTZk..........",
    "................kSLLLLSzzZsTTTTTk...........",
    "................iSLLLSSTTTTSLTTSk...........",
    "................iZSTTSSzssSTSTSZ............",
    "...............iiHiSTTTTTTLLTSZh............",
    "...............iImhHSTLLLLLTSHhmm...........",
    "................mmmhhiSLLLSZhhImmn..........",
    "................nmmehhhHzHhhhImmnnmh........",
    ".............aaBInnmIbbBIHBbmmmnmcba........",
    "............aBcBbcEFECbBbbbeEEEcbbBBB.......",
    "............bcCcBBbBcBbbBbbcBBbbBBCCb.......",
    "......ZSSzZEecCcBCCBbeeBcceEbcCCcBCCcB......",
    "......ZTSZsEeCCbBCDCBbbbaabbBCDDcacCCb......",
    "......ZTTSsEeCcbcDDDCCEbcbecCDDDcacCCBc.....",
    "......ZSsZzeECcbcDDDCDEbCBCEcDDDcaBCCCb.....",
    ".......ssz.e.CBbcCCCCEEbCBcEcCCCCbbccc......",
    ".............CbbCCCCCEeBDcBFCCCCCbabcF......",
    ".............cabCCCCCFcBDcbECCCCCBaeEF......",
    ".............baBCCCCCFabaaaECCCCCBaeEeb.....",
    ".............cbcCCCCCFaBBBbEDCCCCcacBcS.....",
    ".............EacCCCCDFaaaaaeECCCCcbaSTS.....",
    ".............ebCCCCCDEbeeeBeECCCCCbazTb.....",
    ".............bBCCDCCDEbEFEBeECCDCCBabb......",
    ".............bcCDDDCEebEFEccECDDDCca........",
    ".............acDDDCCEBeEFEecEDDDDDCa........",
    ".............ccCDDCDEBeEFFEceECDDCcba.......",
    ".............CCCCCCEEBEFFFECeFCDDCCca.......",
    ".............BEDCCCEEcEFFFEeeFCCCDDca.......",
    ".............bbEFFFFccEFFFEeBFFFFEBB........",
    ".............ecabeEEBcEFFFEebeeecb..........",
    ".............eeaooooaaceEEeaaaooooB.........",
    ".............ebOPPPOOaabbbaaoOPPPPOe........",
    "...............OPPPPoaceeeeBooPPPPO.........",
    "................OOOO.eeeeeeeebOOOO..........",
]
VUE_DOS = [
    ".........................................",
    "............BcCCcB.......................",
    "...........BCDDDDDCB.....................",
    "..........BDDCCCCCDDb....................",
    ".........bCDCCCCCCCDDB...................",
    "........bCDCCCCcCCCCCDb..................",
    "........BDCCcBBCCCCCCDB..................",
    ".......BDCcBbBBcccCCCDCB.................",
    "......BccbaabbbbBCCCCCDB.................",
    "......abaceaBBBBCCCCCCDDB................",
    "..........BbBBBBcCCCCDDDc................",
    "..........aBBBccCCCCCDDDDB...............",
    "..........bBBCDCCCCCCCDDDB...............",
    ".........abBBcCCCCCCCCCCCBB..............",
    ".....ebaacBBBcCCCCCCCCcBcDcbb............",
    "...cabBBbDDcBBBCCCCCcBBCEECBCcB..........",
    "..bbBBBBbCDEDDccccccceFFEDcBCCCCc........",
    ".bBBBBBBBbCDDEEFFFFFFFFEEcbcCCCCC........",
    "bBBBBBBBBBbBCEEFFFFFFFECBBcCCCCCC........",
    "bcBBBBBBBBcBBBcCCCCeCcBBcCCCCCCCC........",
    "BccBBBBBcCCCCCcccccccCCCCCCCCCCCDDc......",
    ".bcCCcCCCCCCCCCCCCCCCCCCCCCCCCCDDb.......",
    "...bcCCCCCCCCCCCCCCCCCCCCCCDDDDBa........",
    "....cbBCDDDDCCCCCCCCCCCDDDDDcBb..........",
    ".......ahBbcCDDDDDDDDDCCBHhhB............",
    ".........HHhbabbbbbbbaahhHHH.............",
    "........zHIIiiiiiiiiiiiIIzZZ.............",
    ".........kImmmIIIIIIIIImIZkI.............",
    ".........HimmmmnnnnnnmmmIHI..............",
    "..........HimmmmmnnmmmIIkHn..............",
    "...........hiISSSLSSSSIHhmn..............",
    "...........ihHkZZZZZkHhhiii..............",
    "..........eEIhhhHHHHhhiEDmmi.............",
    ".......bEFEeEECBBBBBcEEeCFF.c............",
    ".......abEFEeEFFFFFFFFeeFFCab............",
    "......BBbbEFDeEFFFFFEeeFFeaBBbc..........",
    "......bCcbBDFDDeeeeeEFFFebBcCbb.eZSz.....",
    ".....bcCcBbBDFFFFFFFFFEcbBcCCCbDeSLs.....",
    ".....bCCcBBbBCEFFFFFFEBbBccCCCBCeSTs.....",
    "....bCCCBBCcBbBcEEEecbbBcCBCCCCckZsz.....",
    "....bCCCBBCCcBBabbbbbbBCCcBcCCCcDkk......",
    "...bcCCBbBCCCCcBBBBBBcCCCcabcCccD........",
    "...BcccBaBCCCCCCcDCCCCCCCcabBBBcc........",
    "...EDcBbacCCCCCCCDDCCCCCCcbabBBCB........",
    "....FEBabCCCCDDDCDCCDDCCCCBaabBcb........",
    "...bEEDaBCCCCDDDDDDDDDCCCCBbcbaa.........",
    "...bBeeaBCCCCCCDDFDDCCCCCCBaC............",
    "...ZSzaaBCCCCCDDDEDDCCCCCCcac............",
    "...ZssbaBCCCCDDDDDCDDDCCCCcbB............",
    "....bbaBCCCCCDDDCDCCDDCCCCccb............",
    "......bcCCCCCCCCCDDCCCCCCCcCa.c..........",
    "......aCCCDDCCCCCDCCCCCDDDCCbcc..........",
    "......BcCDDDDCCCCDCCCCCDDDCCbBB..........",
    ".....BCcCCDDCCCCDDDCCCDDDDCBcbB..........",
    "......DDCCCCCCCDDFDDDCCCDCcCDbB..........",
    "......bEDDCDCCCCDFDDCCCCCDDDBBB..........",
    ".......aeEFFDDCCDDCCCCDDFFCbb............",
    ".......caaBEFFFEEEDDDFEEeaabe............",
    "......eeoOOobeEEEEEEEEbaoOobe............",
    "........BOPPOoaaaaaaaaoOOOO..............",
    "..........OOOOBeeeeeebaOOb...............",
]
VUE_PROFIL = [
    "........................................",
    "........BbbBB...........................",
    ".......BCDDDDcB.........................",
    ".....BBCCCCCCDDBB.......................",
    "....bcCCCCCCCCCDCb......................",
    "...BCCCcBcCCCCCCDDB.....................",
    "...cCCcBBcCCCCCCCDDBc...................",
    "..bCCBBBBccCCCCCCCCCcc..................",
    ".cBcBbabbBcCDCCCCCCBCe..................",
    ".bcbb..aaBcDDDCCCCCcDF..................",
    ".bbc....bBcDDDCCCCcCCFFB................",
    ".......cbBBCDCCcBBccBDDDB...............",
    ".......bBBBcCccCEFFFCccDcBBc............",
    ".......aBBBBceFFFFFFEcBBBCCCBbbbbc......",
    ".......abbceEFFFEeBbBCCCCCDDDDDDDDb.....",
    ".......bceEEEEecBBCCCCCCCDDDcBbbbbb.....",
    ".......BeeeCBbBcCCCCCCDDCBbaaabbbb......",
    ".......BCcbbBCCCCCCDDCHhhhaabbba........",
    "......abbbBcCCCCCDDihhZsSzhbbba.........",
    ".....abBBBCCCCDDCihHzszsTShaa...........",
    "...bbBBBBcCCDDBbiHzszkZZSTHi............",
    "..bBBBBcCCcBHhimmzSLLzHHhSH.............",
    "BbBBBBbbbabHhziiiZzzzZmHIHh.............",
    "BBBBbaaabcIiZZszkZZZZhIhIHh.............",
    "baaaaaaacIIiZsZTTLLLLZIHIzz.............",
    ".........mmIZssTLLLLLzImZSLZ............",
    "..........nmzZsTLLLLLLzZsLLz............",
    "..........mmmkZsTLLLLLLLLsZz............",
    "...........mikssTLLLLTssLsz.............",
    "............hzsssTLLTssszZ..............",
    "..........HHHHkZssTLTTLLSk..............",
    ".........eEEEEEcBZsSTLLLZ...............",
    ".......beeceeFFFFebceecb................",
    ".......bceEEFFFFFFFBaBa.................",
    ".......beEEeBbbbcCEFcba.................",
    ".......eEecabBccBbBcEBab................",
    "......beecaBBCCCCcBBBeB.................",
    "......beCabBBCCCCCcabbabb...............",
    ".......cbbBbbcCCCCCcCCCc.abz............",
    ".......babBBbBcCCCCCCCCcEbLLLSZ.........",
    "........aBBBbbBCCCCCCDcBEzLLLL..........",
    "........bBBBBbbBCCCCCCCcezTLLzz.........",
    ".......cbBBBBBbBBcCCcCcBabssTZ..........",
    ".......aBBBBcBBbBBBBcDEcaa..............",
    ".......aBBBBCcBBabBBcDDba...............",
    ".......bBBBcCCcBBbabBCCba...............",
    "......aBBBBcCCCcBBBbaBcba...............",
    "......bBBBBCCCCCCcBBcBaa................",
    ".....bBBBBcCCCCCCCCBDcBB................",
    ".....bBccBCCCCCCCCCcDcB.................",
    "....bBcCCCCCCCCDCDCCEbB.................",
    "...bcBBCCCCCCCDDDDDCEbB.................",
    "...BDCcccCCCCCCDEDCEeB..................",
    "...bcDCcBCCCCCDDDDCFBB..................",
    "....bBCDCDDCCCCDDCDFbb..................",
    ".....aaBeEFDDCCCCDFcB...................",
    ".....aooaBeEFFFFFFFba...................",
    ".....aOOOooaeeeeeeea....................",
    ".....coOPPPooabbbbbB....................",
    ".......OPPPPobeeeeec....................",
    "........OOOoaceeeee.....................",
]


# ======================= BÂTON (attente de fer à béton) =======================
# Gabarit unique : crosse en haut, fût crénelé (barre HA), retour en pied du même côté que la crosse.
PEAU = set("kZzsSTL")
CROSSE_G = [   # crosse ouverte vers la gauche ; fût en colonnes 5-6
    "..uuuu.",
    ".uUUUUu",
    "uU...uU",
    "uU...uU",
    "uU...uU",
    "VV...uU",
]
CROSSE_D = [   # ouverte vers la droite ; fût en colonnes 0-1
    ".uuuu..",
    "uUUUUu.",
    "uU...uU",
    "uU...uU",
    "uU...uU",
    "uU...VV",
]
PIED_G = ["uuuuU", "VUUUV"]   # fût en colonnes 3-4
PIED_D = ["uUuuu", "VUUUV"]   # fût en colonnes 0-1
# vue -> (colonne gauche du fût en haut, ligne du haut de la crosse, dernière ligne, côté, pente x/y)
BATON = {"face": (7, 15, 60, "G", 0), "dos": (33, 12, 60, "D", 0), "profil": (33, 20, 60, "D", -1 / 4)}


def baton(g, vue, devant=False, dx=0):
    """Dessine le bâton dans la grille. Derrière le corps (seulement sur le vide), ou devant
    (devant=True) sauf sur la peau (main qui le tient)."""
    x, haut, bas, cote, pente = BATON[vue]
    x += dx
    pix = {}
    crosse = CROSSE_G if cote == "G" else CROSSE_D
    ox = x - 5 if cote == "G" else x
    for r, ligne in enumerate(crosse):
        for c, ch in enumerate(ligne):
            if ch != ".":
                pix[(ox + c, haut + r)] = ch
    fut = lambda y: x + round(pente * (y - haut - 6))
    for y in range(haut + 6, bas - 1):
        cren = (y - haut) % 3 == 0
        pix[(fut(y), y)] = "U" if cren else "u"
        pix[(fut(y) + 1, y)] = "V" if cren else "U"
    pied = PIED_G if cote == "G" else PIED_D
    px0 = fut(bas - 1) - (3 if cote == "G" else 0)
    for r, ligne in enumerate(pied):
        for c, ch in enumerate(ligne):
            pix[(px0 + c, bas - 1 + r)] = ch
    for (px, py), ch in pix.items():
        if 0 <= py < len(g) and 0 <= px < len(g[0]):
            if g[py][px] == "." or (devant and g[py][px] not in PEAU):
                g[py][px] = ch
    return g


# ======================= MARCHE =======================
LARGE_PROFIL = 40
# profil : pieds sous l'ourlet (lignes 57-60) ; debout = pieds joints, pas = pieds écartés
PIEDS_PROFIL = {
    "debout": (9, ["aoOOOOOOOo...",
                   "oOPPPPPPPOOo.",
                   "oPPPPPPPPPPOo",
                   ".oooooooooooo"]),
    "A": (4, ["aoOOOo.eeeeeaoOOOo...",
              "oOPPPOOoeeeeoOPPPOOo.",
              "oPPPPPPOo...oPPPPPPOo",
              ".oooooooo....oooooooo"]),
}


def profil(pose):
    g = grille(VUE_PROFIL, LARGE_PROFIL)
    efface(g, 0, 57, LARGE_PROFIL - 1, 60)
    x0, lignes = PIEDS_PROFIL["debout" if pose == "debout" else "A"]
    for y, ligne in enumerate(lignes):
        for x, ch in enumerate(ligne):
            if ch != ".":
                g[57 + y][x0 + x] = ch
    if pose == "B":   # l'autre jambe devant : ombrage des chaussures inversé
        remplace(g, 0, 57, 12, 60, {"O": "o", "P": "O"})
        remplace(g, 13, 57, LARGE_PROFIL - 1, 60, {"O": "P", "o": "O"})
    return g


def pied_leve(g, x0, x1):
    """Pied qui se lève sous la robe : la chaussure remonte d'un pixel, l'ourlet reste devant."""
    decale(g, x0, 58, x1, 60, -1)


def pas(base, vue, cote, pieds, bras):
    g = copie(base)
    pied_leve(g, *pieds[0 if cote == "A" else 1])
    if cote == "A":
        decale(g, bras[0], bras[1], bras[2], bras[3], 1, vide=False)
    return baton(g, vue)


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    pf = dict(pieds=((13, 21), (28, 36)), bras=(35, 35, 39, 50))
    pd = dict(pieds=((6, 14), (22, 29)), bras=(1, 36, 7, 50))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [baton(copie(f), "face"), pas(f, "face", "A", **pf), pas(f, "face", "B", **pf)],
        "haut": [baton(copie(d), "dos"), pas(d, "dos", "A", **pd), pas(d, "dos", "B", **pd)],
        "droite": [(baton(profil(p), "profil", True), ox) for p in ("debout", "A", "B")],
    }


# ======================= TENDRE LE BRAS =======================
# La main qui tient le bâton ne bouge pas : c'est l'autre bras qui se tend (motifs partagés,
# retournés en miroir de face et de dos, où le bras libre est de l'autre côté que d'habitude).
def miroir_motif(nom):
    m = getattr(perso48, nom)
    w = max(len(r) for r in m)
    dx, dy = perso48.MAIN_MOTIF[nom]
    return [r.ljust(w, ".")[::-1] for r in m], (w - 1 - dx, dy)


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 35, 36, 38, 50)
    for y in range(37, 50):
        g[y][34] = "a"
    motif, (dx, dy) = miroir_motif("BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2")
    x = 39 - len(motif[0])
    colle(g, motif, x, 35)
    return baton(g, "face"), (x + dx, 35 + dy), 0


def tend_dos(etape):
    g = baton(grille(VUE_DOS), "dos")
    efface(g, 0, 37, 6, 50)
    for y in range(38, 50):
        g[y][7] = "a"
    m = 4
    g = marge_gauche(g, m)
    motif, (dx, dy) = miroir_motif("BRAS_DOS_1" if etape == 1 else "BRAS_DOS_2")
    x, y = 7 + m - (len(motif[0]) - 1), 40 - len(motif)
    colle(g, motif, x, y)
    return g, (x + dx, y + dy), m


def tend_profil(etape):
    g = profil("debout")
    main = perso48.pose_bras(g, "BRAS_PROFIL_2", 12, 33, 0 if etape == 1 else 5)
    return baton(g, "profil", True), main, 0, (W - LARGE_PROFIL) // 2


if __name__ == "__main__":
    construit("collegue12", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

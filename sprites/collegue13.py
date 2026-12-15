"""Collègue n°13 : Michel (projeteur), version détaillée.

Cheveux courts gris-brun, barbe grise fournie, t-shirt noir à manches courtes, jean foncé, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 5,7), k-means par matière.
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
De dos, les pieds ne sont pas au même niveau : la jambe droite est refaite en miroir de la gauche.
Bras tendu : motifs partagés, avant-bras repassé en peau (manches courtes).
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
import perso48
from perso48 import (front_propre, W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux et barbe gris-brun
    "h": ((59, 50, 45), "hair"), "H": ((76, 64, 58), "hair"), "i": ((85, 75, 69), "hair"),
    "I": ((98, 88, 81), "hair"), "m": ((110, 102, 94), "hair"), "n": ((133, 126, 119), "hair"),
    "K": ((167, 159, 153), "hair"),
    # t-shirt noir (C : ton principal, D : reflet)
    "a": ((30, 29, 32), "haut"), "b": ((38, 37, 40), "haut"), "B": ((46, 44, 47), "haut"),
    "c": ((56, 54, 58), "haut"), "C": ((67, 67, 72), "haut"), "D": ((92, 92, 99), "haut"),
    # peau
    "k": ((101, 69, 57), "skin"), "Z": ((128, 95, 79), "skin"), "z": ((152, 114, 96), "skin"),
    "s": ((178, 134, 111), "skin"), "S": ((204, 156, 129), "skin"), "T": ((225, 178, 147), "skin"),
    "L": ((246, 198, 161), "skin"),
    # jean foncé
    "q": ((32, 34, 44), "pant"), "Q": ((46, 50, 64), "pant"), "R": ((68, 74, 92), "pant"),
    # chaussures marron
    "o": ((58, 42, 34), "shoe"), "O": ((84, 62, 48), "shoe"), "P": ((118, 88, 66), "shoe"),
}
CONTOUR = {"hair": (40, 34, 30), "haut": (18, 18, 20), "pant": (16, 17, 24), "skin": (96, 60, 48),
           "shoe": (30, 22, 18)}
SOMBRES = set("hHabBqQoO")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "...........hhhhhhhhhh............",
    "........iiHIIIIIIIIIIHHHi........",
    ".......iiimmmmInmImmIiiHH........",
    "......himmnnKnmmnmmnImIiHh.......",
    ".....hiImKmmnKnmnnmmImmiiih......",
    "....ihimmmIIImKnInnIiIIiIiHI.....",
    "....hiiiHHIiHInmimmiHHiHiIIH.....",
    "....hIIHZZZZkHiiHiiiZZZZIIIH.....",
    "....hnIhzSTszkkkkkkZSTTSkini.....",
    "....HnIsSLLTTTTTTTTTLLLTSZni.....",
    "....HmISTLLLLLLLLLLLLLLLTZmi.....",
    "....HIZSTLLLLLLLLLLLLLLLTZIH.....",
    "....hhZSTLLLLLLLLLLLLLLLTZHH.....",
    "....hhZSSTTTLLLLLLLLLLLTTzHH.....",
    "....khzzhhhHZSTLLTSzkkkkZsHh.....",
    "...zzkzskkiHHkTLLTZkHHkZZzHZz....",
    "..ZsLkzskkHhHkTLLTZhhhhkzsHSTk...",
    "..ZsSksTsKIhZTLLLLTzhhKTSSksSk...",
    "..ZssksTTLIHzLLLLLLshHLLSSkzskT..",
    "..kssksLLLTTTLLLLLLTTTLLTSHzsk...",
    "...szksTLLLLLLTLLTLLLLLLLSHzsT...",
    "....khZSLLLLLTssssTLLLLLTsHkz....",
    ".....hksLLLLTsZZZZsTLLLLSZh......",
    ".....hizSTTsZzzzzzzZsTLTsZh......",
    ".....hiizSsZZZZZZZzZZsTsZih......",
    ".....iHiIzzzTTSSSTTTsmzzihH......",
    ".......HiIIzSSszzsSTsmmihH.......",
    ".......iHHImsSzZZzsSsmiHh........",
    ".......HhhHImmIIImmmmIHhh........",
    ".....hhhhhhHIIIIImmmiHhhhhh......",
    "....BCCCCcaBcBBBBBcCcBBCCCCcC....",
    "...BcCCCCCcackkkkkkcBcCCCCCcBC...",
    "..BcCCCCCCCcCssssssCBcCCCCCCcBC..",
    "..BCCCCCCCCCCcccccccCCCCCCCCccc..",
    "..BCCCcCCCCCCccccccCCCCCCccCCcc..",
    "cccCCCBBCCCCCCCCCCCCCCCCcBcCCcBc.",
    "BBBBcBaBCCCCCCCCCCCCCCCCBaBBBBBB.",
    "kZzkBaaBCCCCCCCCCCCCCCCCBaaaczzk.",
    "ksTskcaBCCCCCCCCCCCCCCCCcackZTSZ.",
    "cSLLSZacCCCCCCCCCCCCCCCCCaZSTLLZs",
    "kTLLskaBCCCCCCCCCCCCCCCCCBksLLLZs",
    "kTLLscaBCCCCCCCCCCCCCCCCCBczLLLZ.",
    "kTLLskaBcCCCCCCCCCCCCCCCcBksLLLZ.",
    "kTLLLSaBBcCCCCCCCCCCCCCccBsLLLLZ.",
    "kTLsSSaaBBcCCCCCCCCCCccBBasTsTLZ.",
    "kSTszzaaaaBcccccccccccBaaaZsZTTZ.",
    ".ZSSzkaaBBaaaaaaaaaaaaaBBacZSSZs.",
    ".TkkkCaBcccBcccccccccBBBBaBckcz..",
    "......QQRRRRRRRRRRRRRRRRQq.......",
    "......QQRRRRRQQqqqqQRRRRQq.......",
    "......qQRRRRRQqooqqQRRRRqq.......",
    "......qQQRRRRQq..qqQRRRQqq.......",
    "......qqqQRQQQq..qqQQRQqqq.......",
    "......qqqqqQQqq..qqqqqqqqq.......",
    "......Qooqqqqqq..qqqqqqQoo.......",
    ".....OOPOOoooqq..qqoooOOPPOq.....",
    "....qoPPOOOoooo..ooooOOOPPOQ.....",
    "....ooOOOooooo.....ooOOOOOoo.....",
    "......ooooooo.......ooooooo......",
]
VUE_DOS = [
    "...........hhhhhhhhhhi..........",
    ".........IiiIIIImmmmmIiiI.......",
    ".......ihHHIIiIImmmmmIiHH.......",
    "......ihiiHIHiIImmIIIIIiih......",
    ".....HHiIiiiiHiIiiIIIIIIiih.....",
    ".....iiIIIIHHHIIIIIIIIIIIIHI....",
    "....hIImmIiiHiiiIIIIIIIIIIIH....",
    "....HmnmIIIIiiIiIIIIIIIImmmH....",
    "....HnKmIIIIIIIIIIIIIIIImnni....",
    "....HnnnmIIIIIIIIIIIIIIImmni....",
    "....HmInnIIIIIIIIIIIIIInKmIH....",
    "....hIImmInIImIIImIInmnmmmIH....",
    "....hIIIImnmmmImmnmnnmnIIIIh....",
    "....hIIIImIInIImmIInmIIIIIIh....",
    "....hiIIIIIIIIImmIIIIIIIIIih....",
    "...SZHHIIIIIIIIIIIIIIIIIIihkzs..",
    "..kTSHHiiIIIIIIIIIIIIIIiiihzTk..",
    "..kTsHHiHIIIIIIIIIIIIIIiiHhzSk..",
    "..kSskhHiHiIIIIIIIIIIiiIiHhzSk..",
    "..kSskHHHHiIiiIiiIiiiiHiiHhzSk..",
    "..nzZkhHHHHiiiIiiIiiHHHHHHkZzn..",
    "...ZkkkHHHHHHHHHHiHHHHHHHZkkZ...",
    ".....hZZHHHHHHHHHHHHHHHHkZh.....",
    ".....hzskHHHHHHHHHHHHHHHzzh.....",
    ".....hZsskHHHHHHHHHHHHHzskh.....",
    "......HkzSzHkkkkkkHHkkszZhi.....",
    ".......HZsszsSzZZZsSszsZZi......",
    "........kkZsTLTTTTLTSZkk........",
    "........hhhZSTTTTTTSzhhhH.......",
    ".....BBBcccBccccBBBBBBcccBBC....",
    "....aBCCCCCccccccBBccCCCCCCCC...",
    "...BcCCCCCCCCCCCCCCCCCCCCCCCc...",
    "..BcCCCCCCCCCCCCCCCCCCCCCCCCCBC.",
    "..aCCCCCCCCCCCCCCCCCCCCCCCCCCaC.",
    "..cCCCccCCCCCCCCCCCCCCCCcCCCCBC.",
    "CBcCCccBCCCCCCCCCCCCCCCCccCCCcBB",
    "cBBcccBBCCCCCCCCCCCCCCCCcBccBBBB",
    "ksscBaaBCCCCCCCCCCCCCCCCcaaaCzzc",
    "kSTzZcaBCCCCCCCCCCCCCCCCcacZsTTk",
    "kSLLTZaBCCCCCCCCCCCCCCCCcaksLLLk",
    "kTLLSZaBCCCCCCCCCCCCCCCCcakzLLLk",
    "kTLLSkaBCCCCCCCCCCCCCCCCBakzLLLk",
    "kTLLSZaBcCCCCCCCCCCCCCCcBaZsLLTk",
    "kTLLTzaBccCCCCCCCCCCCCcBBaZsTLTk",
    "kTTssZaBBccCCCCCCCCCCBBaaakzzSTk",
    "kSTzsZaaaBBBccccccccBBaaaakzzSSk",
    ".kssskaaBaaaaaaaaaaaaaaBBaksssZ.",
    ".TkkccaacBBBBcccccccccBcBackkkS.",
    "......qqQQQQQQQQQQQQQRRQQq......",
    "......qqQQQQqqqqqqqQQRRRQq......",
    "......qqQQQQQQqooqQRRRRRQq......",
    ".......qQQQQQQq..qQRRRRRQq......",
    "......qqqQQQQQq..qQQQQQQq.......",
    "......ooqQQQQQq..qqqqqqqq.......",
    "......ooqqqqqqq..qoOOOOoq.......",
    ".......ooooooqo..qoooooooq......",
    "........ooooQo...oqqoooooQQ.....",
    ".........oooo.....QqQQQooQo.....",
    "..................oooooooo......",
]
VUE_PROFIL_PAS = [
    "........hhhhhhhhhhh..........",
    ".....HHHiIIIIIIIIInIHHHi.....",
    "....HHiiIIIIIIIInKKmHInni....",
    "...hhHiIIIIIImmImmnnnnKni....",
    "..HHiIIIIIIIImnnmnnnnKmnnIH..",
    ".IhiIIIIIIIIIImnImmImKImnIH..",
    ".IHIIIIIIIIIIImIiiiiIIImmiH..",
    ".iiIIIIIImmmnmmiHkkkHHIIHi...",
    "hiInmIImmKnInmiZsSSSsZHhH....",
    "hHmnmmKKnmnmIHZzSTTTTSSzZ....",
    "himIInmmnKnmmksSLLLLLLLTZz...",
    "hiIIImImKnKmmZSSLLLLLLLLzz...",
    "hiimmIImmmnnnzSTLLLLLLLLzz...",
    "hiiiIIIIImKKnzsLLLSSSTLLzz...",
    "hiiHIIiiiImnmZsTTskkkkzSzz...",
    "hHHHIiHHkZmnizTLTszZHkkzzz...",
    "hHHHHhZSSziiZSLLTSZHhhsTzz...",
    "hHHHHhzTZsZHZSLLLTSKIhSLzz...",
    "IHHHHhZTzSzHZSLLLLLKmkTLsz...",
    ".IhHHhZTTTsiZSLLLLLLSSTLLsZ..",
    ".IhHHHZSTTskZSLLLLLLLLLLLTk..",
    "..HhHHHZsTskIsTLLLLLLLTTTTk..",
    "...hHHHHkszHiZSTLLLLTsszkZS..",
    "....HHHksSziIZzSTLLTsZZZH....",
    "....iHHZSSziIIIZSTSzZkZZH....",
    ".....ikZSSsZiiIIIzmzzTLTH....",
    ".......HsSSskIIiImImSTSzH....",
    ".......hZSSsZiiImIImKszzH....",
    "......hhhhZsskHiIIImnmmii....",
    ".....BBCCcBkssZcCCCCCCCC.....",
    ".....BCCCCCCcczZkkccCCC......",
    "...CacCCCCCCCccsszkC.........",
    "...CBcCCCCCCccCcccBC.........",
    "...CBcccCCCCBcCCCCcBC........",
    "...CaBBcCCCCBcCCCCCcc........",
    "...CaaacCCCCBBcCCCCCcC.......",
    "...CaaaBBBBBBacCCCCCCB.......",
    "...CaaaaacZsTZcCCCCCCa.......",
    "...CaBaaczTLLsCCCCCCCa.......",
    "...CacBazSLLLLZcCCCCCa.......",
    "...CBccBZsLLLLSZccCCca.......",
    "...CBccBBZSLLLLSzZcCca.......",
    "...CBccccBZSLLLLLTkcca.......",
    "...CBcccccBZSLLLLLSBca.......",
    "....caBBBBaczSLLLLSBaa.......",
    "....CaaaaaaakzSTTSzaaa.......",
    "....CaBBBBBBBkzzzZcBBB.......",
    "....qqQQQRRRQQooooqQQQQ......",
    "....QQRRRRRRRQqqQQQQQQQ......",
    "...QQQRRRRRRRQqqQQQQQQQq.....",
    "..qQQRRRRRRRQoooQQQQQQQq.....",
    ".qqQRRRRRRRQo...QQQQQQQQQQQq.",
    "qooQQRRRRQoo....oqQQQQQQQOOOq",
    "qoooqQRRQQ.......QQQQQqoOOOOQ",
    "oooooqqqq........QQQqqoooooqo",
    ".oooooOOo........oqqoooooooo.",
    "..oooOPPPo........oooooooo...",
    "..ooooOOOq.........qqqqo.....",
    "...ooooooo.........oooo......",
]

# retouche de l'extraction : liseré clair (fond) le long du dos, profil
for y in range(31, 47):
    r = VUE_PROFIL_PAS[y]
    x = len(r) - len(r.lstrip("."))
    if r[x] == "C":
        VUE_PROFIL_PAS[y] = r[:x] + "." + r[x + 1:]


def jambe_miroir(rows):
    """Jambe droite (x 16..26, lignes 48+) = miroir de la gauche."""
    g = grille(rows)
    w = len(g[0])
    for y in range(48, len(g)):
        for x in range(16, 27):
            g[y][x] = g[y][w - 1 - x]
    return ["".join(r) for r in g]


VUE_DOS = jambe_miroir(VUE_DOS)
# bord avant du visage de profil (front, nez) : tons sombres et cheveux laissés par
# l'extraction -> peau claire ; le contour du rendu dessine seul le bord
VUE_PROFIL_PAS = ["".join(r) for r in front_propre(grille(VUE_PROFIL_PAS), 7, 21,
                                                    set("kZzhHiImnK"), set("sSTL"), "S", 3)]
# lisière front/cheveux : ombre brune de l'extraction éclaircie
VUE_PROFIL_PAS = [r[:12] + r[12:17].replace("k", "z").replace("Z", "s") + r[17:]
                  if 7 <= y <= 13 else r for y, r in enumerate(VUE_PROFIL_PAS)]


# ======================= MARCHE =======================
LARGE_PROFIL = 29   # toutes les vues de profil ont 29 colonnes : même origine


def pas_face(base, cote, bras_g, bras_d, jambe_g, jambe_d, jambes, bras):
    """Une jambe levée de 2 px, le bras opposé descend de 1 px (colonnes propres à la vue)."""
    g = copie(base)
    jambe, b = (jambe_d, bras_g) if cote == "A" else (jambe_g, bras_d)
    decale(g, jambe[0], jambes[0], jambe[1], jambes[1], -2)
    decale(g, b[0], bras[0], b[1], bras[1], 1, vide=False)
    return g


def profil_debout():
    """Haut de la vue en marche, jambes droites redessinées sous le t-shirt (x 5..19)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 47, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQQQqQRRRRQq"                 # jambe arrière sombre, jambe avant éclairée
    for y in range(47, 55):
        for i, c in enumerate(jambe):
            g[y][5 + i] = c
    for y, (x0, s) in zip(range(55, 59), ((5, "oOOOOOOOOOOPPPOo"), (5, "oOOOOOOOOOOOOPPOo"),
                                          (5, "oOOOOOOOOOOOOOOPO"), (6, "oooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 49, 14, len(g) - 1, {"Q": "q", "R": "Q", "O": "o", "P": "O"})
    remplace(g, 15, 49, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(26, 32), jambe_g=(6, 15), jambe_d=(16, 27), jambes=(48, 58), bras=(35, 47))
    cd = dict(cf, bras_d=(26, 31))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cd), pas_face(d, "B", **cd)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
PEAU_MANCHE = {"D": "L", "C": "T", "c": "S", "B": "s", "b": "z", "a": "k"}


def manche_courte(g, nom, x, y, garde, allonge=0):
    """Manches courtes : les tons de manche du motif hors de `garde(r, c)` deviennent peau (avant-bras nu)."""
    motif = perso48.bras_profil_tendu(allonge) if nom == "BRAS_PROFIL_2" else getattr(perso48, nom)
    for r, ligne in enumerate(motif):
        for c, l in enumerate(ligne):
            if l in PEAU_MANCHE and not garde(r, c):
                g[y + r][x + c] = PEAU_MANCHE[l]


def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : t-shirt derrière
    for y in range(36, 47):
        for x in range(7, 20):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 7, 29)
        manche_courte(g, "BRAS_PROFIL_1", 7, 29, lambda r, c: r < 3)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 6, 29, allonge=1)
        manche_courte(g, "BRAS_PROFIL_2", 6, 29, lambda r, c: c < 6, allonge=1)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 31, 5, 47)
    for y in range(31, 46):
        g[y][6] = "a"
    nom = "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2"
    main = pose_bras(g, nom, 0, 29)
    manche_courte(g, nom, 0, 29, lambda r, c: r < 4)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 26, 31, 31, 47)
    for y in range(31, 46):
        g[y][25] = "a"
    g = marge_droite(g, 3)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 25, 24)
        manche_courte(g, "BRAS_DOS_1", 25, 24, lambda r, c: r >= 6)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 26, 21)
        manche_courte(g, "BRAS_DOS_2", 26, 21, lambda r, c: r >= 8)
    for y, r in enumerate(VUE_DOS[:28]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue13", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

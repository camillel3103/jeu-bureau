"""Collègue n°15 : Arnaud (dirigeant), version détaillée.

Cheveux courts brun foncé (front dégarni), barbe de quelques jours grise, chemise bleu ciel manches
retroussées, jean foncé, chaussures marron.

Source : vues extraites de la planche de référence fournie par l'utilisateur (image non versionnée),
image lissée rééchantillonnée (BOX, période 6,75), k-means par matière.
Les deux profils de la référence marchent (en miroir) : celui regardant à droite est le pas A ;
le profil debout est reconstruit (jambes droites) ; le pas B reprend A en inversant l'ombrage.
De face et de dos, les pieds ne sont pas au même niveau : jambe gauche refaite en miroir de la droite.
Bras tendu : motifs partagés, avant-bras repassé en peau (manches retroussées, cf. collegue13).
Ce fichier est désormais la source : modifier le texte, puis relancer le script.
"""
import sys
import perso48
from perso48 import (front_propre, W, grille, copie, remplace, efface, decale, construit, pose_bras, marge_droite)

# lettre -> (couleur, matière)
PAL = {
    # cheveux brun foncé, barbe grisonnante (n, K)
    "h": ((53, 38, 34), "hair"), "H": ((64, 46, 40), "hair"), "i": ((73, 52, 45), "hair"),
    "I": ((85, 61, 53), "hair"), "m": ((89, 68, 60), "hair"), "n": ((110, 89, 82), "hair"),
    "K": ((148, 116, 106), "hair"),
    # chemise bleu ciel (C : ton principal, D : reflet)
    "a": ((62, 66, 80), "haut"), "b": ((87, 103, 124), "haut"), "B": ((119, 139, 162), "haut"),
    "c": ((152, 177, 200), "haut"), "C": ((182, 209, 231), "haut"), "D": ((210, 228, 244), "haut"),
    # peau
    "k": ((119, 78, 64), "skin"), "Z": ((156, 108, 89), "skin"), "z": ((175, 139, 125), "skin"),
    "s": ((198, 138, 112), "skin"), "S": ((219, 166, 139), "skin"), "T": ((247, 191, 155), "skin"),
    "L": ((250, 208, 178), "skin"),
    # jean foncé
    "q": ((30, 33, 44), "pant"), "Q": ((46, 54, 72), "pant"), "R": ((66, 76, 98), "pant"),
    # chaussures marron
    "o": ((56, 40, 34), "shoe"), "O": ((82, 60, 48), "shoe"), "P": ((110, 82, 64), "shoe"),
}
CONTOUR = {"hair": (36, 26, 22), "haut": (54, 62, 84), "pant": (16, 18, 26), "skin": (100, 62, 50),
           "shoe": (30, 20, 16)}
SOMBRES = set("hHiqQoO")
ISOLES = set("hHiImnK")
HALO = set()
REFLET = ("C", "D")

VUE_FACE = [
    "................................",   # mèche du sommet aplatie (faisait une crête)
    "..........nniiiHHiIinn..........",
    ".........HhimnImImnhhhi.m.......",
    ".......HHmmmmnInmmIIIIIin.......",
    "......miiIIIIInnnmIiiiImIm......",
    ".....iimmIZKZImmmmiZZZImnmn.....",
    ".....HmmkzSSSZmIImksSSZmmmm.....",
    "....hmmkZSTTTSmmIkSTTTSZmmmh....",
    "....hnkZsTTTTTTTTTTTTTTSkmmh....",
    "....hnksTTTTTTTTTTTTTTTSskmh....",
    "....hmZSTTTTTTTTTTTTTTTTSZmh....",
    "....hIZSTTTTTTTTTTTTTTTTSZIh....",
    "....hIZSTTTTTTTTTTTTTTTTSZIH....",
    "....hiZSTTTTTTTTTTTTTTTTSZIH....",
    "....hiZSTTTTTTTTTTTTTTTTSkhh....",
    "....HiZsZZKZZzTTTTsZZZZZsZHi....",
    "...kmHKZmiHHHksTTSIHHiIksZimn...",
    ".KKTZHZssKmIIZsTTsZIInKZskiZTZ..",
    ".KZTZiZssLnIksTTTTSmiKLsskiZTZ..",
    ".KZTZIsSsLnIkTTTTTSkiKLTSZksTZ..",
    ".KZsSmZTTLKkZTTTTTTZZzLTTzZsSk..",
    "..ZZSksTTTTTTTTTTTTTTTTTTsZsZk..",
    "...ksksTTTTTTTTTTTTTTTTTTzZzk...",
    "....nIksTTTTTssSTSsTTTTTskIn....",
    ".....mnKSTTszKZZKZzzSTTTKm......",
    "......nnzSskkZkkkZKkZsTznn......",
    ".......mKzKkkkZZZZkkZKzKm.......",
    "........IKKsTTTSSTTTzzKi........",
    ".........mnzSSzzzzSzzKn.........",
    "........BamKzSzzzzzKnma.........",
    ".......bbbbaZzzzzzzbabbbbb......",
    ".....acCCbcBakkkkkaaccbCCcB.....",
    "....bCCCCbCCcaZZZZacCCbCCCCbB...",
    "....cCCCCbCcBBbzZbbBccbCCCCCa...",
    "...BCCCCCBBBBBbBbbBbBBcCCCCCb...",
    "..bcCCccCCBccCcabccCbBCCcCCCCa..",
    "BBbbcCBBCCCCCCCbcCCCCCCCBcccBb..",
    "bcCCBbbBCCCCCCCBccCCCCCCbbBBCCB.",
    "bcCCcBbbCCCCCCCBcCCCCCCcbbBcCCBB",
    "..BccBbbcCCCCCCBcCCCCCCcbBBBBBb.",
    ".zcbaaabcCCCCCCBccCCCCCcbaaab...",
    "kTTSzaabcCCCCCCBcCCCCCCcbakSTTzZ",
    "kTTTSkabcCCCCCCBccCCCCCcbakSTTzk",
    "kSTTSkabcCCCCCCBccCCCCccbakSTTzk",
    "kSTSSTbbBcCCCCCBcCCCCccBaksSTLzk",
    "kSSskTaabBcCCCCBccCCCBBaakzsZLzZ",
    "kZSSskaaaabbbbbabbbBbaaaaakZSzZ.",
    ".ZZzZzqQQRRQQQQQQQRQRRQQq.SZZZ..",
    ".SZZ...QQRRRQQQQQQQRRRRQq...Z...",
    ".......QQRRRRQqqqqQRRRRQq.......",
    ".......qQRRRRQqoqqRRRRRQq.......",
    ".......oqQQQQQq.oqQRRRRQq.......",
    "........qqqqqqq..qQRRQQQq.......",
    "........qqqqqqq..qQQQqqqq.......",
    "........qQooooq..qQqqqqqq.......",
    "........oOOOOOo..qqqOOOOoO......",
    ".........OOooo...qoOOOOOoo......",
    ".........oOooo...ooOoooooo......",
    ".................oooooooo.......",
    "..................oooooo........",
]
VUE_DOS = [
    ".............nmmmmmm............",
    ".............IihhHHin...........",
    ".........mHHHmIiiImIiHH.........",
    "........HImIImmmmImIImIiH.......",
    ".......iHmmmmmmmmmmmmmnnIm......",
    "......niImmmmmmmmmmmmmmmmin.....",
    ".....nHImmmmmmmmmmmmmmmmmmh.....",
    ".....nHImnnmmmmmmmmmmmmmmmH.....",
    "....nhHImmmImmmmmmmmmmmnnmIh....",
    "....mimmInnnmmmmmmmImnmmmmIh....",
    "....nImmmmmmnmmmmmmnnmIImmmH....",
    "....nImmmmmmnmmmmmnnmImmmmmH....",
    "....nimmmmmmIInnmnmIIImmmmIh....",
    "....niImmImmIImmmmImmImmmIHh....",
    "....nHiImmmmmmmmmmmmmmmmIiHh....",
    "....mHHiImmmmmmmmmmmmmmmIHHh....",
    "...nmiHHmmmmmmmmmmmmmmmmIihHkK..",
    "..kTSnHHiIImImmmmmmmmmmIiihkSsk.",
    "..kTSnHHHiiIHImmmmmiimiiHHhkSsk.",
    "..kSSKIHHHHHHiIIiiiHHiHHHHHZSsk.",
    "..KssKmHHHHHHHiiHHHHHHHHHHHSSZk.",
    "...ksKnHHHHHHHHHHHHHHHHHHHISZZz.",
    "....ZnKhhHHHHHHHHHHHHHHHHiKkk...",
    ".....KnHhHHHHHHHHHHHHHHHhinn....",
    "......mniHHHHHHHHHHHHHHHIni.....",
    ".......KniHHHHHHHHHHHHHmnK......",
    ".......KzZiHHHHHHHHHHiiZk.......",
    "........kZZnaaaaaaaamzZkz.......",
    ".........nmnccccccccBnm.........",
    ".........bbBcccccccccBa.........",
    ".......bbbBcBcccccccccBbbb......",
    "......BCCCCCCCCCCCCCCCCCCcb.....",
    ".....BCCCCCCCCCCCCCCCCCCCCCB....",
    "....BcCCCCcccccccccccccCCCCcB...",
    "...acCCCCccccccccccccccCCCCCBB..",
    "..BbcCCBcCCCCCccCcCCCCCCccCCcBb.",
    "..bbCCcbBCCCCCCCCCCCCCCCBBcCBbb.",
    ".bCcBBBacCCCCCCCCCCCCCCCBbBccCCb",
    ".bCCcBbaBCCCCCCCCCCCCCCCbabBCCcb",
    ".bBccCBaBCCCCCCCCCCCCCCcbbBccBB.",
    "..abbBbaBCCCCCCCCCCCCCCcbbbbbb..",
    ".ZSzBbaaBCCCCCCCCCCCCCCCBaaZzSSk",
    ".ZTTSkaaBCCCCCCCCCCCCCCcBaksSTSk",
    "zZTSskkaBcCCCCCCCCCCCCCcbakssSSk",
    "zZSskZkaBccCCCCCCCCCCCcBaasZssSk",
    ".ZSskZZaabBCCCCCCCCCCcBaaaZkZssk",
    ".zksZkk.aaabbbbbbbbbbaaaaakZsskz",
    "..ZkZZ..qqQQQQQQQQQQQQQQqQzZZZz.",
    "...kZ...qqQQQqqqQQQQRRRQqq.ZZ...",
    "........qqqqqqqqqqqQRRRQQq......",
    "........qqQQqqqq.qQQRRRRQq......",
    "........qqQQQqqq.qQRRRRQq.......",
    ".......QqQQQQQqq.qQQRRQq........",
    ".......qqqQQQQqq.qQQQQQq........",
    ".......oQQqqqqqo.qqqqqqq........",
    "........oQQQQoo..qoOOOOqQ.......",
    ".........oQqqo...qoOOOOoqq......",
    "..........oooo...qoooooooq......",
    ".................oqooooooo......",
    "..................oooooo........",
]
VUE_PROFIL_PAS = [
    ".............................",
    ".............................",
    ".........iHHHiIHHm..n........",
    ".....ihhhIIImmnmmmihhm.m.....",
    "....niIIImmmmmIHHHHmnnmn.....",
    "....iImmmmImIiHmkkiimmmnn....",
    "...HmmmmmmIIIHkZsskkmIII.....",
    ".nHImmmmmmmmIIsSTTTSZmmI.....",
    ".nimImmmmmmIkzSTTTTTTTSZk....",
    "mIImnnnmmnmIkZSTTTTTTTTSkz...",
    "HiImnnnmnnmnnkSTTTTTTTTTsz...",
    "HmmmmmmmnmnnnkZSTTTTTTTTTZK..",
    "HmmmmmmIInKKKKksTTTTTTTTTZK..",
    "HmmmmmmmmnKKKKmZSTTTTTTTTzK..",
    "HiImImmmmmnKnnksTTSZkkkkSzK..",
    "HHIIimmmmmknnkzSTTsIiIIksZK..",
    "HHiHiImkZZkkmmSTTTskKKkZsZK..",
    "HHHHHHiZSTsmiiSTTTSsTzHssZK..",
    "HHHHHHHZSZSZiiSTTTTTLSITTsK..",
    ".mHHHHHZSZsZkISTTTTTLSkTTTSK.",
    ".nHHHHHZSsZZZkSTTTTTTSsTTTSK.",
    ".niHHHHksSZsSzSTTTTTTTTTTTTTk",
    "...hHHHHIsSTSzzSTTTTTTTSssSSk",
    "....hHHiiIksSzzsTTTTTSsssZkn.",
    "....nHHHiHksSzzzsSTSzzzsskn..",
    ".....mHHimssszzzzzSzKZZZZk...",
    "......nHIssssZKzzzzzSSZZkm...",
    "........nZsssZZzzzzzzSTTn....",
    "........bzKKZskZZZKzzzzK.....",
    "........bccBKnZZkkknnnn......",
    ".......bbBcCcBBbkkkaaaa......",
    ".......BCbbBcCCBBBa..........",
    "......bcCCcBBBCCBaa..........",
    ".....aBCCCCCBbccBcaa.........",
    ".....aBcCCCCCcBbBCBb.........",
    ".....aBBBCCCCbcCCCBcb........",
    ".....aBBBCCCBbBcCCcCB........",
    ".....aBBBCBBBCbcCCcCB........",
    ".....aBbbbBcCCcbCCcCB........",
    ".....aBbabCCccBbCCcCB........",
    ".....aBbbBcBzZZbcCcCB........",
    ".....aBbbbBzsTTZBCcCB........",
    ".....aBBBbazTTTSZBBCb........",
    ".....aBcccbzSTLTSZkBb........",
    ".....aBcccBbZTTTTTSaa........",
    ".....aBbabBBZZTTTTTZa........",
    ".....aaaaaabbkZSTTSkaa.......",
    ".....aaaaaaaaaksSSskaaa......",
    ".....QQRRRQQQqZZZZZkQQq......",
    "....qqQRRRRRQqqqoqQQQQQq.....",
    "...QqQRRRRRQQ.oqQQQQQQQq.....",
    "..qqqQRRRRRQo..oQQQQQQQqq....",
    ".qqqQQRRRRRo....oQQQQQQqqooo.",
    "QqQqQQQQRQq......qQQQQqqoOPPq",
    "QQQqqqQQQq.......oQQQqqooOPPo",
    "oqooqqqqq.........qqqooooooo.",
    ".oooooooo.........qqooooooo..",
    "..OoOOOPPo........ooooooOoo..",
    "...oOOPPPPo........ooooo.....",
    "....oooooo...................",
]


def jambe_miroir(rows, x0, x1):
    """Jambe gauche (x x0..x1, lignes 48+) = miroir de la droite (pied levé dans la référence)."""
    g = grille(rows)
    w = len(g[0])
    for y in range(48, len(g)):
        for x in range(x0, x1 + 1):
            g[y][x] = g[y][w - 1 - x]
    return ["".join(r) for r in g]


VUE_FACE = jambe_miroir(VUE_FACE, 6, 15)
VUE_DOS = jambe_miroir(VUE_DOS, 6, 15)
# bord avant du visage de profil (front, nez) : tons sombres et cheveux laissés par
# l'extraction -> peau claire ; le contour du rendu dessine seul le bord
VUE_PROFIL_PAS = ["".join(r) for r in front_propre(grille(VUE_PROFIL_PAS), 7, 22,
                                                    set("kZzhHiImnK"), set("sSTL"), "S", 3)]
# lisière front/cheveux : ombre brune de l'extraction éclaircie
VUE_PROFIL_PAS = [r[:10] + r[10:17].replace("k", "S").replace("Z", "S").replace("z", "S") + r[17:]
                  if 5 <= y <= 16 else r for y, r in enumerate(VUE_PROFIL_PAS)]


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
    """Haut de la vue en marche, jambes droites redessinées sous la chemise (x 6..19)."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    efface(g, 0, 48, LARGE_PROFIL - 1, len(g) - 1)
    jambe = "qQQQQQqQRRRRQq"                  # jambe arrière sombre, jambe avant éclairée
    for y in range(48, 56):
        for i, c in enumerate(jambe):
            g[y][6 + i] = c
    for y, (x0, s) in zip(range(56, 60), ((6, "oOOOOOOOOOOPPPOo"), (6, "oOOOOOOOOOOOOPPOo"),
                                          (6, "oOOOOOOOOOOOOOOPO"), (7, "oooooooooooooooo"))):
        for i, c in enumerate(s):
            g[y][x0 + i] = c
    return g


def profil_pas_b():
    """Même pose que le pas A, jambe proche et jambe éloignée inversées par l'ombrage."""
    g = grille(VUE_PROFIL_PAS, LARGE_PROFIL)
    remplace(g, 0, 49, 12, len(g) - 1, {"Q": "q", "R": "Q", "O": "o", "P": "O"})
    remplace(g, 13, 49, LARGE_PROFIL - 1, len(g) - 1, {"Q": "R", "q": "Q", "o": "O"})
    return g


def marche():
    f, d = grille(VUE_FACE), grille(VUE_DOS)
    cf = dict(bras_g=(0, 5), bras_d=(26, 31), jambe_g=(6, 15), jambe_d=(16, 25), jambes=(48, 59), bras=(36, 48))
    ox = (W - LARGE_PROFIL) // 2
    return {
        "bas": [f, pas_face(f, "A", **cf), pas_face(f, "B", **cf)],
        "haut": [d, pas_face(d, "A", **cf), pas_face(d, "B", **cf)],
        "droite": [(profil_debout(), ox), (grille(VUE_PROFIL_PAS, LARGE_PROFIL), ox), (profil_pas_b(), ox)],
    }


# ======================= TENDRE LE BRAS (motifs partagés dans perso48) =======================
PEAU_MANCHE = {"D": "L", "C": "T", "c": "S", "B": "s", "b": "z", "a": "k"}


def manche_courte(g, nom, x, y, garde, allonge=0):
    """Manches retroussées : les tons de manche du motif hors de `garde(r, c)` deviennent peau."""
    motif = perso48.bras_profil_tendu(allonge) if nom == "BRAS_PROFIL_2" else getattr(perso48, nom)
    for r, ligne in enumerate(motif):
        for c, l in enumerate(ligne):
            if l in PEAU_MANCHE and not garde(r, c):
                g[y + r][x + c] = PEAU_MANCHE[l]


def tend_profil(etape):
    g = profil_debout()
    ox = (W - LARGE_PROFIL) // 2
    # la main pendante disparaît : chemise derrière
    for y in range(38, 48):
        for x in range(9, 21):
            if g[y][x] in "kZzsSTL":
                g[y][x] = "C"
    if etape == 1:
        main = pose_bras(g, "BRAS_PROFIL_1", 6, 30)
        manche_courte(g, "BRAS_PROFIL_1", 6, 30, lambda r, c: r < 5)
    else:
        g = marge_droite(g, 4)
        main = pose_bras(g, "BRAS_PROFIL_2", 5, 30)
        manche_courte(g, "BRAS_PROFIL_2", 5, 30, lambda r, c: c < 8)
    return g, main, 0, ox


def tend_face(etape):
    g = grille(VUE_FACE)
    efface(g, 0, 34, 5, 48)
    for y in range(34, 47):
        g[y][6] = "a"
    nom = "BRAS_FACE_1" if etape == 1 else "BRAS_FACE_2"
    main = pose_bras(g, nom, 0, 30)
    manche_courte(g, nom, 0, 30, lambda r, c: r < 7)
    return g, main, 0


def tend_dos(etape):
    """Vu de dos, le bras part vers l'avant ; la tête passe devant, seule la main dépasse."""
    g = grille(VUE_DOS)
    ox = (W - len(g[0])) // 2
    efface(g, 26, 34, 31, 48)
    for y in range(34, 47):
        g[y][25] = "a"
    g = marge_droite(g, 6)
    if etape == 1:
        main = pose_bras(g, "BRAS_DOS_1", 25, 25)
        manche_courte(g, "BRAS_DOS_1", 25, 25, lambda r, c: r >= 4)
    else:
        main = pose_bras(g, "BRAS_DOS_2", 26, 22)
        manche_courte(g, "BRAS_DOS_2", 26, 22, lambda r, c: r >= 6)
    for y, r in enumerate(VUE_DOS[:28]):
        for x, c in enumerate(r):
            if c != ".":
                g[y][x] = c
    return g, main, 0, ox


if __name__ == "__main__":
    construit("collegue15", sys.modules[__name__], marche(),
              {"bas": tend_face, "haut": tend_dos, "droite": tend_profil})
    print("OK")

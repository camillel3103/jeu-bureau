"""Écran d'accueil : façade des bureaux d'ECB (état rénové) entre ses deux voisins, et logo ECB qui se casse.

Tout est dessiné par script (aucune image d'origine) d'après l'élévation de l'architecte (façade nord sur rue)
et la photo de la rue avant rénovation fournies par Camille (jamais versionnées) :
  - ECB : pignon de 9,10 m (égout 5,00 m, faîtage 7,90 m), crépi vert kaki, menuiseries kaki ; à gauche grande
    porte vitrée avec imposte, en haut à droite fenêtre en bande, en bas à droite porte de garage enroulable
    avec « ECB » en blanc dans son tiers inférieur gauche ; tableaux en retrait (côté droit et linteau) ;
  - à gauche : immeuble récent (rez-de-chaussée greige et porte de garage blanche, travée de fenêtres bleues
    dans un cadre terre cuite, attique gris clair) ;
  - à droite : immeuble des années 60 (pilastres ocre, allèges en gravillons lavés, fenêtres blanches),
    avec son pignon nu contre ECB ;
  - trottoir, bordure abaissée devant ECB, chaussée.
Échelle : 12 px par mètre. Le ciel est transparent : il est peint par le jeu (aurore animée).

Relancer ce fichier pour régénérer :
  - accueil_facade.png (192 x 232, 1x) et accueil_facade_x4.png (aperçu) ;
  - accueil_logo.png : atlas du logo (logo entier sans B, logo sans le coin, coin, B) + aperçu x4 ;
  - ../jeu/donnees/accueil.js : rectangles de l'atlas, fissures (pixels dans l'ordre de propagation),
    position du logo, pivot du B, vitres éclairées la nuit, sol.
"""
import json
import random
from pathlib import Path

from PIL import Image

ICI = Path(__file__).parent
JEU = ICI.parent / "jeu" / "donnees"

L, H = 192, 232          # image de la façade (bas de l'écran ; le ciel est au-dessus)
SOL = 154                # ordonnée du pied des façades (haut du trottoir)
M = 12                   # px par mètre

rng = random.Random(20261220)


# ---------------------------------------------------------------- outils
class Toile:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.px = self.im.load()

    def pt(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[x, y] = c if len(c) == 4 else (*c, 255)

    def rect(self, x0, y0, x1, y1, c):
        """Rectangle [x0, x1[ x [y0, y1[."""
        for y in range(max(0, y0), min(self.h, y1)):
            for x in range(max(0, x0), min(self.w, x1)):
                self.px[x, y] = c if len(c) == 4 else (*c, 255)

    def texture(self, x0, y0, x1, y1, tons, poids, graine):
        """Crépi / gravillons : tons tirés au hasard selon leurs poids (déterministe)."""
        r = random.Random(graine)
        for y in range(max(0, y0), min(self.h, y1)):
            for x in range(max(0, x0), min(self.w, x1)):
                self.px[x, y] = (*r.choices(tons, poids)[0], 255)

    def get(self, x, y):
        return self.px[x, y]


def Y(h):
    """Hauteur h (px au-dessus du sol) -> ordonnée image (ligne du pixel juste au-dessus de h)."""
    return SOL - h


def plus(c, d):
    return tuple(max(0, min(255, v + d)) for v in c[:3])


# ---------------------------------------------------------------- palettes
KAKI = [(66, 71, 47), (74, 79, 53), (80, 86, 58), (88, 94, 64)]          # crépi (sombre -> clair)
KAKI_P = [2, 6, 7, 2]
MENUI = (58, 63, 42)            # menuiseries kaki (un peu plus foncées que le crépi)
MENUI_C = (76, 82, 55)          # arête éclairée des menuiseries
MENUI_S = (44, 48, 32)          # ombre des menuiseries
TABLEAU = (50, 54, 36)          # tableaux et linteaux en retrait (dans l'ombre)
TABLEAU_C = (60, 65, 44)
VITRE = [(34, 44, 58), (42, 54, 70), (58, 74, 94), (96, 118, 140)]       # sombre -> reflet
ZINC = (128, 133, 136)
ZINC_S = (92, 96, 100)
BLANC = (238, 238, 232)

GREIGE = [(196, 190, 178), (204, 198, 186), (210, 205, 194)]
GREIGE_P = [2, 6, 3]
TERRE = [(176, 98, 74), (188, 108, 82), (196, 118, 90)]
TERRE_P = [2, 6, 2]
GRIS_CL = [(206, 207, 204), (214, 215, 212), (222, 222, 218)]
BLEU = (38, 76, 178)
BLEU_S = (26, 54, 140)
VERRE = [(132, 160, 190), (150, 178, 206), (176, 200, 222)]
STORE = (214, 210, 196)

BEIGE = [(196, 184, 158), (204, 192, 166), (210, 199, 174)]
BEIGE_P = [2, 6, 3]
OCRE = (204, 172, 92)
OCRE_C = (220, 190, 110)
OCRE_S = (172, 142, 70)
GRAV = [(156, 150, 138), (170, 164, 152), (182, 176, 164), (196, 190, 178)]
GRAV_P = [2, 4, 4, 2]
TOIT = (92, 98, 106)
TOIT_C = (110, 116, 124)
RIDEAU = (206, 188, 156)

TROTTOIR = [(176, 174, 168), (184, 182, 176), (190, 188, 182)]
BORDURE = (150, 150, 146)
BORDURE_C = (206, 204, 198)
ENROBE = [(52, 54, 60), (58, 60, 66), (64, 66, 72), (72, 74, 80)]
ENROBE_P = [2, 6, 5, 1]
MARQUAGE = (214, 214, 206)

# ---------------------------------------------------------------- petites polices
P3x5 = {
    "E": ["###", "#..", "##.", "#..", "###"],
    "C": [".##", "#..", "#..", "#..", ".##"],
    "B": ["##.", "#.#", "##.", "#.#", "##."],
}
P5x7 = {
    "I": ["#"] * 7,
    "N": ["#...#", "##..#", "#.#.#", "#.#.#", "#..##", "#...#", "#...#"],
    "G": [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".###."],
    "E": ["####", "#...", "#...", "###.", "#...", "#...", "####"],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
}
# grandes lettres du logo (fûts de 2 px, barres de 1 px, proche du trait fin de l'original), 13 px de haut
GRAND = {
    "E": ["#########", "##.......", "##.......", "##.......", "##.......", "##.......", "########.", "##.......",
          "##.......", "##.......", "##.......", "##.......", "#########"],
    "C": ["....#####.", "..##.....#", ".##.......", "##........", "##........", "##........", "##........",
          "##........", "##........", "##........", ".##.......", "..##.....#", "....#####."],
    "B": ["########..", "##......#.", "##.......#", "##.......#", "##.......#", "##......#.", "#########.",
          "##.......#", "##.......#", "##.......#", "##.......#", "##......#.", "#########."],
}


def ecrire(t, x, y, texte, police, c, ecart=1):
    for ch in texte:
        g = police[ch]
        for j, ligne in enumerate(g):
            for i, v in enumerate(ligne):
                if v == "#":
                    t.pt(x + i, y + j, c)
        x += len(g[0]) + ecart
    return x


# ---------------------------------------------------------------- façade
def immeuble_gauche(t):
    """Immeuble récent à gauche (on n'en voit que la travée de droite) : x 0..40."""
    x1 = 41
    haut = 138
    # rez-de-chaussée greige (4 m)
    t.texture(0, Y(48), x1, SOL, GREIGE, GREIGE_P, 11)
    t.rect(0, Y(48), x1, Y(47), (170, 165, 154))                  # bandeau
    # étages : cadre terre cuite + trumeau gris clair à droite
    t.texture(0, Y(112), 35, Y(48), TERRE, TERRE_P, 12)
    t.texture(35, Y(126), x1, Y(48), GRIS_CL, [2, 6, 3], 13)
    t.rect(35, Y(126), 36, Y(48), (190, 190, 186))                 # ombre du ressaut
    # attique gris clair, corniche
    t.texture(0, Y(haut), x1, Y(112), GRIS_CL, [2, 6, 3], 14)
    t.rect(0, Y(126), x1, Y(125), (180, 181, 178))
    t.rect(0, Y(haut), x1 + 1, Y(haut - 2), (232, 232, 228))
    t.rect(0, Y(haut - 2), x1 + 1, Y(haut - 3), (170, 171, 168))
    t.rect(4, Y(134), 31, Y(128), (198, 199, 196))                 # panneau en creux de l'attique
    t.rect(4, Y(134), 31, Y(133), (182, 183, 180))
    # deux fenêtres bleues (vitrages clairs, stores à lamelles en haut)
    for h0, h1, imposte in ((50, 76, 66), (84, 108, 100)):
        x0, xa = 3, 33
        t.rect(x0, Y(h1), xa, Y(h0), BLEU)
        for x in range(x0 + 1, xa - 1):
            for h in range(h0 + 1, h1 - 1):
                c = VERRE[(x * 3 + h * 5) % 7 // 3]
                if h > imposte:
                    c = STORE if (h % 2) else (196, 192, 178)
                t.pt(x, Y(h) - 1, c)
        for xm in (10, 18, 25):
            t.rect(xm, Y(h1), xm + 1, Y(h0), BLEU)
        t.rect(x0, Y(imposte + 1), xa, Y(imposte), BLEU)
        t.rect(x0, Y(h0 + 1), xa, Y(h0), BLEU_S)
        t.rect(x0 - 1, Y(h0), xa + 1, Y(h0 - 1), (226, 226, 222))   # appui
        # reflet en diagonale sur le vitrage du bas
        for k in range(6):
            t.pt(5 + k, Y(h0 + 2 + k) - 1, VERRE[2])
    # porte de garage sectionnelle blanche, deux panneaux de stationnement interdit
    gx0, gx1, gh = 0, 35, 30
    t.rect(gx0, Y(gh + 1), gx1 + 1, SOL, (150, 148, 140))
    t.rect(gx0, Y(gh), gx1, SOL, (232, 232, 228))
    for h in range(4, gh, 6):
        t.rect(gx0, Y(h), gx1, Y(h) + 1, (200, 200, 194))
    t.rect(gx0, Y(gh), gx1, Y(gh - 1), (210, 210, 204))
    for cx in (14, 19):
        for dx in range(-2, 3):
            for dy in range(-2, 3):
                if dx * dx + dy * dy <= 5:
                    bord = dx * dx + dy * dy >= 3
                    t.pt(cx + dx, Y(gh - 4) + dy, (200, 40, 40) if bord else (40, 76, 190))
    t.pt(20, Y(16), (120, 120, 116))                                 # poignée


def immeuble_droite(t):
    """Immeuble des années 60 à droite : pignon nu contre ECB puis pilastres ocre ; x 151..191."""
    x0 = 151
    xp = 163                    # début de la façade à pilastres
    hf = 103                    # haut de façade (corniche)
    # toit gris vu d'en bas, en retrait
    for x in range(xp, L):
        t.rect(x, Y(111), x + 1, Y(hf), TOIT if x % 5 else TOIT_C)
    t.rect(xp, Y(112), L, Y(111), (70, 76, 84))
    # pignon nu (beige), rive qui monte vers la droite
    for x in range(x0, xp + 1):
        htop = 86 + (x - x0) * 2
        htop = min(htop, 111)
        t.texture(x, Y(htop), x + 1, SOL, BEIGE, BEIGE_P, 20 + x)
        t.pt(x, Y(htop), (226, 216, 192))
    # façade : allèges en gravillons, bandeaux et pilastres ocre, fenêtres
    t.texture(xp, Y(hf), L, SOL, GRAV, GRAV_P, 21)
    for h0, h1 in ((47, 50), (81, 84), (100, hf)):
        t.rect(xp, Y(h1), L, Y(h0), OCRE)
        t.rect(xp, Y(h0 + 1), L, Y(h0), OCRE_S)
    t.rect(xp, Y(hf + 1), L, Y(hf), OCRE_C)
    pil = [xp, xp + 22]
    for xa in pil:
        t.rect(xa, Y(hf), xa + 3, SOL, OCRE)
        t.rect(xa, Y(hf), xa + 1, SOL, OCRE_C)
        t.rect(xa + 2, Y(hf), xa + 3, SOL, OCRE_S)
    # fenêtres des deux étages (une travée entière, une coupée par le bord)
    for xa in pil:
        fx0, fx1 = xa + 5, xa + 20
        for h0, h1 in ((52, 66), (86, 98)):
            t.rect(fx0 - 1, Y(h1 + 1), fx1 + 1, Y(h0 - 1), (226, 224, 216))
            t.rect(fx0, Y(h1), fx1, Y(h0), (232, 232, 228))
            mid = (fx0 + fx1) // 2
            for x in range(fx0 + 1, fx1 - 1):
                for h in range(h0 + 1, h1 - 1):
                    if x == mid:
                        continue
                    c = (64, 66, 72) if (x - fx0) % 7 else (84, 86, 92)
                    if (x < fx0 + 4 or x > fx1 - 5) and h > h0 + 3:
                        c = RIDEAU                                     # rideaux sur les côtés
                    t.pt(x, Y(h) - 1, c)
            t.rect(fx0 - 1, Y(h0), fx1 + 1, Y(h0 - 1), (240, 240, 236))   # appui
        # soupiraux du rez-de-chaussée
        t.rect(fx0, Y(31), fx1, Y(26), (232, 232, 228))
        t.rect(fx0 + 1, Y(30), fx1 - 1, Y(27), (70, 72, 78))
    # descente d'eau pluviale contre le pignon
    t.rect(x0 + 1, Y(84), x0 + 3, SOL, (168, 170, 170))
    t.rect(x0 + 2, Y(84), x0 + 3, SOL, (140, 142, 144))
    t.rect(x0, Y(2), x0 + 4, Y(0), (150, 152, 154))


def ecb(t):
    """Bureaux d'ECB : x 41..150, pignon (égout 59 px, faîtage 94 px)."""
    bx, bw = 41, 110
    xf = bx + 56                                     # faîtage (légèrement à gauche du milieu, comme le plan)
    ego, fai = 59, 94

    def haut_pignon(x):
        if x <= xf:
            return ego + (fai - ego) * (x - bx) / (xf - bx)
        return ego + (fai - ego) * (bx + bw - 1 - x) / (bx + bw - 1 - xf)

    vitres = []
    # crépi kaki
    for x in range(bx, bx + bw):
        hp = int(round(haut_pignon(x)))
        t.texture(x, Y(hp), x + 1, SOL, KAKI, KAKI_P, 1000 + x)
    # rive en zinc (2 px), un peu débordante
    for x in range(bx - 2, bx + bw + 2):
        xx = min(max(x, bx), bx + bw - 1)
        hp = int(round(haut_pignon(xx)))
        t.pt(x, Y(hp) - 1, ZINC)
        t.pt(x, Y(hp), ZINC_S)
        t.pt(x, Y(hp) + 1, KAKI[0])                 # ombre sous la rive
    t.pt(xf, Y(fai) - 2, ZINC)

    # --- grande porte vitrée à gauche : baie x bx+3..bx+45, 35 px de haut ; tableau à droite et linteau
    px0, px1, ph = bx + 3, bx + 45, 35
    t.rect(px0, Y(ph + 3), px1 + 3, Y(ph), TABLEAU)                  # linteau en retrait
    t.rect(px1, Y(ph + 3), px1 + 3, SOL, TABLEAU)                    # tableau droit
    t.rect(px1 + 2, Y(ph + 3), px1 + 3, SOL, TABLEAU_C)
    t.rect(px0, Y(ph), px1, SOL, MENUI)                              # dormant
    imp = 24                                                         # traverse d'imposte
    # imposte : petits carreaux verticaux
    xs_imp = [px0, px0 + 8, px0 + 11, px0 + 14, px0 + 17, px0 + 21, px0 + 27, px0 + 30, px0 + 34, px0 + 37, px1 - 1]
    for i in range(len(xs_imp) - 1):
        a, b = xs_imp[i] + 1, xs_imp[i + 1]
        if b - a >= 1:
            t.rect(a, Y(ph - 1), b, Y(imp + 2), VITRE[1])
            t.pt(a, Y(ph - 1), VITRE[3])
            vitres.append(("ecb_imposte", a, Y(ph - 1), b - a, Y(imp + 2) - Y(ph - 1)))
    # vantaux bas (vitrés) : montants aux x du plan
    xs_bas = [px0, bx + 14, bx + 26, bx + 37, px1 - 1]
    for i in range(len(xs_bas) - 1):
        a, b = xs_bas[i] + 2, xs_bas[i + 1] - 1
        t.rect(a, Y(imp - 1), b, Y(3), VITRE[0])
        t.rect(a, Y(imp - 1), b, Y(imp - 3), VITRE[1])
        for k in range(min(b - a, 7)):                                # reflet en diagonale
            t.pt(a + k, Y(imp - 6 - k), VITRE[2])
            if k < 4:
                t.pt(a + k, Y(imp - 7 - k), VITRE[3])
        vitres.append(("ecb_porte", a, Y(imp - 1), b - a, Y(3) - Y(imp - 1)))
        t.rect(a - 1, Y(imp - 1), a, Y(3), MENUI_C)                   # arête éclairée
    t.rect(px0, Y(imp + 2), px1, Y(imp), MENUI_C)
    t.rect(px0, Y(imp), px1, Y(imp - 1), MENUI_S)
    t.rect(px0, Y(3), px1, SOL, MENUI)                                # soubassement
    t.rect(px0, Y(3), px1, Y(2), MENUI_C)
    # poignées des deux vantaux centraux
    t.rect(bx + 25, Y(14), bx + 26, Y(10), (170, 172, 160))
    t.rect(bx + 27, Y(14), bx + 28, Y(10), (170, 172, 160))

    # --- fenêtre en bande en haut à droite : x bx+60..bx+89, h 34..56
    fx0, fx1, fh0, fh1 = bx + 60, bx + 89, 34, 56
    t.rect(fx0, Y(fh1 + 3), fx1 + 4, Y(fh1), TABLEAU)
    t.rect(fx1, Y(fh1 + 3), fx1 + 4, Y(fh0), TABLEAU)
    t.rect(fx1 + 3, Y(fh1 + 3), fx1 + 4, Y(fh0), TABLEAU_C)
    t.rect(fx0, Y(fh1), fx1, Y(fh0), MENUI)
    xs_f = [fx0, fx0 + 4, fx0 + 8, fx0 + 12, fx0 + 15, fx0 + 18, fx0 + 22, fx0 + 26, fx1 - 1]
    for i in range(len(xs_f) - 1):
        a, b = xs_f[i] + 1, xs_f[i + 1]
        if xs_f[i + 1] == fx0 + 15:
            b -= 1                                                    # montant central doublé
        t.rect(a, Y(fh1 - 1), b, Y(fh0 + 1), VITRE[0])
        t.rect(a, Y(fh1 - 1), b, Y(fh1 - 3), VITRE[1])
        t.pt(a, Y(fh1 - 4 - i % 3), VITRE[3])
        t.pt(a, Y(fh1 - 5 - i % 3), VITRE[2])
        vitres.append(("ecb_fenetre", a, Y(fh1 - 1), b - a, Y(fh0 + 1) - Y(fh1 - 1)))
    t.rect(fx0 - 1, Y(fh0), fx1 + 1, Y(fh0 - 1), MENUI_C)             # appui
    t.rect(fx0 - 1, Y(fh0 - 1), fx1 + 1, Y(fh0 - 2), MENUI_S)

    # --- porte de garage enroulable kaki : x bx+60..bx+89, 29 px ; « ECB » blanc dans le tiers inférieur gauche
    gx0, gx1, gh = bx + 60, bx + 90, 29
    t.rect(gx0, Y(gh + 3), gx1 + 4, Y(gh), TABLEAU)
    t.rect(gx1, Y(gh + 3), gx1 + 4, SOL, TABLEAU)
    t.rect(gx1 + 3, Y(gh + 3), gx1 + 4, SOL, TABLEAU_C)
    t.rect(gx0, Y(gh), gx1, Y(gh - 2), MENUI_S)                       # coffre
    for h in range(0, gh - 2):
        c = (72, 77, 52) if h % 2 == 0 else (64, 69, 46)
        if h % 2 == 0 and h % 6 == 0:
            c = (80, 85, 58)
        t.rect(gx0, Y(h + 1), gx1, Y(h), c)
    t.rect(gx0, Y(1), gx1, Y(0), MENUI_S)                              # lame finale
    t.rect(gx0, Y(gh - 2), gx0 + 1, SOL, MENUI_S)                      # coulisses
    t.rect(gx1 - 1, Y(gh - 2), gx1, SOL, MENUI_S)
    ecrire(t, gx0 + 3, Y(8), "ECB", P3x5, BLANC)                      # tiers inférieur gauche (retouche de Camille)

    # --- descente d'eau à droite (kaki), petit coffret électrique (comme sur la photo, repeint)
    t.rect(bx + bw - 3, Y(58), bx + bw - 1, SOL, MENUI)
    t.rect(bx + bw - 3, Y(58), bx + bw - 2, SOL, MENUI_C)
    t.rect(bx + 96, Y(14), bx + 101, Y(4), (86, 92, 63))
    t.rect(bx + 96, Y(14), bx + 101, Y(13), (98, 104, 72))
    t.rect(bx + 98, Y(10), bx + 99, Y(9), MENUI_S)
    return vitres


def rue(t):
    # trottoir (3 px de profondeur vue en 3/4), bordure ; bordure abaissée devant les deux portes d'ECB
    t.texture(0, SOL, L, SOL + 7, TROTTOIR, [2, 6, 3], 30)
    for x in range(0, L, 11):
        t.rect(x, SOL, x + 1, SOL + 7, (168, 166, 160))                  # joints des dalles
    t.rect(0, SOL, L, SOL + 1, (150, 148, 142))                          # pied de façade
    abaisse = (44, 136)
    for x in range(L):
        bas = abaisse[0] <= x < abaisse[1]
        t.pt(x, SOL + 7, BORDURE_C if not bas else (196, 194, 188))
        t.pt(x, SOL + 8, BORDURE if not bas else (176, 174, 168))
        if not bas:
            t.pt(x, SOL + 9, (120, 120, 116))
    # chaussée
    t.texture(0, SOL + 9, L, H, ENROBE, ENROBE_P, 31)
    for x in range(abaisse[0], abaisse[1]):
        t.pt(x, SOL + 9, (92, 94, 98))
    # caniveau et marquage de stationnement
    t.rect(0, SOL + 10, L, SOL + 12, (78, 80, 86))
    for x in range(150, L):
        t.pt(x, SOL + 24, MARQUAGE)
        t.pt(x, SOL + 25, (190, 190, 182))
    for y in range(SOL + 12, SOL + 24):
        t.pt(150 + (y - SOL - 12) // 3, y, MARQUAGE)
    # quelques taches et fissures d'enrobé
    r = random.Random(32)
    for _ in range(18):
        x, y = r.randrange(L), r.randrange(SOL + 14, H)
        for k in range(r.randrange(2, 6)):
            t.pt(x + k, y + (k // 2), (46, 48, 54))


def facade():
    t = Toile(L, H)
    immeuble_gauche(t)
    immeuble_droite(t)
    vitres = ecb(t)
    rue(t)
    # vitres des voisins éclairées la nuit (quelques-unes seulement)
    voisins = [("gauche", 4, Y(75), 29, 9), ("droite", 169, Y(97), 13, 10)]
    for nom, x, y, w, h in voisins:
        vitres.append((nom, x, y, w, h))
    return t.im, vitres


# ---------------------------------------------------------------- logo
LOGO = 96
ROUGE = [(150, 0, 6), (170, 0, 8), (182, 0, 8), (194, 10, 16)]
GRIS_LOGO = (196, 200, 204)


def logo_entier(avec_b):
    t = Toile(LOGO, LOGO)
    # carré rouge, léger dégradé et arête claire en haut à gauche, sombre en bas à droite
    for y in range(LOGO):
        for x in range(LOGO):
            c = ROUGE[2]
            if (x + y) < 30 and (x * 7 + y * 13) % 11 == 0:
                c = ROUGE[3]
            t.pt(x, y, c)
    t.rect(0, 0, LOGO, 1, ROUGE[3])
    t.rect(0, 0, 1, LOGO, ROUGE[3])
    t.rect(0, LOGO - 1, LOGO, LOGO, ROUGE[0])
    t.rect(LOGO - 1, 0, LOGO, LOGO, ROUGE[0])
    # « E C B » espacé, filet, « INGENIERIE » gris
    yl = 59
    ecrire(t, 20, yl, "E", GRAND, BLANC)
    ecrire(t, 41, yl, "C", GRAND, BLANC)
    B_POS = (66, yl)
    if avec_b:
        ecrire(t, *B_POS, "B", GRAND, BLANC)
    else:
        # le B est un sprite à part (accroché, puis pendu à son clou)
        pass
    t.rect(8, 76, 88, 77, BLANC)
    xi = 15
    for ch in "INGENIERIE":
        xi = ecrire(t, xi, 80, ch, P5x7, GRIS_LOGO, 0) + 2
    return t, B_POS


def ligne(a, b):
    """Pixels d'un segment (Bresenham), extrémité a incluse, b exclue."""
    (x0, y0), (x1, y1) = a, b
    pts = []
    dx, dy = abs(x1 - x0), -abs(y1 - y0)
    sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
    err = dx + dy
    while (x0, y0) != (x1, y1):
        pts.append((x0, y0))
        e2 = 2 * err
        if e2 >= dy:
            err += dy; x0 += sx
        if e2 <= dx:
            err += dx; y0 += sy
    return pts


def chemin(sommets):
    pts = []
    for a, b in zip(sommets, sommets[1:]):
        pts += ligne(a, b)
    pts.append(sommets[-1])
    out = []
    for p in pts:
        if p not in out:
            out.append(p)
    return out


# fissures : la grande part du haut (près du B) et descend vers le coin bas gauche, qui se détache
FISSURE_HAUT = [(71, 0), (68, 7), (72, 13), (65, 22), (67, 29), (58, 37), (61, 44), (52, 50), (47, 56)]
FISSURE_COIN = [(0, 66), (5, 70), (9, 69), (14, 75), (19, 76), (25, 84), (29, 89), (33, 95)]
FISSURE_LIEN = [(47, 56), (40, 58), (35, 60), (33, 66), (30, 72), (24, 74), (19, 76)]   # entre le E et le C
FISSURE_B = [(61, 44), (65, 50), (66, 57)]                              # petite branche jusqu'au clou du B
FISSURE_DROITE = [(95, 30), (89, 33), (86, 40), (80, 41)]


FIL = 8          # longueur du fil qui retient le B (px) : le B tombe de FIL px et pend sous son clou
ACCROCHE = 3     # le fil est attaché au haut du B, à 3 px de son bord gauche (le B penche un peu au repos)


def b_tourne():
    """B seul (avec ombre de 1 px), et B pendu à son fil, tourné autour du clou, angle a0 + i * pas.

    Le clou est au-dessus du coin haut gauche du B (FIL px plus haut, ACCROCHE px à droite du bord gauche).
    Rotation propre en pixel art : sur-échantillonnage x8 au plus proche, puis vote majoritaire par pixel."""
    import math
    bw, bh = len(GRAND["B"][0]), len(GRAND["B"])
    OMBRE = (70, 0, 4, 255)
    GRIS_FIL = (40, 36, 36, 255)

    def avec_ombre(masque, fil, w, h):
        t = Toile(w, h)
        for (x, y) in fil:
            t.pt(x, y, GRIS_FIL)
        for (x, y) in masque:
            if (x + 1, y + 1) not in masque:
                t.pt(x + 1, y + 1, OMBRE)
        for (x, y) in masque:
            t.pt(x, y, (*BLANC, 255))
        return t

    droit = {(i, j) for j, l in enumerate(GRAND["B"]) for i, v in enumerate(l) if v == "#"}
    seul = avec_ombre(droit, set(), bw + 1, bh + 1)
    # B accroché : sans ombre, comme les autres lettres (l'ombre n'apparaît qu'une fois décroché)
    net = Toile(bw + 1, bh + 1)
    for (x, y) in droit:
        net.pt(x, y, (*BLANC, 255))
    Z = 8
    cl, ch_, piv = 28, 27, (14, 1)            # cellule et clou (bord haut gauche du pixel du clou)
    a0, pas, n = -0.70, 0.04, 41               # de -0,70 à 0,90 rad
    images = []
    for k in range(n):
        a = a0 + k * pas
        ca, sa = math.cos(a), math.sin(a)
        masque, fil = set(), set()
        for cy in range(ch_):
            for cx in range(cl):
                votes = vf = 0
                for sy in range(Z):
                    for sx in range(Z):
                        dx = cx + (sx + 0.5) / Z - piv[0]          # aligné sur la grille du B à angle nul
                        dy = cy + (sy + 0.5) / Z - piv[1]
                        u = ca * dx + sa * dy + ACCROCHE           # repère du B droit (bord gauche = 0)
                        v = -sa * dx + ca * dy - FIL               # haut du B = 0
                        if (math.floor(u), math.floor(v)) in droit:
                            votes += 1
                        elif ACCROCHE - 1 <= u < ACCROCHE and -FIL <= v < 0:
                            vf += 1
                if votes * 2 > Z * Z:
                    masque.add((cx, cy))
                elif vf * 3 > Z * Z:
                    fil.add((cx, cy))
        fil.add(piv)
        images.append(avec_ombre(masque, fil, cl, ch_).im)
    return seul, net, {"images": images, "l": cl, "h": ch_, "pivot": list(piv), "a0": a0, "pas": pas,
                  "clou": [ACCROCHE, -FIL]}


def logo():
    entier, b_pos = logo_entier(False)
    # pixels de fissure dans l'ordre de propagation
    branches = {
        "haut": chemin(FISSURE_HAUT),
        "b": chemin(FISSURE_B),
        "lien": chemin(FISSURE_LIEN),
        "coin": chemin(FISSURE_COIN),
        "droite": chemin(FISSURE_DROITE),
    }
    # coin : pixels sous la fissure du coin (côté bas gauche)
    bord = set(branches["coin"])
    coin = set()
    for y in range(LOGO):
        for x in range(LOGO):
            if (x, y) in bord:
                continue
            # le coin est à gauche/en bas de la ligne brisée : on remonte la colonne jusqu'à la fissure
            yy = y
            dessus = False
            while yy >= 0:
                if (x, yy) in bord:
                    dessus = True
                    break
                yy -= 1
            if dessus and x <= 33:
                coin.add((x, y))
    # le coin garde les pixels de fissure de son côté (bord déchiqueté en sombre) : non, la fissure reste au socle
    sans_coin = Toile(LOGO, LOGO)
    piece = Toile(LOGO, LOGO)
    for y in range(LOGO):
        for x in range(LOGO):
            c = entier.get(x, y)
            if (x, y) in coin:
                piece.pt(x, y, c)
            else:
                sans_coin.pt(x, y, c)
    # bord cassé du coin : un pixel plus sombre le long de la cassure
    for (x, y) in coin:
        if (x, y - 1) in bord or (x + 1, y) in bord or (x + 1, y - 1) in bord:
            piece.pt(x, y, plus(piece.get(x, y), -50))
    # cadre du coin dans l'atlas
    xs = [p[0] for p in coin]; ys = [p[1] for p in coin]
    cx0, cy0, cx1, cy1 = min(xs), min(ys), max(xs) + 1, max(ys) + 1
    bo, bnet, b_rot = b_tourne()

    entier_avec_b, _ = logo_entier(True)
    # atlas : logo entier (avec trace du B) | logo sans coin | coin | B
    larg = LOGO * 2 + (cx1 - cx0) + 2 + 11 + 2 + 11 + 4
    atlas = Image.new("RGBA", (max(larg, len(b_rot["images"]) * b_rot["l"]), LOGO + 2 + b_rot["h"]), (0, 0, 0, 0))
    atlas.paste(entier.im, (0, 0))
    atlas.paste(sans_coin.im, (LOGO + 2, 0))
    atlas.paste(piece.im.crop((cx0, cy0, cx1, cy1)), (2 * LOGO + 4, 0))
    xb = 2 * LOGO + 4 + (cx1 - cx0) + 2
    atlas.paste(bo.im, (xb, 0))
    xbn = xb + bo.w + 2
    atlas.paste(bnet.im, (xbn, 0))
    for i, im in enumerate(b_rot["images"]):
        atlas.paste(im, (i * b_rot["l"], LOGO + 2))
    donnees = {
        "taille": LOGO,
        "entier": [0, 0, LOGO, LOGO],
        "sansCoin": [LOGO + 2, 0, LOGO, LOGO],
        "coin": [2 * LOGO + 4, 0, cx1 - cx0, cy1 - cy0],
        "coinPos": [cx0, cy0],
        "b": [xb, 0, bo.w, bo.h],
        "bNet": [xbn, 0, bnet.w, bnet.h],
        "bPos": list(b_pos),
        "bTourne": {"y": LOGO + 2, "l": b_rot["l"], "h": b_rot["h"], "pivot": b_rot["pivot"],
                    "a0": b_rot["a0"], "pas": b_rot["pas"], "n": len(b_rot["images"]),
                    "clou": b_rot["clou"]},
        "fissures": branches,
    }
    return atlas, donnees, entier_avec_b


def main():
    im, vitres = facade()
    im.save(ICI / "accueil_facade.png")
    im.resize((L * 4, H * 4), Image.NEAREST).save(ICI / "accueil_facade_x4.png")
    atlas, d, entier_b = logo()
    atlas.save(ICI / "accueil_logo.png")
    atlas.resize((atlas.width * 4, atlas.height * 4), Image.NEAREST).save(ICI / "accueil_logo_x4.png")
    donnees = {
        "facade": {"l": L, "h": H, "sol": SOL, "pxParM": M},
        "vitres": [{"nom": n, "x": x, "y": y, "l": w, "h": h} for n, x, y, w, h in vitres],
        "logo": d,
    }
    JEU.mkdir(parents=True, exist_ok=True)
    (JEU / "accueil.js").write_text(
        "// Généré par sprites/accueil.py : ne pas modifier à la main.\n"
        "window.ACCUEIL = " + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print("façade", im.size, "logo", atlas.size, "vitres", len(vitres))


if __name__ == "__main__":
    main()

"""Moteur des personnages détaillés (cadre 48x64, pieds sur la ligne 61).

Un personnage = un module collegueNN.py qui définit :
  - sa palette PAL (lettre -> (couleur, matière)), CONTOUR (matière -> couleur de contour),
    SOMBRES (lettres assez sombres pour servir elles-mêmes de contour),
    ISOLES (lettres supprimées si isolées : bruit d'extraction), HALO (lettres de halo à peler
    autour des pieds), REFLET (ton de base, ton de reflet) ;
  - ses vues en texte, les retouches, les poses de marche et de « tendre le bras ».
Rôles des lettres communs à tous les personnages (les motifs de bras sont partagés) :
  haut (pull…) : a b B c C D, du plus sombre au reflet ; peau : k Z z s S L ;
  pantalon : q Q R ; chaussures : o O P ; cheveux : h H i I.
Chaque personnage peut ajouter d'autres lettres (lunettes, tons intermédiaires…).
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent
W, H = 48, 64
PIEDS = 61
ORDRE = ["bas", "gauche", "droite", "haut"]
FOND = (176, 150, 104, 255)
G = 4   # agrandissement des versions de présentation


# ======================= OUTILS TEXTE =======================
def grille(rows, w=None):
    w = w or max(len(r) for r in rows)
    return [list(r.ljust(w, ".")) for r in rows]


def copie(g):
    return [r[:] for r in g]


def ecrit(g, x, y, s):
    """Écrit s à partir de (x, y) ; '_' laisse le pixel existant, '.' efface."""
    for i, ch in enumerate(s):
        if ch != "_" and 0 <= y < len(g) and 0 <= x + i < len(g[0]):
            g[y][x + i] = ch


def colle(g, motif, x, y):
    """Pose un motif ; '.' = transparent."""
    for dy, r in enumerate(motif):
        for dx, ch in enumerate(r):
            if ch != "." and 0 <= y + dy < len(g) and 0 <= x + dx < len(g[0]):
                g[y + dy][x + dx] = ch


def remplace(g, x0, y0, x1, y1, table):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] in table:
                g[y][x] = table[g[y][x]]


def efface(g, x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = "."


def decale(g, x0, y0, x1, y1, dy, vide=True):
    """Déplace verticalement le bloc (x0..x1, y0..y1) de dy. Les lignes libérées sont vidées
    (vide=True) ou gardent leur contenu (étirement, pour un bras qui descend sans se trouer)."""
    src = [row[x0:x1 + 1] for row in g]
    if vide:
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if src[y][x - x0] != ".":
                    g[y][x] = "."
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            ch = src[y][x - x0]
            if ch != "." and 0 <= y + dy < len(g):
                g[y + dy][x] = ch
    return g


def marge_gauche(g, n):
    """Ajoute n colonnes vides à gauche (bras qui sort de la figure)."""
    return [["."] * n + r for r in g]


def haut_commun(g, src, y1, x0=0, x1=None):
    """Recopie dans g les lignes 0..y1 de src (colonnes x0..x1), les deux grilles calées par
    les pieds : tête (et buste) identiques sur toutes les frames d'une même direction."""
    d = len(src) - len(g)
    x1 = len(g[0]) - 1 if x1 is None else x1
    for y in range(max(0, -d), y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = src[y + d][x] if x < len(src[y + d]) else "."
    return g


def front_propre(g, y0, y1, sombres, peau, ton, n=2):
    """Profil regard à droite : les n derniers pixels de chaque ligne (front, nez), s'ils sont
    sombres (peau ombrée ou cheveux classés là par l'extraction) et précédés de peau, passent
    au ton donné. Le contour ajouté au rendu suffit à dessiner le bord du visage."""
    for y in range(y0, y1 + 1):
        r = g[y]
        fin = max((x for x, c in enumerate(r) if c != "."), default=-1)
        x = fin
        while x >= 0 and fin - x < n and r[x] in sombres:
            x -= 1
        if x < fin and x >= 0 and r[x] in peau:
            for i in range(x + 1, fin + 1):
                r[i] = ton
    return g


# ======================= RENDU =======================
def nettoie(g, p):
    """Bruit d'extraction (pixels isolés, halo autour des pieds) + reflet haut-gauche du haut."""
    g = copie(g)
    h, w = len(g), len(g[0])
    plein = lambda x, y: 0 <= x < w and 0 <= y < h and g[y][x] != "."
    voisins = lambda x, y: sum(plein(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
    for _ in range(2):
        for y in range(h - 15, h):
            for x in range(w):
                if g[y][x] in p.HALO and voisins(x, y) <= 2:
                    g[y][x] = "."
    for y in range(h):
        for x in range(w):
            if g[y][x] in p.ISOLES and voisins(x, y) <= 1:
                g[y][x] = "."
    # pixels sombres en pointe sur la silhouette (un seul voisin) : bruit d'extraction
    for _ in range(2):
        for y in range(h):
            for x in range(w):
                if g[y][x] in p.SOMBRES and voisins(x, y) <= 1:
                    g[y][x] = "."
    base, clair = p.REFLET
    for y in range(h):
        for x in range(w):
            if g[y][x] == base and (not plein(x - 1, y) or not plein(x, y - 1)):
                g[y][x] = clair
    return g


def origine(g, marge=0, ox=None):
    """Position de la figure dans le cadre : centrée (hors marge), pieds sur PIEDS."""
    if ox is None:
        ox = (W - (len(g[0]) - marge)) // 2
    return ox - marge, PIEDS + 1 - len(g)


def rendu(g, p, marge=0, ox=None):
    x0, y0 = origine(g, marge, ox)
    c = [["."] * W for _ in range(H)]
    for y, r in enumerate(g):
        for x, ch in enumerate(r):
            if ch != "." and 0 <= y0 + y < H and 0 <= x0 + x < W:
                c[y0 + y][x0 + x] = ch
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    mat = [[None] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            if c[y][x] != ".":
                col, m = p.PAL[c[y][x]]
                img.putpixel((x, y), col + (255,))
                mat[y][x] = m
    lum = {m: sum(v) for m, v in p.CONTOUR.items()}
    contour = {}
    for y in range(H):
        for x in range(W):
            if mat[y][x] is None:
                v = [(c[y + dy][x + dx], mat[y + dy][x + dx])
                     for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                     if 0 <= x + dx < W and 0 <= y + dy < H and mat[y + dy][x + dx]]
                clairs = [m for ch, m in v if ch not in p.SOMBRES]
                if clairs and len(clairs) == len(v):
                    contour[(x, y)] = p.CONTOUR[min(clairs, key=lambda k: lum[k])]
    # un contour en pointillés (morceaux isolés de 1 ou 2 pixels) fait des points noirs autour de
    # la silhouette : on ne garde que les tronçons d'au moins 3 pixels (8-connexité)
    vus = set()
    for depart in contour:
        if depart in vus:
            continue
        morceau, pile = [], [depart]
        vus.add(depart)
        while pile:
            x, y = pile.pop()
            morceau.append((x, y))
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    q = (x + dx, y + dy)
                    if q in contour and q not in vus:
                        vus.add(q)
                        pile.append(q)
        if len(morceau) >= 3:
            for q in morceau:
                img.putpixel(q, contour[q] + (255,))
    return ebarbe(img)


def ebarbe(img, seuil=300):
    """Retire les pixels sombres (somme RVB < seuil) qui dépassent de la silhouette :
    au plus un voisin opaque en 4-connexité (pointes, coins isolés)."""
    px = img.load()
    opaque = lambda x, y: 0 <= x < W and 0 <= y < H and px[x, y][3] > 0
    for _ in range(2):
        retire = [(x, y) for y in range(H) for x in range(W)
                  if opaque(x, y) and sum(px[x, y][:3]) < seuil
                  and sum(opaque(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))) <= 1]
        for q in retire:
            px[q] = (0, 0, 0, 0)
    return img


def ombre(img):
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(out).ellipse([12, PIEDS - 3, 35, PIEDS + 2], fill=(0, 0, 0, 70))
    out.alpha_composite(img)
    return out


def image(g, p, marge=0, ox=None):
    return ombre(rendu(nettoie(g, p), p, marge, ox))


# ======================= SORTIES =======================
def miroir(img):
    return img.transpose(Image.FLIP_LEFT_RIGHT)


def planche(frames, nom):
    n = len(frames["bas"])
    pl = Image.new("RGBA", (W * n, H * 4), (0, 0, 0, 0))
    for j, d in enumerate(ORDRE):
        for i, f in enumerate(frames[d]):
            pl.paste(f, (i * W, j * H))
    pl.save(OUT / f"{nom}.png")
    big = Image.new("RGBA", pl.size, FOND)
    big.alpha_composite(pl)
    big.resize((pl.width * G, pl.height * G), Image.NEAREST).save(OUT / f"{nom}_x{G}.png")


def gif(frames, nom, seq, duree):
    imgs = []
    for k in seq:
        c = Image.new("RGBA", (W * 4, H), FOND)
        for j, d in enumerate(ORDRE):
            c.alpha_composite(frames[d][k], (j * W, 0))
        imgs.append(c.resize((c.width * G, c.height * G), Image.NEAREST).convert("RGB"))
    imgs[0].save(OUT / f"{nom}.gif", save_all=True, append_images=imgs[1:], duration=duree, loop=0)


def construit(nom, p, marche, actions):
    """marche : {bas|haut|droite: [grilles neutre, A, B]} (une grille ou (grille, ox)) ;
    actions : {bas|haut|droite: fonction(etape) -> (grille, (x_main, y_main), marge[, ox])}.
    Gauche = miroir de droite. Écrit planches, gifs et positions de la main (repère du cadre)."""
    def img(e):
        g, ox = e if isinstance(e, tuple) else (e, None)
        return image(g, p, 0, ox)

    m = {d: [img(e) for e in v] for d, v in marche.items()}
    m["gauche"] = [miroir(f) for f in m["droite"]]
    planche(m, f"{nom}_sheet")
    gif(m, f"{nom}_walk", [0, 1, 0, 2], 160)

    act, mains = {}, {}
    for d, fn in actions.items():
        act[d], mains[d] = [], []
        for etape in (1, 2):
            g, (x, y), marge, *ox = fn(etape)
            ox = ox[0] if ox else None
            act[d].append(image(g, p, marge, ox))
            x0, y0 = origine(g, marge, ox)
            mains[d].append([x0 + x, y0 + y])
    act["gauche"] = [miroir(f) for f in act["droite"]]
    mains["gauche"] = [[W - 1 - x, y] for x, y in mains["droite"]]
    planche(act, f"{nom}_action")
    anim = {d: [m[d][0]] + act[d] for d in ORDRE}
    gif(anim, f"{nom}_action", [0, 1, 2, 2, 2, 1], 140)
    (OUT / f"{nom}_mains.json").write_text(
        "{\n" + ",\n".join(f' "{d}": {json.dumps(mains[d])}' for d in ORDRE) + "\n}\n")


# ======================= MOTIFS DE BRAS PARTAGÉS =======================
# Position de la main dans chaque motif (pour l'accroche de l'objet attrapé).
MAIN_MOTIF = {"BRAS_PROFIL_1": (8, 10), "BRAS_PROFIL_2": (18, 3), "BRAS_FACE_1": (4, 11),
              "BRAS_FACE_2": (5, 14), "BRAS_DOS_1": (8, 1), "BRAS_DOS_2": (4, 1)}


def pose_bras(g, nom, x, y, allonge=0):
    """Colle le motif de bras `nom` en (x, y) ; renvoie la position de la main dans la grille.
    allonge : pixels de manche ajoutés au bras tendu de profil (personnage plus large)."""
    motif = bras_profil_tendu(allonge) if nom == "BRAS_PROFIL_2" else globals()[nom]
    colle(g, motif, x, y)
    dx, dy = MAIN_MOTIF[nom]
    return x + dx + (allonge if nom == "BRAS_PROFIL_2" else 0), y + dy


def bras_profil_tendu(n=0):
    """BRAS_PROFIL_2 avec n pixels de manche en plus."""
    return [r[:2] + r[1] * n + r[2:] for r in BRAS_PROFIL_2]


def marge_droite(g, n):
    return [r + ["."] * n for r in g]


# Profil (regard à droite) : bras proche levé à 45° puis tendu à l'horizontale.
BRAS_PROFIL_1 = [
    "DDDa........",
    "CCCBa.......",
    "cCCCBa......",
    "BcCCCBa.....",
    ".BcCCCBa....",
    "..BcCCCBa...",
    "...BcCCCBa..",
    "....BcCCbBa.",
    ".....abBbBa.",
    "......kSLSs.",
    "......kSLLs.",
    ".......kSSs.",
    "........kk..",
]
BRAS_PROFIL_2 = [
    ".DDDDDDDDDDDDaa.....",
    "DCCCCCCCCCCCCbBzSS..",
    "CCCCCCCCCCCCcBbSLLs.",
    "cccccccccccccbBSLLLs",
    "BBBBBBBBBBBBBbBzSSs.",
    ".aaaaaaaaaaaaaakZZ..",
]
# Face : bras droit du perso (gauche de l'écran) tendu vers le joueur ; en vue 3/4,
# « vers le joueur » = plus bas à l'écran. La main passe devant la cuisse (peau sur
# pantalon sombre = lisible) et grossit un peu (raccourci).
BRAS_FACE_1 = [
    "DCCa....",
    "DCCBa...",
    "CCcBa...",
    "CCcBa...",
    "BCCcBa..",
    ".BCcBa..",
    ".BCcBa..",
    ".BCcBBa.",
    ".abBbBa.",
    ".kSLLSk.",
    "kSLLLSsk",
    "kSSSSssk",
    ".kSsssk.",
    "..kkkk..",
]
BRAS_FACE_2 = [
    "DCCa......",
    "DCCBa.....",
    "CCcBa.....",
    "CCcBBa....",
    "BCCcBa....",
    ".BCCcBa...",
    ".BCCcBa...",
    "..BCCcBa..",
    "..BCCcBa..",
    "...BCcBa..",
    "..abBbBaa.",
    "..kSLLSsk.",
    ".kSLLLLSsk",
    ".kSLLLSSsk",
    ".kSSSSSssk",
    "..kSsSssk.",
    "...kkkkk..",
]
# Dos : bras droit du perso (droite de l'écran) levé vers l'avant ;
# en vue 3/4, « devant » = plus haut à l'écran.
BRAS_DOS_1 = [
    ".......kSs",
    "......kSLSk",
    "......kSSsk",
    ".....abBba.",
    "....DCcBa..",
    "...DCCBa...",
    "..DCCcBa...",
    ".DCCcBa....",
    "DCCcBa.....",
]
BRAS_DOS_2 = [
    "...kSSk",
    "..kSLSsk",
    "..kSSssk",
    "..abBbba",
    "..DCcBa.",
    "..DCcBa.",
    "..DCcBa.",
    ".DCCcBa.",
    ".DCCBa..",
    "DCCcBa..",
    "DCCBa...",
]

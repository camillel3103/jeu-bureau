"""Appareil photo d'Héléna (niveau 4) : objet tenu en main + éclair du flash, et ancrage de la main.

Sorties :
- appareil_photo.png : 3 cases de 12x12 : appareil vu de face (objectif), appareil de profil, flash ;
- appareil_photo_x8.png : contrôle agrandi ;
- ../jeu/donnees/appareil.js : position de la main droite d'Héléna sur chaque frame de marche
  (planche collegue05_sheet.png, 3 colonnes x 4 lignes), détectée sur les pixels de peau des mains,
  et sur les frames « bras tendu » (collegue05_mains.json).
"""
import json
from pathlib import Path
from PIL import Image

ICI = Path(__file__).parent
CASE = 12

PAL = {
    "k": (34, 34, 40), "K": (62, 62, 72), "g": (128, 130, 140), "s": (196, 200, 208), "w": (250, 250, 255),
    "o": (92, 96, 108), "L": (70, 120, 176), "l": (150, 200, 236), "r": (210, 52, 44),
    "y": (255, 236, 120), "Y": (255, 255, 210),
}
FACE = [          # objectif vers le spectateur
    "............",
    "............",
    "............",
    "..ss........",
    ".kkkkkkkkk..",
    ".kwKkoook...",
    ".kKKoLlLok..",
    ".kKKoLLLok..",
    ".kKkkoookk..",
    "..kkkkkkk...",
    "............",
    "............",
]
PROFIL = [        # appareil de côté (objectif à droite)
    "............",
    "............",
    "............",
    "...ss.......",
    "..kkkkkk....",
    "..kKKKKkoo..",
    "..kKKrKkLl..",
    "..kKKKKkoo..",
    "..kkkkkk....",
    "............",
    "............",
    "............",
]
FLASH = [
    ".....y......",
    ".....y......",
    "..y..Y..y...",
    "...yYYYy....",
    "....YwY.....",
    "yyYYwwwYYyy.",
    "....YwY.....",
    "...yYYYy....",
    "..y..Y..y...",
    ".....y......",
    ".....y......",
    "............",
]

im = Image.new("RGBA", (CASE * 3, CASE), (0, 0, 0, 0))
for i, motif in enumerate((FACE, PROFIL, FLASH)):
    for y, ligne in enumerate(motif):
        for x, ch in enumerate(ligne):
            if ch in PAL:
                im.putpixel((i * CASE + x, y), PAL[ch] + (255,))
im.save(ICI / "appareil_photo.png")
im.resize((im.width * 8, im.height * 8), Image.NEAREST).save(ICI / "appareil_photo_x8.png")


# ---------- ancrage de la main droite d'Héléna sur la planche de marche ----------
def main_droite(fr, ligne):
    """Centre du groupe de pixels de peau de la main droite (sous la poitrine) d'une frame 48x64."""
    px = fr.load()
    pts = [(x, y) for y in range(40, 56) for x in range(48)
           if px[x, y][3] and px[x, y][0] > 170 and px[x, y][1] > 120 and px[x, y][2] > 90
           and px[x, y][0] > px[x, y][1] > px[x, y][2] and px[x, y][0] - px[x, y][2] > 50]
    # main droite : à gauche de l'image de face, à droite de dos ; de profil, la seule visible
    if ligne == 0:
        pts = [p for p in pts if p[0] < 24]
    elif ligne == 3:
        pts = [p for p in pts if p[0] >= 24]
    if not pts:
        return None
    return [round(sum(p[0] for p in pts) / len(pts)), max(p[1] for p in pts)]


planche = Image.open(ICI / "collegue05_sheet.png").convert("RGBA")
DIRS = ["bas", "gauche", "droite", "haut"]
marche = {d: [main_droite(planche.crop((c * 48, l * 64, c * 48 + 48, l * 64 + 64)), l) for c in range(3)]
          for l, d in enumerate(DIRS)}
tendu = json.loads((ICI / "collegue05_mains.json").read_text())
sortie = ICI.parent / "jeu" / "donnees" / "appareil.js"
sortie.write_text(
    "// Généré par sprites/appareil_photo.py : ne pas modifier à la main.\n"
    "// Main droite d'Héléna (pixels du cadre 48x64, bas de la main) : marche[dir][colonne], tendu[dir][frame].\n"
    f"window.APPAREIL = {json.dumps({'case': CASE, 'marche': marche, 'tendu': tendu}, separators=(',', ':'))};\n")
print(marche)

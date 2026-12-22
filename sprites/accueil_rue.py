"""Écran d'accueil, version fine : la rue d'ECB à 36 px par mètre, pour que les collègues (48 x 64) y arrivent à pied.

Même décor que accueil.py (façade d'ECB et voisins), redessiné trois fois plus fin par teaser.py (toile_fine :
rectangles agrandis x3, textures tirées pixel par pixel, rives et « ECB » repeints à la résolution fine), sur toute
la largeur de l'écran d'accueil (192 px de l'accueil -> 576 px). Le ciel et le logo restent à 12 px/m (accueil.py).

Relancer ce fichier (après accueil.py et teaser.py) pour régénérer :
  - accueil_decor.png (576 x 696, ciel transparent) + aperçu accueil_decor_x2.png ;
  - accueil_rue.png : atlas (vantail ouvert de la porte vitrée, Jérémie sur sa trottinette, regard à droite, et la
    trottinette seule, quand il en descend) ; ancre des trottinettes : (24, 66), roues au sol ;
  - ../jeu/donnees/accueil_rue.js : repères en px fins (porte, trottoir, vitres éclairées, rectangles de l'atlas).
"""
import json
from pathlib import Path

from PIL import Image

import accueil as A
import teaser as TZ
import route as R

ICI = Path(__file__).parent
JEU = ICI.parent / "jeu" / "donnees"
K = TZ.K                    # 3
L, H = A.L * K, A.H * K     # 576 x 696 (A.L vaut 192 avant que toile_fine ne l'élargisse)


def decor():
    t = TZ.toile_fine()
    return t.im.crop((TZ.OX * K, 0, TZ.OX * K + L, H))


def jeremie_trottinette():
    """Jérémie (collegue11), profil regard à droite à l'arrêt, posé sur la trottinette de Guillaume (route.py)."""
    planche = Image.open(ICI / "collegue11_sheet.png").convert("RGBA")
    fig = planche.crop((0, 2 * 64, 48, 3 * 64))              # ligne « droite », colonne neutre
    # l'ombre de la planche (sous les pieds) disparaît : la trottinette porte la sienne
    px = fig.load()
    for y in range(59, 64):
        for x in range(48):
            r, g, b, a = px[x, y]
            if 0 < a < 255:
                px[x, y] = (0, 0, 0, 0)
    return R.trottinette(fig)


def main():
    l0 = A.L
    dec = decor()
    A.L = l0
    dec.save(ICI / "accueil_decor.png")
    dec.resize((dec.width * 2, dec.height * 2), Image.NEAREST).save(ICI / "accueil_decor_x2.png")

    sol = A.SOL * K                                            # 462 : pied des façades
    porte = [69 * K, (A.SOL - 23) * K, 27, sol - (A.SOL - 23) * K]   # vantail central droit de la porte vitrée
    sprites = {"porte": TZ.porte_ouverte(porte[2], porte[3]), "trot_jeremie": jeremie_trottinette(),
               "trot_vide": R.trottinette(Image.new("RGBA", (48, 64), (0, 0, 0, 0)))}
    places, x = {}, 0
    for nom, im in sprites.items():
        places[nom] = [x, 0, im.width, im.height]
        x += im.width + 2
    atlas = Image.new("RGBA", (x, max(im.height for im in sprites.values())), (0, 0, 0, 0))
    for nom, im in sprites.items():
        atlas.paste(im, tuple(places[nom][:2]))
    atlas.save(ICI / "accueil_rue.png")
    atlas.resize((atlas.width * 3, atlas.height * 3), Image.NEAREST).save(ICI / "accueil_rue_x3.png")

    _, vitres = A.facade()
    donnees = {
        "l": L, "h": H, "k": K, "sol": sol, "pxParM": 12 * K,
        "trottoir": [sol, (A.SOL + 7) * K],                    # dalles du trottoir (haut, bas avant la bordure)
        "chaussee": (A.SOL + 9) * K,
        "porte": porte,
        "sprites": places,
        "vitres": [{"nom": n, "x": vx * K, "y": vy * K, "l": w * K, "h": h * K} for n, vx, vy, w, h in vitres],
    }
    JEU.mkdir(parents=True, exist_ok=True)
    (JEU / "accueil_rue.js").write_text(
        "// Généré par sprites/accueil_rue.py : ne pas modifier à la main.\n"
        "window.ACCUEIL_RUE = " + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print("décor", dec.size, "atlas", atlas.size)


if __name__ == "__main__":
    main()

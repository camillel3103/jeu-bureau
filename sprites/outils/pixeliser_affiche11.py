"""Affiche du niveau 11 (« Mortal Chantier : St Aaron ») -> module sprites/affiche_niveau11.py (palette + texte).

Usage :
  python3 -I pixeliser_affiche11.py <affiche.jpeg> > ../affiche_niveau11.py
L'image d'origine (illustration fournie par Camille) n'est JAMAIS versionnée ; seul le texte produit l'est.

Méthode de outils/pixeliser_affiche.py (réduction BOX à 192 x 256, palette par k-means de 40 couleurs), avec le
gabarit propre à cette affiche de borne d'arcade : les textes génériques (bandeau du haut, « SUPER ACTION
SERIES », « ARCADE », phrase du bas) restent tels quels ; les marques sont remplacées par la parodie « ECB »
(décision de Camille du 2026-12-17, reprise pour les affiches suivantes) :
  - logo en bas à gauche : pastille rouge « ECB » ;
  - sceau doré en bas à droite : « OFFICIAL » / « ECB » (pastille rouge) / « QUALITY ».
"""
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from pixeliser_photo import kmeans, SYMBOLES  # noqa: E402
from pixeliser_affiche import ecrire57, ecrire35, largeur57  # noqa: E402

LARG, HAUT, K = 192, 256, 40


def main():
    img = Image.open(sys.argv[1]).convert("RGB").resize((LARG, HAUT), Image.BOX)
    a = np.asarray(img).copy()
    pal, lab = kmeans(a.reshape(-1, 3), K)
    q = pal[lab].reshape(HAUT, LARG, 3).astype(np.uint8)

    NOIR, BLANC, CREME = np.array([22, 18, 20]), np.array([250, 248, 240]), np.array([246, 236, 206])
    OR = np.array([196, 160, 72])
    ROUGE_LOGO = np.array([200, 28, 36])

    # logo en bas à gauche : pastille rouge cerclée de blanc, « ECB » en blanc (à la place du logo d'origine)
    l, t_, r, b = 3, 232, 21, 250
    # effacer d'abord le logo d'origine (cadre « ARCADE CLASSIC » de la 2e version, plus large que la pastille)
    q[241:254, 3:30] = q[248, 31]
    q[t_ - 1:b + 2, l - 1:r + 2] = NOIR
    q[t_:b + 1, l:r + 1] = BLANC
    q[t_ + 1:b, l + 1:r] = ROUGE_LOGO
    ecrire57(q, (l + r + 1 - largeur57("ECB")) // 2, t_ + 6, "ECB", BLANC)
    # sceau doré : bord or, intérieur crème, OFFICIAL / pastille ECB / QUALITY
    cx, cy = 172, 236
    yy, xx = np.mgrid[0:HAUT, 0:LARG]
    dist = (xx - cx) ** 2 + (yy - cy) ** 2
    q[dist <= 18.5 ** 2] = OR
    q[dist <= 17 ** 2] = CREME
    ecrire35(q, cx - 15, cy - 9, "OFFICIAL", NOIR)
    q[cy - 3:cy + 4, cx - 9:cx + 10] = ROUGE_LOGO
    ecrire35(q, cx - 5, cy - 2, "ECB", BLANC)
    ecrire35(q, cx - 13, cy + 5, "QUALITY", NOIR)

    cols = []
    for c in map(tuple, q.reshape(-1, 3).tolist()):
        if c not in cols:
            cols.append(c)
    assert len(cols) <= len(SYMBOLES), len(cols)
    sym = {c: SYMBOLES[i] for i, c in enumerate(cols)}
    print('"""Affiche du niveau 11 (« Mortal Chantier : St Aaron »), 192 x 256, en gros pixels.')
    print()
    print("Générée par outils/pixeliser_affiche11.py depuis l'illustration fournie par Camille (jamais versionnée),")
    print("marques d'origine (logo, sceau) remplacées par une parodie ECB. Retouchable en texte.")
    print("Relancer ce fichier pour régénérer affiche_niveau11.png (1x) et affiche_niveau11_x4.png.")
    print('"""')
    print("from pathlib import Path")
    print("from PIL import Image")
    print()
    print("ICI = Path(__file__).parent")
    print("PAL = {" + ", ".join(f'"{sym[c]}": {c}' for c in cols) + "}")
    print('PIXELS = """')
    for y in range(HAUT):
        print("".join(sym[tuple(int(v) for v in q[y, x])] for x in range(LARG)))
    print('"""')
    print()
    print()
    print("def main():")
    print("    lignes = PIXELS.strip().split(\"\\n\")")
    print("    im = Image.new(\"RGB\", (len(lignes[0]), len(lignes)))")
    print("    im.putdata([PAL[c] for l in lignes for c in l])")
    print("    im.save(ICI / \"affiche_niveau11.png\")")
    print("    im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(ICI / \"affiche_niveau11_x4.png\")")
    print()
    print()
    print('if __name__ == "__main__":')
    print("    main()")


if __name__ == "__main__":
    main()

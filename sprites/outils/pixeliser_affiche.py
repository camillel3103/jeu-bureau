"""Affiche du niveau 7 (« Super Urgence : Le Rosais ») -> module sprites/affiche.py (palette + texte).

Usage :
  python3 -I pixeliser_affiche.py <affiche.jpeg> > ../affiche.py
  python3 -I pixeliser_affiche.py <image.jpeg> <nom> "<titre>" > ../<nom>.py   (même gabarit de jaquette ;
  utilisé pour les jaquettes du niveau 8 : jaquette1, jaquette2)
L'image d'origine (illustration fournie par Camille) n'est JAMAIS versionnée ; seul le texte produit
l'est, comme pour les souvenirs du niveau 5.

Méthode : réduction par moyenne de blocs (BOX) à 192 x 256, palette par k-means (40 couleurs, même
distance que pixeliser_photo.py), puis les marques de la console d'origine sont remplacées par une
parodie réécrite en police pixel (décision de Camille du 2026-12-17) :
  - bandeau du haut : « ECB ENTERTAINMENT SYSTEM » ;
  - référence en haut à droite : « ECB-SU-FRA » / « REV-A » ;
  - logo rouge en bas à gauche : « ECB » ;
  - sceau doré en bas à droite : « OFFICIAL » / « ECB » (pastille rouge) / « QUALITY ».
"""
import sys
import numpy as np
from PIL import Image

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from pixeliser_photo import kmeans, SYMBOLES  # noqa: E402

LARG, HAUT, K = 192, 256, 40
P57 = {
    "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    "C": [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "I": ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    "M": ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
    "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    "S": [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "Y": ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
}
P35 = {
    "A": "010101111101101", "B": "110101110101110", "C": "011100100100011", "E": "111100110100111",
    "F": "111100110100100", "I": "111010010010111", "L": "100100100100111", "O": "010101101101010",
    "Q": "010101101111011", "R": "110101110101101", "S": "011100010001110", "T": "111010010010010",
    "U": "101101101101111", "V": "101101101101010", "Y": "101101010010010", "-": "000000111000000",
}


def largeur57(txt):
    return sum(len(P57[c][0]) + 1 for c in txt) - 1


def ecrire57(a, x, y, txt, coul):
    for c in txt:
        g = P57[c]
        for j, ligne in enumerate(g):
            for i, v in enumerate(ligne):
                if v == "#":
                    a[y + j, x + i] = coul
        x += len(g[0]) + 1


def ecrire35(a, x, y, txt, coul):
    for c in txt:
        for j in range(5):
            for i in range(3):
                if P35[c][j * 3 + i] == "1":
                    a[y + j, x + i] = coul
        x += 4


def main():
    nom = sys.argv[2] if len(sys.argv) > 2 else "affiche"
    titre = sys.argv[3] if len(sys.argv) > 3 else "Affiche du niveau 7 (« Super Urgence : Le Rosais »)"
    img = Image.open(sys.argv[1]).convert("RGB").resize((LARG, HAUT), Image.BOX)
    a = np.asarray(img).copy()
    pal, lab = kmeans(a.reshape(-1, 3), K)
    q = pal[lab].reshape(HAUT, LARG, 3).astype(np.uint8)

    ROUGE = np.median(a[1:3, 20:170].reshape(-1, 3), axis=0).astype(np.uint8)
    NOIR, BLANC, CREME = np.array([22, 18, 20]), np.array([250, 248, 240]), np.array([246, 236, 206])
    GRIS = np.array([150, 150, 150])
    ROUGE_LOGO = np.array([200, 28, 36])

    # bandeau du haut
    q[2:14, 2:190] = ROUGE
    t = "ECB ENTERTAINMENT SYSTEM"
    ecrire57(q, (LARG - largeur57(t)) // 2, 5, t, NOIR)
    # référence en haut à droite (fond sombre de la jaquette)
    fond = np.median(q[17:28, 158:188].reshape(-1, 3), axis=0).astype(np.uint8)
    q[17:29, 158:188] = fond
    ecrire35(q, 186 - 39, 17, "ECB-SU-FRA", GRIS)
    ecrire35(q, 186 - 19, 24, "REV-A", GRIS)
    # logo en bas à gauche : pastille rouge cerclée de blanc, « ECB » en blanc
    l, t_, r, b = 4, 240, 47, 251
    q[t_:b + 1, l:r + 1] = BLANC
    q[t_ + 1:b, l + 1:r] = ROUGE_LOGO
    for (x, y) in ((l, t_), (r, t_), (l, b), (r, b)):
        q[y, x] = NOIR
    ecrire57(q, (l + r + 1 - largeur57("ECB")) // 2, t_ + 2, "ECB", BLANC)
    # sceau doré : intérieur crème, OFFICIAL / pastille ECB / QUALITY
    cx, cy, rr = 165, 234, 13.5
    yy, xx = np.mgrid[0:HAUT, 0:LARG]
    q[(xx - cx) ** 2 + (yy - cy) ** 2 <= rr ** 2] = CREME
    ecrire35(q, cx - 15, cy - 10, "OFFICIAL", NOIR)
    q[cy - 3:cy + 4, cx - 9:cx + 10] = ROUGE_LOGO
    ecrire35(q, cx - 5, cy - 2, "ECB", BLANC)
    ecrire35(q, cx - 13, cy + 5, "QUALITY", NOIR)

    # palette finale (couleurs du k-means + couleurs des textes) et une lettre par pixel
    cols = []
    for c in map(tuple, q.reshape(-1, 3).tolist()):
        if c not in cols:
            cols.append(c)
    assert len(cols) <= len(SYMBOLES), len(cols)
    sym = {c: SYMBOLES[i] for i, c in enumerate(cols)}
    print(f'"""{titre}, 192 x 256, en gros pixels.')
    print()
    print("Générée par outils/pixeliser_affiche.py depuis l'illustration fournie par Camille (jamais versionnée),")
    print("marques de la console d'origine remplacées par une parodie ECB. Retouchable en texte.")
    print(f"Relancer ce fichier pour régénérer {nom}.png (1x) et {nom}_x4.png.")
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
    print(f"    im.save(ICI / \"{nom}.png\")")
    print(f"    im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(ICI / \"{nom}_x4.png\")")
    print()
    print()
    print('if __name__ == "__main__":')
    print("    main()")


if __name__ == "__main__":
    main()

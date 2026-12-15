"""Exporte pour le jeu les données des personnages : prénoms et ancrage de la main.

Lit sprites/collegueNN_mains.json (produits par les scripts collegueNN.py) et écrit
jeu/donnees/persos.js (lisible aussi en file://, contrairement à un fetch de JSON).
Prénoms : docs/conception.md §6. Relancer après tout changement des planches « _action ».
"""
import json
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
PRENOMS = ["Jean-Michel", "Alexandre", "Adelson", "Florent", "Héléna", "Marc", "Eric",
           "Alexandre K", "Chrystelle", "Christina", "Jérémie", "Guillaume", "Michel", "Camille", "Arnaud"]

persos = []
for i, prenom in enumerate(PRENOMS, 1):
    mains = json.loads((RACINE / "sprites" / f"collegue{i:02d}_mains.json").read_text())
    persos.append({"id": f"collegue{i:02d}", "prenom": prenom, "mains": mains})
(RACINE / "jeu" / "donnees" / "persos.js").write_text(
    "// Généré par jeu/export_persos.py : ne pas modifier à la main.\n"
    "// mains : position de la main (x, y dans le cadre 48x64) pour les 2 frames de « tendre le bras ».\n"
    f"window.PERSOS = {json.dumps(persos, ensure_ascii=False, separators=(',', ':'))};\n")
print(len(persos), "personnages")

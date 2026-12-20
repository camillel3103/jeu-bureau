# Jeu bureau

Jeu d'aventure 2D rétro dans les bureaux du BE. Voir `docs/conception.md` et `CLAUDE.md`.

Régénérer les images :

```bash
python3 sprites/collegue01.py   # idem collegue02.py ... collegue15.py
python3 maps/rdc_map.py
python3 maps/etage_map.py   # après rdc_map.py (fond estompé)
```

Les scripts de cartes régénèrent aussi les données du jeu (`jeu/donnees/`).

Jouer : ouvrir `jeu/index.html` (écran d'accueil ; voir `jeu/LISEZMOI.md`).

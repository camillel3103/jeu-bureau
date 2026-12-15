# Prototype de jouabilité

Un personnage (collegue01) se déplace sur la carte du RDC et passe à l'étage par l'escalier
hélicoïdal (et inversement). Aucun moteur externe : HTML + Canvas 2D + JS, sans dépendance.

## Lancer

- Ouvrir `jeu/index.html` dans un navigateur (double-clic, fonctionne aussi en `file://`).
- Ou, pour tester sur téléphone sur le réseau local : à la racine du dépôt,
  `python3 -m http.server 8000`, puis ouvrir `http://<ip-du-pc>:8000/jeu/`.

## Commandes

| | PC | Tactile |
|---|---|---|
| Se déplacer (8 directions) | flèches, ZQSD (AZERTY) ou WASD | joystick transparent en bas à gauche (analogique) |
| Super-pouvoir | Espace ou Maj | bouton en bas à droite (jauge de recharge) |
| Changer de niveau | marcher au centre de l'escalier hélicoïdal | idem |

Le super-pouvoir est **provisoire** : « coup de boost café », vitesse x1,8 pendant 2,5 s,
recharge 5 s. Il sert à valider le bouton ; le vrai pouvoir dépendra du personnage.

Paramètres d'URL : `?tactile=1` force les commandes tactiles sur PC (souris), `?debug=1` affiche
les zones bloquées (rouge), la zone de déclenchement de l'escalier et la boîte de collision.

## Données (générées, ne pas modifier à la main)

`jeu/donnees/` est produit par `maps/rdc_map.py` et `maps/etage_map.py` (fonction `export_jeu`
de `maps/rendu3d.py`) :

- `<niveau>.js` : grille de collision (cases de 4 px = 6,25 cm), calques d'objets, escalier, départ ;
- `<niveau>_objets.png` : atlas des calques d'objets. Chaque objet de la file de dessin est
  capturé à part (pixels modifiés, hors ombre) ; le jeu le redessine par-dessus le personnage
  quand celui-ci est derrière (pieds plus haut que la clé de profondeur de l'objet) ;
- `<niveau>_collisions.png` : contrôle visuel des zones bloquées (rouge) sur la carte.

Bloqué : murs et leurs faces visibles, vitrages, mobilier (empreinte au sol déclarée par
`bloque()` dans les primitives de `rendu3d.py`), zones hors jeu (vide de l'étage, partie basse
de l'étage, clôtures, chaussée, porte de garage fermée). Le disque de l'escalier et un palier
à l'est restent praticables. Le personnage a une boîte de collision de 13 x 7 px aux pieds.

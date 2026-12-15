# Jeu bureau — consignes pour Claude

Jeu d'aventure 2D rétro (vue de dessus 3/4, style action-aventure 16 bits) dont l'action se passe
dans les locaux d'un bureau d'études structure / suivi de chantier. Les personnages sont les
collègues. Ton humoristique, private jokes, quêtes. Jeu destiné à être partagé aux collègues.

Langue du projet : français (code commenté en français, noms de fichiers en français sans accents).

## Où est quoi

- `docs/conception.md` : document de conception (pitch, structure, personnages, quêtes, idées).
  **Le lire avant tout travail de fond** ; y reporter toute décision de conception.
- `docs/decisions.md` : journal daté des décisions prises (une ligne par décision).
- `sprites/` : générateurs Python des personnages + planches produites.
  - `sprite32.py` : moteur de sprites 32x40 (référence actuelle) + collègue n°1.
  - `perso_test.py` : ancien test 16x24 (abandonné, gardé pour mémoire).
- `maps/` : générateurs des cartes + images produites.
  - `rendu3d.py` : moteur commun (conversion plan -> carte, murs 3/4, mobilier, file de dessin,
    image quadrillée). Toute évolution du style se fait ici, pour les deux niveaux.
  - `rdc_map.py` : carte du rez-de-chaussée (depuis le plan d'archi, tourné de 90° horaire).
  - `etage_map.py` : carte de l'étage, même repère que le RDC (superposition au pixel près).
    Utilise `rdc_map.png` estompé en fond : **lancer `rdc_map.py` avant `etage_map.py`**.
- `jeu/` : prototype jouable (HTML + Canvas + JS sans dépendance), voir `jeu/LISEZMOI.md`.
  - `jeu.js` : boucle, déplacement, collisions, escalier, commandes clavier et tactiles.
  - `donnees/` : **généré** par les scripts de cartes (collisions, calques de profondeur des objets).
    Tout nouvel objet dessiné doit déclarer son empreinte au sol (`bloque()`, automatique pour
    `box3d` et les primitives de `rendu3d.py`) et passer par la file `add()` ou `capture()` pour
    avoir son calque de profondeur.

## Conventions graphiques (validées)

- **Échelle** : 64 px = 1 m ; tuile de 16 px = 25 cm.
- **Personnages** : 32x40 px, style chibi (grosse tête), contour « sélectif » teinté par matière
  (pas de noir pur), 3-4 tons par matière, lumière venant du haut-gauche, ombre portée ovale au sol.
  Planche : 3 colonnes (neutre, pas A, pas B) x 4 lignes (bas, gauche, droite, haut).
  Cycle de marche : neutre, A, neutre, B.
- **Cartes** : vue 3/4 : murs blancs avec face visible sous chaque mur (FACE_H = 18 px, plinthe),
  sol gris clair uni au RDC (pas de joints), moquette bleu-vert à l'étage (rares pixels gris), mobilier en volume (dessus décalé vers le haut de sa hauteur
  + face avant), ombre portée par assombrissement du sol, objets dessinés triés par bas d'empreinte.
  Objets adossés à un mur nord : posés au pied de la face (`face_bottom`). Écrans : dalle visible
  seulement quand l'utilisateur regarde vers le haut. Pas de tapis, pas de portes intérieures
  (portes dynamiques éventuelles plus tard, côté moteur).
- Tout le pixel art est **généré par script** (texte -> pixels). Ne pas retoucher les PNG à la main :
  modifier le script et régénérer. Vérifier visuellement le rendu (crop agrandi) avant de livrer.
- Livrer à l'utilisateur les versions agrandies (x2 à x8) ; la version 1x sert au moteur.

## Cartes : repères

- Conversion plan -> carte dans `rendu3d.py` : `U(y)`, `V(x)` (pixels du plan RDC d'origine, ~2,707 cm/px).
- Plan d'étage (~1,536 cm/px) ramené au plan RDC par `XE()` / `YE()` dans `etage_map.py`, calage
  vérifié sur les velux communs aux deux plans.
- Étage : vide au-dessus de l'accueil (RDC estompé visible), faux-plafonds du RDC vus d'en haut en
  blanc, garde-corps vitrés. La partie basse de l'étage (autres bureaux, accès par l'escalier droit
  du sas) est hors jeu : damier sombre ; les deux cartes gardent la même taille (640x2080).
- Orientation : jardin/terrasse en haut, boulevard en bas.
- `rdc_grille.png` : quadrillage 1 m, cases notées « ligne.colonne » (ex. 9.2). L'utilisateur
  désigne les éléments à modifier avec ces repères.
- L'escalier hélicoïdal est dessiné au même endroit sur les deux cartes (changement de niveau).
  L'escalier droit du sas mène à d'autres bureaux, hors carte.

## Règles de contenu (jeu partagé)

- Chaque collègue représenté doit valider son personnage et les blagues qui le concernent.
  Humour sur les situations du métier plutôt que sur les défauts des personnes.
- Aucun vrai nom de client, de maître d'ouvrage ou de projet.
- **Ne jamais committer de photos des collègues** : elles servent seulement de référence en
  conversation. Les personnages sont désignés par un numéro (`collegue01`…) tant que l'utilisateur
  n'a pas décidé des noms affichés.

## Technique

- Jeu web jouable dans le navigateur, PC au clavier + mobile. Prototype actuel en Canvas 2D sans
  dépendance (`jeu/`) ; le passage à Phaser reste possible si le jeu grossit.
- Position d'un personnage = ses pieds ; profondeur = ordonnée des pieds, comparée à la clé
  (bas d'empreinte) des calques d'objets.
- Gyroscope (DeviceOrientationEvent) envisagé pour quelques mini-jeux seulement, avec repli clavier ;
  iOS exige `requestPermission()` sur un geste utilisateur, et HTTPS.
- Hébergement à décider (GitHub Pages exige un dépôt public sur un compte gratuit).

## Organisation du travail

- Une session = un thème (graphismes, cartes, scénario, moteur…). Le contexte d'une session à
  l'autre passe par ces fichiers, pas par l'historique de conversation : mettre à jour
  `docs/conception.md` / `docs/decisions.md` en fin de travail.

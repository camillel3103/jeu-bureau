# Journal des décisions

- 2026-12-13 : jeu web (navigateur), partage par lien ; gyroscope réservé à quelques mini-jeux, avec repli clavier.
- 2026-12-13 : pixel art généré par script ; personnages en 32x40 style chibi 16 bits (abandon du 16x24).
- 2026-12-14 : échelle 64 px/m, tuile 16 px = 25 cm ; carte RDC tournée de 90° horaire (jardin en haut).
- 2026-12-14 : projet déplacé dans un dépôt privé dédié `jeu-bureau`, une session par thème.
- 2026-12-14 : carte RDC v2 : angles arrondis des cloisons respectés (réunion, bureau du dirigeant, douche), portes ouvertes dessinées, mobilier et décor détaillés.
- 2026-12-14 : carte RDC v3 en vue 3/4 (murs blancs à faces de 18 px), sol gris uni, sans tapis ni portes intérieures ; kitchenette noire et sas WC (lave-mains, placard ballon ECS) refaits d'après le plan zoomé.
- 2026-12-14 : moteur de rendu commun `maps/rendu3d.py` ; carte de l'étage dans le même repère que le RDC (moquette bleu-vert, vide sur l'accueil avec RDC estompé, 4 postes supprimés et îlot décalé de 80 cm).
- 2026-12-14 : partie basse de l'étage (autres bureaux, escalier droit du sas) hors carte ; cartes RDC et étage de même taille.
- 2026-12-14 : repro de l'étage conservée (traceur, plieuse, découpeuse) ; terrasse en béton confirmée (les lignes rouges du plan étaient d'anciennes lames bois, inexistantes).
- 2026-12-15 : prototype jouable `jeu/` en Canvas 2D sans dépendance (pas de Phaser pour l'instant) ; ouvrable en `file://`.
- 2026-12-15 : collisions et calques de profondeur générés par les scripts de cartes (`bloque()`, capture de la file de dessin) ; cartes PNG inchangées.
- 2026-12-15 : commandes tactiles : joystick transparent en bas à gauche, bouton super-pouvoir en bas à droite ; clavier flèches/ZQSD/WASD + Espace.
- 2026-12-15 : changement de niveau en marchant au centre de l'escalier hélicoïdal ; super-pouvoir provisoire = boost de vitesse.

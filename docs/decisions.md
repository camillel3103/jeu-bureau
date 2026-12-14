# Journal des décisions

- 2026-12-13 : jeu web (navigateur), partage par lien ; gyroscope réservé à quelques mini-jeux, avec repli clavier.
- 2026-12-13 : pixel art généré par script ; personnages en 32x40 style chibi 16 bits (abandon du 16x24).
- 2026-12-14 : échelle 64 px/m, tuile 16 px = 25 cm ; carte RDC tournée de 90° horaire (jardin en haut).
- 2026-12-14 : projet déplacé dans un dépôt privé dédié `jeu-bureau`, une session par thème.
- 2026-12-14 : action « tendre le bras » = 2 frames par direction (mi-course, tendu), droite = miroir de gauche ; ancrage de la main exporté en JSON.
- 2026-12-14 : abandon du chibi 32x40 (trop rétro) ; personnages détaillés en cadre 48x64 (figure ~26x60), d'après une référence fournie par l'utilisateur, extraite en texte par script.
- 2026-12-14 : collègue 2 en pull ocre (au lieu de la chemise blanche de la référence).
- 2026-12-14 : échelle 64 px/m confirmée avec les personnages détaillés (vérifiée en situation dans le pôle chantier).
- 2026-12-14 : portraits de dialogue 64x81, 6 expressions par personnage : neutre, peur, surprise, colere, pleurs, joie.
- 2026-12-14 : liste des 15 collègues et de leurs rôles arrêtée (voir conception.md §7) ; fichiers toujours numérotés collegueNN.
- 2026-12-14 : moteur commun perso48.py ; lettres à rôle fixe pour partager les motifs (bras tendus) entre personnages.
- 2026-12-14 : références de résolution différente rééchantillonnées pour une largeur de tête commune (~26 px) ; portraits calés en bas dans 64x81.
- 2026-12-14 : collègue 1 (Jean-Michel) refait en style détaillé d'après sa planche de référence ; chibi abandonné.
- 2026-12-14 : 7e expression facultative « dormir » et pose « endormi debout » (Adelson) pour les besoins du scénario ; le zZ est un effet partagé (effets.py), ancré par un JSON, pas dessiné dans le sprite.
- 2026-12-14 : extraction des portraits : les éléments étroits de la planche (zZ, annotations) sont ignorés ; larmes bleues seulement pour les expressions listées (cernes violettes conservées).
- 2026-12-14 : portraits trop hauts (référence cadrée serré) : extraits plus étroits pour tenir dans 81 px, puis recentrés dans 64 (Florent : 62 de large).
- 2026-12-14 : tailles des personnages : la largeur de tête est commune (~26 px) ; la hauteur suit la référence (Héléna ~55 px, plus petite que les autres).
- 2026-12-14 : nettoyage de silhouette dans perso48 (contour en pointillés et pixels sombres en pointe retirés), appliqué à tous les personnages.

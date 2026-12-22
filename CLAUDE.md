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
  - `perso48.py` : **moteur des personnages détaillés 48x64** (rendu, contour, nettoyage, planches,
    gifs, motifs de bras partagés). Rôles des lettres communs : haut `a b B c C D`, peau `k Z z s S L`,
    pantalon `q Q R`, chaussures `o O P`, cheveux `h H i I`.
  - `collegueNN.py` : un personnage (palette, vues en texte, retouches, poses) ; produit
    `_sheet.png` (marche), `_action.png` (tendre le bras), `_mains.json` (ancrage de la main).
    Faits : `collegue01.py` (Jean-Michel), `collegue02.py` (Alexandre ; profil : 3e frame avec la tête de la 1re via `haut_commun()`), `collegue03.py` (Adelson,
    vue de marche de profil retournée (elle regardait à gauche), pas B = pas A ombrage inversé ;
    avec en plus la pose « endormi debout » : `_dodo.png` 2 frames de respiration + `_dodo.json` = ancrage du zZ).
  - `collegue04.py` (Florent) : cheveux blonds séparés de la peau par une règle de teinte avant
    le k-means (G-B > R-G : cheveux), k-means ensuite par matière.
  - `collegue05.py` (Héléna) : référence sans profil à l'arrêt -> profil debout reconstruit,
    2e pas = 2e vue de marche avec la tête du 1er pas (`haut_commun()`, mèche stable).
  - `collegue06.py` (Marc) : profils en miroir, profil debout reconstruit ; 2e pas = 1er pas avec
    ombrage des jambes inversé (la 2e vue de marche, au contour trop différent, n'est plus utilisée).
  - `collegue07.py` (Eric) : comme Héléna (buste du 1er pas recopié sur le 2e) ; carrure large (~35 px).
  - `collegue08.py` (Alexandre K) : silhouette élancée -> tête ~23 px pour tenir en ~60 px de haut ;
    profil de gauche (pas court) retourné = profil neutre.
  - `collegue09.py` (Chrystelle) : pull de Noël jacquard classé par familles de couleur (noir, vert,
    crème, bordeaux, rouge, vieux rose) ; profils en miroir (profil debout reconstruit).
    Portraits : 46 couleurs + 12 tons propres au pull, resaturé (motif brouillé par le moyennage).
  - `collegue10.py` (Christina) : carrure large (34 px) ; profils en miroir (profil debout reconstruit) ;
    référence de face/dos avec un pied levé -> jambe gauche refaite en miroir de la droite.
    Portraits : peur repris de l'extraction sans bleus (iris bleuis), liseré clair des bords du pull retiré.
  - `collegue11.py` (Jérémie) : cheveux gris et chemise bleue ; boutons classés à part (sinon ils
    deviennent le reflet D) ; profils en miroir ; de dos, pied levé -> jambe droite en miroir.
    Portraits : extraction sans bleus, larmes et sueur reprises seulement sur la peau.
  - `collegue12.py` (Guillaume, « le mage glacé ») : bâton (attente de fer à béton) non extrait,
    redessiné par gabarit (`baton()` : crosse, fût crénelé, retour en pied) identique sur toutes les
    frames, derrière la main qui le tient ; bras tendu = bras libre (motifs partagés en miroir de face
    et de dos) ; profil : pieds sous la robe redessinés. Portraits : « BAEL » réécrit en police 3x5
    sur le grimoire, souffle glacé redessiné (trop clair, mangé par le détourage).
  - `collegue13.py` (Michel) : t-shirt à manches courtes -> `manche_courte()` repasse en peau
    l'avant-bras des motifs de bras partagés (à réutiliser pour tout haut à manches courtes) ;
    profils en miroir ; de dos, jambe droite en miroir. Portraits : comme Jérémie.
    Profil (aussi Camille, Arnaud) : `front_propre()` éclaircit le bord avant du visage (bande brune
    de l'extraction), le contour du rendu suffit.
  - `collegue14.py` (Camille) : chemise blanche à pois : chemise lissée avant le k-means, pois reposés
    en trame régulière (`pois()`) ; manches courtes ; profils en miroir ; face et dos, jambe gauche en miroir.
    Portraits : `fond=strict` (chemise blanche collée au fond blanc), 58 px de large recadrés à 81 lignes.
  - `collegue15.py` (Arnaud) : chemise manches retroussées (`manche_courte()` avec manche plus longue) ;
    profils en miroir ; face et dos, jambe gauche en miroir. Portraits : 64 px recadrés à 81 lignes.
  - `ancien01_portraits.py` (Vincent, ancien collègue appelé en visio au niveau 2) : portraits seuls,
    3 expressions de référence (neutre, surprise, joie), les 3 autres cases remplies par la plus proche.
    Anciens collègues : fichiers `ancienNN_portraits.py`, pas de sprite de marche.
    `ancien02_portraits.py` (Sébastien, ami de Florent, appelé au niveau 5) : 6 expressions.
  - `souvenirs.py` (niveau 5) : 6 photos de Florent et Sébastien pixellisées (128 px de large, palette
    et pixels en texte) -> `souvenirs.png` (bande) + `jeu/donnees/souvenirs.js` (positions) ; produit par
    `outils/pixeliser_photo.py` (réduction BOX + k-means 24 couleurs, pancarte réécrite en police 5x7).
    Les photos ne sont jamais versionnées.
  - `lyra.py` (Lyra, chienne shih tzu de Chrystelle, niveau 3) : cadre 40x36, pieds ligne 33 ; vues
    extraites par `outils/extraire_lyra.py` (réduction BOX + k-means, contour reposé au rendu) ;
    pas A / B = pattes décalées par script ; `lyra_sheet.png` (marche 3x4), `lyra_attaque.png` (crocs).
    `lyra_portraits.py` : 4 expressions de référence (neutre, grogne = `colere`, pleurs,
    `attaque` en 7e case), cases manquantes remplies par la plus proche.
  - `appareil_photo.py` : appareil photo d'Héléna (face, profil, flash) + ancrage de sa main droite
    sur les frames de marche (pixels de peau) -> `jeu/donnees/appareil.js`.
  - `route.py` (niveau 7) : véhicules vus de dessus, nez au nord (2CV reprise de `rdc_map.deux_cv`, citadines, berline,
    utilitaire, voiturette, tracteur, toupie béton ; ombre incluse, caisse = (0, 0, l, h)), dessinés à l'échelle K = 0,72
    sur la route (`Ech` : coordonnées écrites à pleine échelle ; 2CV et Guillaume aussi à pleine échelle pour le garage,
    suffixe `_p` = échelle route), Guillaume couché sur le toit (2 frames + lancer), banane et peau, Guillaume en
    trottinette de profil (cadre 56 x 68, profil debout de `collegue12`, variante sans chapeau, chutes, chapeau seul ;
    `_g` = miroir vers la gauche) -> `route_sprites.png` + `jeu/donnees/route_sprites.js` (rectangles de l'atlas, tailles, vitesses).
  - `affiche.py` (niveau 7) : affiche « Super Urgence : Le Rosais » pixellisée (192 x 256, palette et pixels en texte) par
    `outils/pixeliser_affiche.py` ; marques d'origine remplacées par la parodie « ECB ». L'image d'origine n'est jamais versionnée.
  - `jaquette1.py`, `jaquette2.py` (niveau 8) : jaquettes « Mich et Jean-Mich » pixellisées (192 x 256) par
    `outils/pixeliser_affiche.py <image> <nom> "<titre>"` (même gabarit de parodie « ECB » que l'affiche) ; images d'origine jamais versionnées.
  - `agents.py` (niveau 8) : atlas `agents_sprites.png` (2CV cabossée tirée de `route.deux_cv()` à pleine échelle, dossier,
    pack de bières, bouteille) + ancrage des mains de Jean-Michel et Michel sur les frames de marche -> `jeu/donnees/agents.js`.
  - `fouet.py` (niveau 9) : fouet de Christina (enroulé tenu en marche, manche seul pendant le coup, icône du bouton
    `fouet_icone.png`) + ancrage de sa main sur les frames de marche -> `fouet_sprites.png` + `jeu/donnees/fouet.js` ;
    la mèche déroulée du coup est tracée par le jeu dans les mêmes couleurs.
  - `lunettes_noires.py` (niveau 8) : portraits de Jean-Michel et Michel avec lunettes de soleil (texte posé sur chaque case)
    -> `collegue01_portraits_lunettes.png`, `collegue13_portraits_lunettes.png`, + `etoile_lunettes.png` (étoile animée par le CSS).
  - `colosse03.py` (niveau 10) : Adelson en colosse, extrait à ~60 px de la planche de Camille par `outils/extraire_colosse.py`
    (réduction BOX + k-means 22 couleurs, halo gris retiré par remplissage depuis le fond), rendu en 48x64 puis agrandi x2 :
    `colosse03_sheet.png` (marche, cadres 96x128, pieds (48, 122)) et `colosse03_porte.png` (bras levés redessinés par
    script, pile sur la tête ; ancrage de la pile dans `colosse03.json`). `colosse03_portraits.py` : colere seul.
  - `archives.py` (niveau 10) : brassée d'archives et tas en 5 stades (0,8 à 2 m) -> `archives_sprites.png` +
    `jeu/donnees/archives.js` (rectangles, ancres et demi-axes de l'empreinte du tas, données du colosse, main de Camille).
  - `ouvriers.py` (niveau 11) : 3 ouvriers du chantier de Saint-Aaron (casques orange, jaune, blanc) extraits de la planche
    de Camille par `outils/extraire_ouvriers.py` (4 vues par ligne, BOX à 60 px, k-means par ouvrier) ; poses neutre, pas A,
    pas B, coup (poing redessiné), travail (marteau levé) + assommé (couché) -> `ouvriers.png`, `ouvriers_ko.png`,
    `jeu/donnees/ouvriers.js` (poses, lignes, blocs par type, position du poing).
  - `boss_crd.py` (niveau 11) : intérimaire CRD (même outil, rendu en 64x64 puis x2 comme le colosse, « CRD » dans le dos) ;
    poses marche, coup, garde (bras croisés) + assommé -> `boss_crd.png`, `boss_crd_ko.png`, `jeu/donnees/boss_crd.js`.
  - `affiche_niveau11.py` (niveau 11) : affiche « Mortal Chantier : St Aaron » pixellisée (192 x 256) par
    `outils/pixeliser_affiche11.py` (logos remplacés par la parodie « ECB ») ; image d'origine jamais versionnée.
  - `dezoom.py` (scène finale) : dézoom de la fin -> `dezoom.png` (7 couches côte à côte) + `jeu/donnees/dezoom.js`
    (position de chaque couche en mètres autour de la 2CV, mètres par pixel, couches Google à créditer). Couches 1 à 6 :
    captures satellite pixellisées (`satellite_donnees.py`, produit par `outils/pixeliser_satellite.py` : 180 px de large,
    32 couleurs, point bleu de position effacé, échelle tirée des barres d'échelle, recalage par corrélation des gradients) ;
    couche 7 : Bretagne redessinée (`bretagne_donnees.py`, masque terre/mer produit par `outils/carte_bretagne.py` depuis
    Natural Earth 1:10m, domaine public, recalé sur la dernière capture). Captures et GeoJSON jamais versionnés.
    Afficher « Images satellite © Google » tant qu'une capture est visible.
  - `accueil.py` (écran d'accueil) : façade d'ECB et voisins dessinés par script (192 x 232, 12 px/m, ciel transparent),
    logo ECB 96 px (fissures en pixels ordonnés, coin détachable, B tourné par pas de 0,04 rad au bout de son fil)
    -> `accueil_facade.png`, `accueil_logo.png`, `jeu/donnees/accueil.js`.
  - `accueil_rue.py` (écran d'accueil) : la même rue redessinée x3 par `teaser.toile_fine()` (36 px/m, toute la largeur de
    l'accueil) -> `accueil_decor.png` (576 x 696, ciel transparent) ; vantail ouvert, Jérémie sur la trottinette de `route.py`
    et trottinette seule -> `accueil_rue.png` + `jeu/donnees/accueil_rue.js` (porte, trottoir, vitres, rectangles de l'atlas).
  - `teaser.py` (teaser) : rue d'ECB au soleil, façade de l'accueil redessinée x3 (36 px/m : fonctions d'`accueil.py` appelées
    sur une toile qui agrandit les rectangles et tire les textures pixel par pixel, rives en pente et « ECB » refaits fins),
    vue portrait 360 x 640 + 8 px de marge (grand ciel au-dessus du pignon pour les bulles) -> `teaser_decor.png` ; 2CV Charleston de face (avec ou sans Arnaud) et de profil (2 frames de
    roues), intérieur du garage, volet, vantail ouvert, fumées, soleil, nuages -> `teaser_sprites.png` + `jeu/donnees/teaser.js`.
  - `effets.py` : effets partagés (zZ animé 16x16, glyphe zZ des portraits).
  - `enfants.py` : gamins de la cour de récré (niveau 1) : profil regard à gauche, 2 poses (accoudé,
    bras levé), 3 palettes ; `enfants.png` = 3 lignes x 2 colonnes de cadres 48x64.
  - `portraits.py` : rendu des portraits de dialogue ; `collegue02_portraits.py` = données (texte).
  - `outils/extraire_portraits.py` : rangée de portraits de référence -> module `collegueNN_portraits.py`
    (6e argument optionnel : nombre de couleurs du k-means, 32 par défaut ; 7e : `strict` pour un
    vêtement blanc sans contour contre le fond blanc).
  - `outils/extraire_ref.py` : image de référence (pixel art redimensionné) -> texte par matière.
    L'image de référence n'est jamais versionnée ; seul le texte produit l'est.
  - Procédure pour un nouveau collègue (cf. `collegue01.py`) : grille de la planche 4 vues ;
    rééchantillonner pour une tête d'environ 26 px de large (figure de ~60 px de haut) ; k-means des
    couleurs ; nommer chaque couleur par rôle ; vues en texte ; poses de marche et de bras ;
    portraits avec `outils/extraire_portraits.py`.
    Contrôle final sur crop agrandi : aucun pixel sombre isolé ni pointe sur la silhouette
    (le moteur en retire l'essentiel ; corriger le texte des vues pour le reste), liserés des portraits.
  - `perso_test.py` : ancien test 16x24 (abandonné, gardé pour mémoire).
- `maps/` : générateurs des cartes + images produites.
  - `rendu3d.py` : moteur commun (conversion plan -> carte, murs 3/4, mobilier, file de dessin,
    image quadrillée). Toute évolution du style se fait ici, pour les deux niveaux.
  - `rdc_map.py` : carte du rez-de-chaussée (depuis le plan d'archi, tourné de 90° horaire).
  - `etage_map.py` : carte de l'étage, même repère que le RDC (superposition au pixel près).
    Utilise `rdc_map.png` estompé en fond : **lancer `rdc_map.py` avant `etage_map.py`**.
  - `rosais_map.py` : appartements du Rosais (niveau 4, Héléna) : couloir des parties communes à droite,
    5 appartements vides (sauf la cuisine) à gauche, palier et ascenseur en bas ; 6 réserves dessinées
    par appartement, exportées dans `C.points["reserves"]` (point photo + gommette). `export_jeu(...,
    escalier=None)` pour une carte sans escalier hélicoïdal.
  - `chantier_map.py` : plateau béton du niveau 6 (Alexandre) : voiles banchés gris (`render_walls(mask, teintes)`),
    poteaux, noyau d'escalier, trémie, local, cour avec la Mégane ; carte de 640 x 1088 (`rendu3d.taille()` avant
    tout dessin) ; 20 points de mesure au mètre laser exportés dans `C.points["mesures"]` (longueur calculée sur la carte).
  - `route_map.py` (niveau 7, Alexandre K) : deux cartes. `route_map.png` = rue à sens unique de 640 x 4096 qui
    boucle (le haut suit le bas ; objets de bande dessinés en 3 exemplaires y-L, y, y+L par `per()`), 4 tronçons de
    1024 px (centre-ville, carrefour à feux, pavillons, travaux de voirie) ; colonnes : immeubles x < 80 et x >= 560,
    trottoirs 80..143 et 496..559 (praticables), chaussée 144..495. `arrivee_map.png` = impasse, clôture et cour du
    chantier du Rosais (640 x 1088) ; son bas se pose juste au-dessus de la ligne 0 de la route (tirets en phase).
    Lampadaires et poubelles (`poubelle()`) sur les trottoirs, hors zones `SANS_OBSTACLE` (carrefour, passages piétons,
    travaux, raccord). Points : `travaux`, `voies`, `obstacles` ; `arret`, `porte`, `trottinette` (zigzag ; points 1 et 2
    = chutes), `chutes`.
  - `saint_aaron_map.py` (niveau 11, Marc et Arnaud) : plateau béton du chantier de Saint-Aaron (640 x 1088) : 2 files de
    poteaux, noyau d'escalier en haut à droite, trémie du sous-sol en bas à gauche (lueur et néon rose « SOUS-SOL »), banches,
    bétonnière, ferraillage, graffiti « GRÈVE » ; points : `postes` (26 postes de travail avec direction), `arrivees`
    (noyau, trémie), `noyau`, `neon`, `marc`, `arnaud`.
- `sons/` : préparation des sons (les originaux fournis par Camille ne sont **jamais versionnés**).
  - `preparer_sons.py <dossiers des originaux>` : tables `BRUITAGES` (original -> nom, début, fin, gain) et `MUSIQUES`
    -> `jeu/sons/*.mp3` (bruitages mono 96 kb/s ramenés à -18 dB RMS, musiques stéréo 128 kb/s à -18 LUFS) ; planche `aie`
    (33 cris découpés dans « fight hurts ») ; écrit `jeu/donnees/sons.js` (durées, planches [début, durée]).
  - `generer_sons.py` : sons synthétisés (numpy) : bips du Ferroscan (`ferro_bip`, `ferro_ok`, `ferro_rate`), baguette de
    Guillaume (`magie`), logo de l'accueil (`logo_craque`, `coin_casse`, `coin_sol`), ballon du niveau 1 (`ballon_frappe`,
    `ballon_touche`), planches de pas `pas` (6) et `gros_pas` (3, colosse), moteur de la 2CV du teaser (`moteur_2cv`, 12 s calées sur l'animation) et ses boucles
    du niveau 7 (`moteur_ralenti`, `moteur_route` : planches dont seul l'intérieur boucle, sans raccord). Lancer après `preparer_sons.py` ; un nouveau son
    s'ajoute après les autres (tirage à graine fixe : les sons déjà faits ne changent pas).
- `jeu/` : le jeu (HTML + Canvas + JS sans dépendance), voir `jeu/LISEZMOI.md`.
  - `index.html` + `accueil.js` (+ `accueil.css`) : écran d'accueil (façade d'ECB à l'aurore, arrivée des 13 collègues
    par la porte vitrée (pistes de clés, section « collègues » : la rue et les personnages à 36 px/m, ciel et logo à 12 px/m
    agrandis x3), logo qui se casse,
    « Jouer », « Code de sauvegarde », « Continuer ») ; `?fin=1`, `?t=9.5`, `?vite=4`. L'ancien prototype est `prototype.html`.
  - `sauvegarde.js` : codes de sauvegarde (niveau de départ + CA + ambiance, 8 caractères `XXXX-XXXX`) ;
    `partie.js` (+ `partie.css`) : bouton pause, écran de fin (code, Copier, Niveau suivant), enchaînement des pages.
    Chargés par l'intro, les 11 niveaux et la scène finale (`<body data-niveau="N">`, 0 = intro, 12 = fin) ; chaque
    boucle multiplie son pas par `PARTIE.pas()`, les scores de départ viennent de `PARTIE.depart`, et l'écran de fin
    appelle `PARTIE.fin(ca, amb)`. Tout nouveau niveau ou nouvelle scène doit faire de même.
  - `sons.js` (+ `donnees/sons.js`, `sons/*.mp3`) : sons et musiques, chargé avant `partie.js` par toutes les pages.
    `SONS.jouer(nom, {volume, boucle, x, y})` (bruitage, atténué avec la distance à `SONS.ecoute(x, y)`),
    `SONS.morceau("aie")` (morceau au hasard d'une planche), `SONS.musique(nom | null, {fondu, reprise})` (la position est
    reprise d'une page à l'autre), `SONS.pas(obj, col, x, y)` (pas quand la colonne de marche passe à 1 ou 2), `SONS.clic()`
    (automatique sur les `button` et `.bouton-menu`, sauf `#pouvoir`, `.tactile`, `.action`, `[data-sans-clic]`).
    Réglages Musique / Bruitages dans la pause (`localStorage`), 🔊 sur l'accueil. Tout nouveau niveau charge
    `donnees/sons.js` et `sons.js`, appelle `SONS.musique(...)` et `SONS.pas(...)` pour ses personnages.
    `SONS.saturation(v)` : toute la bande son grésille et sature (Florent au téléphone) ; `SONS.autorise()` : l'accueil
    attend un toucher (« Touche l'écran pour commencer ») quand le navigateur bloque le son. Intro et fin : pas de pas.
    `PARTIE.explication(titre, html)` : carte d'explication avec « Compris ▶ » (mini-jeux).
  - `jeu.js` : boucle, déplacement, collisions, escalier, commandes clavier et tactiles.
  - `donnees/` : **généré** par les scripts de cartes (collisions, calques de profondeur des objets).
    Tout nouvel objet dessiné doit déclarer son empreinte au sol (`bloque()`, automatique pour
    `box3d` et les primitives de `rendu3d.py`) et passer par la file `add()` ou `capture()` pour
    avoir son calque de profondeur. Un objet amovible n'est pas dessiné dans la carte : il est exporté
    comme point d'intérêt (`C.points`, ex. `clutter(..., tasse="tasse")`) et dessiné par le jeu.
  - `froid_guillaume.js` : bureau glacé de Guillaume (flocons, « Brrr… », grelottement, masque blanc autour du bureau),
    module partagé par les niveaux 4, 6, 7 et 9 (les niveaux 1, 2, 5 et 10 ont leur propre copie ; au niveau 8 on n'y entre pas).
  - `dialogues.js` : textes des bulles courtes et des dialogues longs (réplique = qui, expression, texte).
  - `niveau1.html` + `niveau1.js` (+ `niveau1.css`) : niveau 1, Jérémie (page à part, moteur repris de
    `jeu.js` et `intro.js`) ; textes dans `textes_niveau1.js` ; `?depuis=wc|libre|guillaume|jardin`, `?vite=4`.
  - `niveau2.html` + `niveau2.js` (+ `niveau2.css`, qui complète `niveau1.css`) : niveau 2, Eric (visio avec
    Vincent, mini-jeu de la jauge x2 sur l'écran, copieur et leurre de Christina) ; textes dans
    `textes_niveau2.js` ; chemin des PNJ par `chemin()` (grille de collision) ; `?depuis=libre|guillaume|visio|jeu|imprimer`, `?vite=4`, `?ca=N&amb=N` (scores de départ).
  - `niveau3.html` + `niveau3.js` (+ `niveau3.css`) : niveau 3, Chrystelle (appels, Lyra, mini-jeu de garde
    de 60 s, scène rose avec Marc) ; textes dans `textes_niveau3.js` ; réglages de difficulté dans l'objet `R`
    de `niveau3.js` ; `?depuis=jeu|libre|marc`, `?vite=4`.
  - `niveau4.html` + `niveau4.js` (+ `niveau4.css`, qui complète `niveau2.css`) : niveau 4, Héléna (Marc,
    Camille, dossier sous la pile, mini-jeu photo des réserves sur la carte du Rosais, jambe bionique,
    Chrystelle qui fait peur, Marc et ses cœurs) ; textes dans `textes_niveau4.js` ;
    `?depuis=libre|porte|jeu|retour|marc`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau5.html` + `niveau5.js` (+ `niveau5.css`, qui complète `niveau4.css`) : niveau 5, Florent (écran Revit,
    erreurs et écran bleu dessinés au canevas, tournée des collègues avec compteur, appel de Sébastien,
    mini-jeu du volume de 44 s, Camille et la croix, défilé de souvenirs) ; textes dans `textes_niveau5.js` ;
    `?depuis=libre|appel|jeu|camille|souvenirs`, `?vol=0.8`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau6.html` + `niveau6.js` (+ `niveau6.css`, qui complète `niveau4.css`) : niveau 6, Alexandre (projeteurs,
    Adelson qui suit et se rendort, préparatifs dont la porte du local dessinée par le jeu, chantier en vue entière :
    mètre laser 60 s, chant, pigeons ; gros plan Ferroscan 8 passes ; retour et dépôts) ; textes dans `textes_niveau6.js` ;
    `?depuis=libre|prep|porte|jeu|grille|ferroscan|retour`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau7.html` + `niveau7.js` (+ `niveau7.css`, qui complète `niveau4.css`) : niveau 7, Alexandre K (appel en bulles,
    Christina, plan sans punaise, Alexandre, 2CV d'Arnaud qui quitte le garage (sol nu : `donnees/rdc_garage_vide.png`
    exporté par `rdc_map.py`, la 2CV est dessinée par le jeu), Guillaume sur le toit, affiche, route de 60 s qui boucle
    (vue sur 640 px de large, trafic, bananes, chocs), arrivée et trottinette ; moteur et fumée de la 2CV par `majMoteur()`, bouffées de `teaser_sprites.png`) ; textes dans `textes_niveau7.js` ;
    `?depuis=libre|plan|alexandre|voiture|depart|affiche|jeu|arrivee`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau8.html` + `niveau8.js` (+ `niveau8.css`, qui complète `niveau4.css`) : niveau 8 commun, Jean-Michel et Michel
    (cinématique de la 2CV cabossée dessinée sur `donnees/rdc_garage_vide.png`, flaque d'huile, briefing, jaquettes ; infiltration
    à l'étage avec cônes de vision bornés à la pièce de chaque collègue (`CIBLES`) ; Michel : gros plans du PC d'Arnaud (verrou,
    clavier, bureau, fenêtre « Congés MM ») et du tas de post-it ; oreillette = bandeau de dialogue `radio` ; ruée et salle de
    pause) ; textes dans `textes_niveau8.js` ; `?depuis=accueil|libre|jeu|michel|camille|mdp|suite|ruee|pause|fin`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau9.html` + `niveau9.js` (+ `niveau9.css`, qui complète `niveau8.css`) : niveau 9, Christina (gros plan du tableau
    de facturation dessiné au canevas, meuble de l'entrée et fouet, cri à l'étage, poursuite de 60 s : fuyards qui errent ou
    fuient sur les points libres de l'étage (`calculerPoints()`, `planifier()`), fouet en 8 directions qui touche entre 1,20 et
    1,80 m à ± 30°, escalier muré pendant le jeu, vue élargie ; montants qui arrivent, bilan) ; textes dans `textes_niveau9.js` ;
    `?depuis=libre|monter|jeu|ranger|bureau|fin`, `?vite=4`, `?ca=N&amb=N`. Jean-Michel occupe le poste étage 11.7.
  - `niveau10.html` + `niveau10.js` (+ `niveau10.css`, qui complète `niveau8.css`) : niveau 10 commun, Adelson et Camille
    (tremblements toutes les 8 s, vignette « vue en coupe » de la charpente dessinée au canevas, gros plans du calcul qui ne
    converge pas et du logiciel de calcul (glisser-déposer appuis, charges, section), Guillaume, café, transformation, colosse
    (6 m/s, empreinte 10 x 9 px, vue élargie) et tas d'archives qui bloque l'étage (`murerTas`), rayonnages du garage qui se
    vident (points `rayonnages` et `machine_cafe` de `maps/rdc_map.py`)) ; textes dans `textes_niveau10.js` ;
    `?depuis=libre|calcul|logiciel|guillaume|pause|cafe|reveil|archives|depot4|depot5|retour|fin`, `?vite=4`, `?ca=N&amb=N`.
  - `niveau11.html` + `niveau11.js` (+ `niveau11.css`, qui complète `niveau8.css`) : niveau 11 commun et dernier, Marc et
    Arnaud (appel d'Arnaud, RDC libre, scène rose avec Chrystelle, écran noir et onomatopées, affiche, bagarre de 100 s en
    relais toutes les 20 s sur `saint_aaron` : salves de 8 ouvriers, IA du personnage non joué, coup de gueule et menaces
    (passage de Christina, néon), ouvriers au travail sur les `postes` ; boss CRD (40 coups, relais 10 s), fin de journée,
    bilan) ; textes dans `textes_niveau11.js` ; `?depuis=libre|chrystelle|chantier|affiche|jeu|boss|fin`, `?vite=4`, `?ca=N&amb=N`.
  - `fin.html` + `fin.js` (+ `fin.css`, qui complète `niveau2.css`) : scène finale « Le Bilan » (17h30, non jouable, une seule
    fin) : arrivée d'Arnaud, réunion aux places de l'intro et revue de chacun, écran des chiffres dessiné au canevas,
    salle de pause, garage et 2CV cabossée, dézoom (monde en mètres, x vers l'est, origine sur la 2CV ; carte du jeu
    tournée de 180°), générique, scène après le générique ; textes dans `textes_fin.js` ;
    `?depuis=arrivee|reunion|chiffres|pause|garage|dezoom|generique|apres`, `?vite=4`, `?ca=N&amb=N`.
  - `teaser.html` + `teaser.js` (+ `textes_teaser.js`) : teaser de ~95 s (portrait comme le jeu, 1080 x 1920), non jouable et hors partie (pas de
    `partie.js` ni de `sons.js` : sons programmés d'avance en Web Audio sur la même horloge que l'image) ; `dessiner(t)` pur ; bulles au style du jeu,
    celles des collègues restés à l'intérieur posées au-dessus de la rive du pignon (`D.toit`) ;
    `?t=40` (départ), `?capture=1` (pas de bouton ni de son, `window.TEASER.dessiner(t)` pour filmer image par image), `?z=2` (720 x 1280).
  - `intro.html` + `intro.js` : scène d'introduction (non jouable, page à part) ; textes dans
    `textes_intro.js` ; bureaux des collègues (`BUREAUX`, cf. `docs/conception.md` § 2) ; chemins
    calculés par A* sur la grille de collision ; `?depuis=ecran|carte|reunion|depart` et `?vite=4` pour tester.
  - `polices/` : Inter (OFL) pour le texte des dialogues, embarquée pour fonctionner hors ligne ; Pixelify Sans (OFL) pour les
    titres du teaser (rendu image par image hors ligne).
  - `export_persos.py` : prénoms + ancrage des mains des collègues -> `donnees/persos.js`.
- `video/exporter_teaser.js <sortie.mp4> [--z 2] [--ips 30] [--crf 24]` : export MP4 du teaser (Playwright + ffmpeg : images PNG
  rendues par `dessiner(t)`, bande son mixée d'après `TEASER.sons`, +6 dB) ; 720 x 1280 par défaut (~3,4 Mo, pour WhatsApp). La vidéo n'est pas versionnée.

## Conventions graphiques (validées)

- **Échelle** : 64 px = 1 m ; tuile de 16 px = 25 cm (confirmée avec les personnages 48x64).
- **Personnages** : cadre 48x64 px, figure ~26x60 (environ 4,5 têtes, style détaillé, plus le chibi
  32x40 jugé trop rétro), pieds sur la ligne 61. Contour sombre teinté par matière (pas de noir pur),
  4-6 tons par matière, lumière venant du haut-gauche, ombre portée ovale au sol.
  Silhouette nettoyée au rendu (`perso48.rendu`) : pas de tronçon de contour de moins de 3 px ni de
  pixel sombre en pointe (un seul voisin).
  Planche : 3 colonnes (neutre, pas A, pas B) x 4 lignes (bas, gauche, droite, haut).
  Cycle de marche : neutre, A, neutre, B.
- **Portraits de dialogue** : 64x81 (calés en bas si plus courts), 6 expressions
  (neutre, peur, surprise, colere, pleurs, joie), + `dormir` en 7e si le scénario le demande.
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
  conversation. Les personnages portent leurs **vrais prénoms** (décision du 2026-12-15) ;
  les fichiers restent numérotés (`collegue01`…) ; la correspondance numéro -> prénom -> rôle
  est dans `docs/conception.md` §6.

## Technique

- Jeu web jouable dans le navigateur, PC au clavier + mobile. Prototype actuel en Canvas 2D sans
  dépendance (`jeu/`) ; le passage à Phaser reste possible si le jeu grossit.
- Position d'un personnage = ses pieds ; profondeur = ordonnée des pieds, comparée à la clé
  (bas d'empreinte) des calques d'objets.
- Format portrait (colonne centrée sur PC), joystick virtuel en bas à gauche, bouton super pouvoir
  en bas à droite.
- Scénario, jauges, codes de sauvegarde : voir `docs/conception.md` § 2.
- Gyroscope (DeviceOrientationEvent) envisagé pour quelques mini-jeux seulement, avec repli clavier ;
  iOS exige `requestPermission()` sur un geste utilisateur, et HTTPS.
- Hébergement : GitHub Pages, publié par `.github/workflows/pages.yml` à chaque fusion sur `main` (site =
  `jeu/` + images de `maps/` et `sprites/` sans les `_xN` ni les grilles ; la racine renvoie vers `jeu/` ; pages en
  `noindex`). Tout nouveau fichier appelé par le jeu hors de `jeu/` doit être un PNG, JSON ou GIF de `maps/` ou `sprites/`
  (sinon compléter l'étape « Assembler le site »). Pages exige un dépôt public sur un compte gratuit.

## Organisation du travail

- Une session = un thème (graphismes, cartes, scénario, moteur…). Le contexte d'une session à
  l'autre passe par ces fichiers, pas par l'historique de conversation : mettre à jour
  `docs/conception.md` / `docs/decisions.md` en fin de travail.

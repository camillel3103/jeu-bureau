# ECB - Une journée ordinaire

## Écran d'accueil et partie

`index.html` : écran d'accueil (façade d'ECB à l'aurore, collègues qui arrivent un par un et entrent par la porte vitrée,
puis logo qui se casse, « Une journée ordinaire »), puis
« Jouer » (introduction, qui enchaîne sur le niveau 1), « Code de sauvegarde » (saisie d'un code) et, quand une
partie est gardée dans le navigateur, « Continuer ». Dessins : `sprites/accueil.py` (`accueil_logo.png`,
`donnees/accueil.js`, ciel et logo à 12 px/m) et `sprites/accueil_rue.py` (rue fine à 36 px/m `accueil_decor.png`, porte
ouverte et trottinette `accueil_rue.png`, `donnees/accueil_rue.js`) ; arrivées des collègues réglées dans `accueil.js`
(section « collègues »). Tests : `?fin=1` (état final), `?t=14.5` (image figée), `?vite=4`.

- **Pause** (`partie.js`, `partie.css`, dans l'intro, les 11 niveaux et la scène finale) : bouton ❚❚ en haut à
  gauche, Échap ou P. Menu : Reprendre, Recommencer (ou Revoir), Écran d'accueil, et code de départ du niveau.
  Pendant la pause, la boucle du jeu tourne à pas nul (`PARTIE.pas()`), touches et touchers n'atteignent pas le jeu.
- **Codes de sauvegarde** (`sauvegarde.js`) : 8 caractères `XXXX-XXXX` (base 32 sans 0/O/1/I) qui ne gardent que
  le niveau de départ (2 à 11, 12 = scène finale), le chiffre d'affaires et l'ambiance (± 1023), avec un contrôle.
  Écran de fin de chaque niveau : le code en gros, « Copier », « Niveau N ▶ » (page suivante avec `?code=`),
  « Rejouer » (même niveau, mêmes scores de départ). Le dernier code est gardé dans le navigateur (localStorage).
  Chaque page lit ses scores de départ dans `?code=`, sinon `?ca=N&amb=N`, sinon 10 et 10.

- **Sons** (`sons.js`, `donnees/sons.js`, `sons/*.mp3`, produits par `../sons/preparer_sons.py` et
  `../sons/generer_sons.py`) : thème du jeu partout, thème de l'accueil, thème des mini-jeux (Chrystelle, Héléna,
  Alexandre, Christina), thème de la course en 2CV (niveau 7, de l'affiche à l'arrivée), thèmes d'Adelson en colosse, de la bagarre, de Marc et Chrystelle (scènes au
  cœur), des souvenirs de Florent, de Mich et Jean-Mich (niveau 8, dès la 1re jaquette), thème final à partir de
  « bande de… GÉNIES ». Bruitages par niveau, pas de tous les personnages (plus discrets au loin). Pause :
  « Musique » et « Bruitages » oui/non ; sur l'accueil, 🔊 coupe ou remet les deux. Les navigateurs bloquent le son
  avant un premier geste : à la toute première ouverture, l'accueil attend un toucher (« Touche l'écran pour
  commencer ») pour lancer l'animation avec sa musique ; ensuite, d'une page à l'autre, le son part tout seul.

## Prototype de jouabilité

`prototype.html` : un collègue (Jean-Michel par défaut ; les 15 sont sélectionnables) se déplace sur la carte du RDC
et passe à l'étage par l'escalier hélicoïdal (et inversement). Format portrait : plein écran sur
téléphone, colonne centrée sur PC. Aucun moteur externe : HTML + Canvas 2D + JS, sans dépendance.
Les personnages viennent directement de `sprites/collegueNN_sheet.png` et `_action.png` (48x64).

## Lancer

- Ouvrir `jeu/index.html` (écran d'accueil) ou `jeu/prototype.html` dans un navigateur (double-clic, fonctionne aussi en `file://`), en
  gardant le dépôt entier (le jeu lit `maps/` et `sprites/`).
- Ou, pour tester sur téléphone sur le réseau local : à la racine du dépôt,
  `python3 -m http.server 8000`, puis ouvrir `http://<ip-du-pc>:8000/jeu/`.

## Niveau 1 : Jérémie

`niveau1.html` (même dossier) : 8h30, « Le prix du silence ». Au début (`?depuis=debut`, par défaut), un écran
explique les commandes (joystick, bouton du pouvoir, disques clignotants, clic sur les collègues, scores, pause). Sortir des toilettes en martelant le
bouton rouge (ou Espace / E), puis bureau libre : pouvoir = péter (Espace, bouton 💨), clic sur
les collègues, disque sur le bureau de Jérémie (étage), dialogue avec Guillaume dans son bureau
glacé, puis 3 ballons à lancer sur les gamins du jardin (clic sur le ballon, « Lancer » ou Espace
quand la flèche vise). Textes : `textes_niveau1.js`. Tests : `?depuis=wc|libre|guillaume|jardin`,
`?vite=4`, `?debug=1`, `?tactile=1`.

## Niveau 2 : Eric

`niveau2.html` (même dossier) : 9h00, « La Visio du dernier recours ». Dialogue d'Eric avec
lui-même, puis bureau libre : aller voir Guillaume à l'étage (bureau glacé), revenir au bureau
d'Eric (RDC) et toucher le disque sur son écran : visio avec Vincent, puis mini-jeu sur
l'estimatif partagé (STOP ou Espace quand la jauge est sur x2 ; 🤖 ou C : demander à ChatGPT,
une seule fois). Ensuite : imprimer l'estimatif (Christina occupe le copieur, au fond à gauche du
RDC), l'éloigner par le disque sur son bureau (accueil), reprendre l'estimatif au copieur et le
poser sur le bureau d'Arnaud. Textes : `textes_niveau2.js`. Tests : `?depuis=libre|guillaume|visio|jeu|imprimer`,
`?vite=4`, `?debug=1`, `?tactile=1` ; `?ca=N&amb=N` fixe les scores de départ (10 par défaut).

## Niveau 3 : Chrystelle

`niveau3.html` (même dossier) : 9h30, « Une aide inattendue ». Trois appels à la suite (Marc,
Camille, Guillaume), panique, puis Chrystelle appelle sa chienne Lyra, qui entre par la porte
d'entrée. Mini-jeu de 60 s : on dirige Lyra (flèches, ZQSD, joystick) pour faire peur aux
collègues qui viennent poser un dossier sur le bureau de Chrystelle ; C, Espace ou bouton 🐕 :
« Attaque Lyra ! » (tous reculent, recharge 15 s, ambiance -1). Ensuite, aller voir Marc (RDC,
pôle chantier, 13.2) et le toucher : scène rose, puis Lyra s'en va. Textes : `textes_niveau3.js`.
Tests : `?depuis=jeu|libre|marc`, `?vite=4`, `?debug=1` (rayons de peur et places de dépôt),
`?tactile=1`, `?ca=N&amb=N`.

## Niveau 4 : Héléna

`niveau4.html` (même dossier) : 10h00, « Les Progrès de la Médecine ». Marc monte demander les OPR
du Rosais ; aller voir Camille (étage, 12.2), glisser le dossier de Jean-Michel sous la pile (disque
sur le bureau d'Héléna), puis toucher le disque de la porte d'entrée (RDC). Mini-jeu de 60 s dans
les appartements : s'approcher d'une réserve la photographie (flash, gommette, compteur) ; 🦿 ou C :
jambe bionique (vitesse x2 pendant 8 s, toutes les 20 s). Retour : aller vers Chrystelle (accueil),
puis donner le rapport à Marc. Textes : `textes_niveau4.js`. Tests : `?depuis=libre|porte|jeu|retour|marc`,
`?vite=4`, `?debug=1` (zones de photo en vert), `?tactile=1`, `?ca=N&amb=N`.

## Niveau 5 : Florent

`niveau5.html` (même dossier) : 10h30, « L'Homme et la Machine ». Gros plan sur l'écran de Florent
(Revit, erreurs, erreurs Windows, écran bleu), puis demander de l'aide à tous les collègues (toucher
chacun ; compteur en haut ; Camille trois fois). Retour au poste, disque sur le téléphone : appel de
Sébastien. Mini-jeu de 44 s (une phrase du monologue toutes les 4 s) : 📢, Espace, C ou E monte le
volume, qui redescend tout seul ; CA et ambiance + arrondi(10 x volume final). Camille vient cliquer
sur la croix de l'écran bleu, puis défilé de souvenirs (`donnees/souvenirs.js`, `sprites/souvenirs.png`).
Textes : `textes_niveau5.js`. Tests : `?depuis=libre|appel|jeu|camille|souvenirs`, `?vol=0.8` (avec
`camille`), `?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Niveau 6 : Alexandre

`niveau6.html` (même dossier) : 11h00, « Les Mesures Impossibles ». Approcher Héléna, Jérémie et
Florent (bulles automatiques), puis toucher Adelson qui dort (9.7) : il suit Alexandre. Prendre la
mallette rouge (à gauche du bureau), le sac (meuble de l'entrée), les clés (Christina) et regarder le
plan sur la porte du local derrière Chrystelle, puis porte d'entrée. Chantier (`donnees/chantier.js`,
`maps/chantier_map.py`), 60 s : E ou le disque près d'un point de mesure tire au mètre laser ;
toucher Adelson le réveille ; 🎤 ou C : chanson Disney (10 s, toutes les 25 s). Puis grille du
Ferroscan : 8 passes tracées au doigt ou à la souris ; une passe compte si elle traverse toute la grille (31/32 au
moins), en 3 s au moins (sinon « Trop vite ! »), et reste à moins de 0,16 case de la ligne. Retour : tout ranger avant de s'asseoir.
Textes : `textes_niveau6.js`. Tests : `?depuis=libre|prep|porte|jeu|grille|ferroscan|retour`,
`?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Niveau 7 : Alexandre K

`niveau7.html` (même dossier) : 11h30, « Un travail d'équipe ». L'appel (toucher l'écran ou une touche
passe à la bulle suivante), puis Christina (clés de la Mégane), le plan sur la porte du local (plus de
punaise), Alexandre (étage 15.9), et la 2CV d'Arnaud au garage (disque à gauche de la voiture, par le sas).
Route (`donnees/route.js`, `maps/route_map.py`), 60 s : ZQSD / flèches ou joystick pour conduire (haut et
bas : accélérer, freiner) ; 🍌, C ou Espace : banane de Guillaume (toutes les 10 s, s'il y a une voiture
devant) ; lampadaires et poubelles des trottoirs = chocs. Arrivée (`donnees/arrivee.js`) et trottinette de
Guillaume (de profil, en zigzag, gros plan), en cinématique. Sprites :
`sprites/route.py` (`donnees/route_sprites.js`) et `sprites/affiche.py`.
Textes : `textes_niveau7.js`. Tests : `?depuis=libre|plan|alexandre|voiture|depart|affiche|jeu|arrivee`,
`?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Niveau 8 : Jean-Michel et Michel

`niveau8.html` (même dossier) : 14h00, « Agents infiltrés », niveau commun. Cinématique du garage (2CV
cabossée), briefing, jaquette, accueil. À l'étage, Jean-Michel pose un dossier sur 6 bureaux (disque sur le
coin du bureau, E ou toucher) sans être dans le cône jaune du collègue visé ; 🗣️ ou C : « Voilà voilà »,
une seule fois. Michel, dans le bureau d'Arnaud : PC (mot de passe au clavier ou à l'écran), tas de post-it
(glisser au doigt ou à la souris pour les écarter), dossier « Congés MM » (▲ ▼ ou flèches, Valider ou
Entrée). Fin en salle de pause (disque sur la table : bière). Sprites : `sprites/agents.py`
(`donnees/agents.js`), `sprites/jaquette1.py`, `sprites/jaquette2.py`.
Textes : `textes_niveau8.js`. Tests : `?depuis=accueil|libre|jeu|michel|camille|mdp|suite|ruee|pause|fin`,
`?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Niveau 9 : Christina

`niveau9.html` (même dossier) : 15h00, « Du Beurre dans les Épinards ». Gros plan sur le tableau de facturation
(le mois dernier !), dialogue de Christina, meuble de l'entrée (disque : le fouet). À l'étage, poursuite de 60 s :
fouet (bouton, Espace, E ou C), toutes les 2 s, dans la dernière direction ; il touche les collègues à 1,50 m environ
(entre 1,20 et 1,80 m, croix au sol verte quand c'est bon). Guillaume, Camille, Alexandre et Jean-Michel : CA +7 et
ambiance -1 chacun. Puis ranger le fouet (meuble) et s'asseoir (disque sur son bureau). Sprites : `sprites/fouet.py`
(`donnees/fouet.js`). Textes : `textes_niveau9.js`. Tests : `?depuis=libre|monter|jeu|ranger|bureau|fin`,
`?vite=4`, `?debug=1` (zone qui touche, points de fuite), `?tactile=1`, `?ca=N&amb=N`.

## Niveau 10 : Adelson et Camille

`niveau10.html` (même dossier) : 15h30, « Les Bricoleurs du Dimanche », niveau commun. Camille : l'étage tremble
toutes les 8 s ; milieu de l'étage, puis logiciel de calcul (glisser les outils de la barre de droite sur la
charpente au doigt ou à la souris, puis Calculer) ; Guillaume (bureau glacé, masque blanc autour quand Camille y entre ;
le colosse y crie « Adelson pas froid ! ») ; café en salle de pause (disque sur la machine) ;
disque sur le bureau d'Adelson. Adelson en colosse : 5 allers-retours entre les rayonnages du garage et le tas
au milieu de l'étage (disques) ; 💪, C ou Espace : « GRAAAH ! » (recharge 8 s). Sprites : `sprites/colosse03.py`,
`sprites/colosse03_portraits.py`, `sprites/archives.py` (`donnees/archives.js`).
Textes : `textes_niveau10.js`. Tests : `?depuis=libre|calcul|logiciel|guillaume|pause|cafe|reveil|archives|depot4|depot5|retour|fin`,
`?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Niveau 11 : Marc et Arnaud (dernier niveau)

`niveau11.html` (même dossier) : 16h30, « Imposer le Respect », niveau commun. Marc : appel d'Arnaud à son bureau,
RDC libre (toucher Chrystelle ou s'en approcher à 1,5 m avant de sortir par la porte d'entrée). Chantier de
Saint-Aaron : bagarre de 100 s, relais Arnaud / Marc toutes les 20 s ; 👊 ou Espace : frapper ; bouton du dessus
ou C : super pouvoir (une fois par relais). Puis le boss (40 coups, relais toutes les 10 s). Sprites :
`sprites/ouvriers.py` (`donnees/ouvriers.js`), `sprites/boss_crd.py` (`donnees/boss_crd.js`), `sprites/affiche_niveau11.py` ;
carte `maps/saint_aaron_map.py` (`donnees/saint_aaron.js`). Textes : `textes_niveau11.js`.
Tests : `?depuis=libre|chrystelle|chantier|affiche|jeu|boss|fin`, `?vite=4`, `?debug=1`, `?tactile=1`, `?ca=N&amb=N`.

## Scène d'introduction

`intro.html` (même dossier) : scène non jouable de 8h00 (horloge, écran d'Arnaud, réunion à
l'accueil, dispersion), environ 3 min 20 en laissant défiler. Les répliques défilent seules ;
toucher l'écran, Entrée ou Espace passe à la suivante ; « Passer » va à la fin ; la page enchaîne sur le niveau 1.
Textes : `textes_intro.js`. Tests : `?depuis=ecran|carte|reunion|depart` démarre à une étape,
`?vite=4` accélère tout.

## Scène finale « Le Bilan »

`fin.html` (même dossier) : scène non jouable de 17h30 (arrivée d'Arnaud, réunion générale et revue de chacun,
chiffres, salle de pause, garage, dézoom jusqu'à la Bretagne, générique, scène après le générique).
Une seule fin, sans bouton « Passer » (décision du 2026-12-20) ; à la fin, retour possible à l'écran d'accueil.
Textes : `textes_fin.js`. Carte du dézoom : `donnees/dezoom.js` + `../sprites/dezoom.png`
(produits par `sprites/dezoom.py`). Tests : `?depuis=arrivee|reunion|chiffres|pause|garage|dezoom|generique|apres`,
`?vite=4`, `?code=` (code de fin du niveau 11) ou `?ca=N&amb=N` (scores affichés, 10 par défaut).

## Commandes

| | PC | Tactile |
|---|---|---|
| Se déplacer (8 directions) | flèches, ZQSD (AZERTY) ou WASD | joystick transparent en bas à gauche (analogique) |
| Agir (prendre, poser) | E ou Entrée (action la plus proche) | toucher le bouton clignotant |
| Parler à un personnage | E ou Entrée, ou clic sur le personnage | toucher le personnage |
| Dialogue long : réplique suivante / précédente | → ou Entrée, Espace, E / ← | ▶ / ◀, ou toucher le texte |
| Super pouvoir | Espace ou Maj | bouton en bas à droite (jauge de recharge) |
| Changer de collègue | P | toucher le prénom en haut à droite |
| Changer de niveau | marcher au centre de l'escalier hélicoïdal | idem |

**Actions** : un disque translucide clignote en fondu (opacité de 0 à 50 %) sur chaque objet ou
endroit où une action est possible ; il vire au jaune quand le personnage est à portée (75 cm entre ses pieds et le sol sous l'objet), sinon le toucher affiche
« Trop loin ». Test actuel : prendre la tasse posée sur un bureau de l'accueil (côté fenêtre), la
porter, la poser sur la table de la salle de pause (ou la remettre à sa place).

**Dialogues** (textes dans `dialogues.js`) : les répliques courtes s'affichent dans une bulle
au-dessus de la tête du personnage (prendre ou poser la tasse). Les dialogues longs mettent le jeu
en pause : bandeau en bas, portraits (`sprites/collegueNN_portraits.png`) de part et d'autre,
texte tapé à ~1,2 s par ligne, « Terminer » actif à la dernière réplique. Test : parler à Arnaud
dans le hall (`?pnj=NN` pour parler à un autre collègue).

Le super pouvoir est **provisoire** : le geste « tendre le bras » (planche `_action`), recharge
3 s. Il sert à valider le bouton ; le vrai pouvoir dépendra du personnage et de son niveau.

Paramètres d'URL : `?perso=NN` choisit le collègue (01 à 15), `?tactile=1` force les commandes
tactiles sur PC (souris), `?debug=1` affiche les zones bloquées (rouge), la zone de déclenchement
de l'escalier et la boîte de collision.

## Données (générées, ne pas modifier à la main)

`jeu/donnees/` est produit par `maps/rdc_map.py` et `maps/etage_map.py` (fonction `export_jeu`
de `maps/rendu3d.py`), et par `jeu/export_persos.py` :

- `<niveau>.js` : grille de collision (cases de 4 px = 6,25 cm), calques d'objets, escalier,
  départ, points d'intérêt (`points` : objets amovibles, endroits où poser) ;
- `<niveau>_objets.png` : atlas des calques d'objets. Chaque objet de la file de dessin est
  capturé à part (pixels modifiés, hors ombre) ; le jeu le redessine par-dessus le personnage
  quand celui-ci est derrière (pieds plus haut que la profondeur du calque). Les meubles en
  volume (`box3d`) sont découpés en bandes de 4 lignes, chacune avec sa profondeur (une ligne du
  dessus correspond au sol décalé de la hauteur du meuble) : un meuble long ne passe plus devant
  un personnage placé à côté ;
- `<niveau>_collisions.png` : contrôle visuel des zones bloquées (rouge) sur la carte ;
- `tasses.png` : tasses amovibles (une par couleur) ;
- `persos.js` : prénoms et ancrage de la main des 15 collègues ;
- `souvenirs.js` : position des souvenirs du niveau 5 dans `sprites/souvenirs.png` (`sprites/souvenirs.py`).

Bloqué : murs et leurs faces visibles, vitrages, mobilier (empreinte au sol déclarée par
`bloque()` dans les primitives de `rendu3d.py`), zones hors jeu (vide de l'étage, partie basse
de l'étage, clôtures, chaussée, porte de garage fermée). Le disque de l'escalier et un palier
à l'est restent praticables. Le personnage a une boîte de collision de 15 x 7 px aux pieds.

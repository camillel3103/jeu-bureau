# Document de conception

État : brainstorming. Rien n'est figé sauf ce qui figure dans `decisions.md`.

## 1. Pitch

**Titre : « ECB - Une journée ordinaire »** (titre du générique de fin).

Jeu d'aventure 2D rétro (vue de dessus, action-aventure 16 bits) dans les bureaux d'un BE structure
et suivi de chantier. Les collègues sont les personnages (vrais prénoms). Humour, private jokes,
quêtes. Durée visée : 30 à 45 min.

## 2. Scénario et structure (retenus le 2026-12-15)

- **Fil conducteur** : Arnaud, le responsable, passe un savon à toute l'équipe car les résultats ne
  sont pas bons. Il supprime les congés supplémentaires de tout le monde (les « jours MM »), donne la
  journée pour tout remettre en ordre et part sur chantier ; il revient à 17h30.
- **Relais de personnages** : **11 niveaux** (14 au départ ; niveaux communs : 8 Jean-Michel et Michel depuis le
  2026-12-18, 10 Adelson et Camille, 11 Marc et Arnaud depuis le 2026-12-19), un par collègue, **ordre imposé** ; le joueur incarne
  le collègue du niveau, avec une mission principale et un super pouvoir.
- **Guillaume** n'a pas de niveau : **rôle transverse**, il guide les autres à travers leurs missions.
- **Horloge** : un niveau par demi-heure de 8h30 à 11h30, puis 14h00 (niveau 8, qui couvre aussi 14h30),
  15h00, 15h30 (niveau 10, qui couvre aussi 16h00) et 16h30 ; pause déjeuner entre 11h30 et 14h00 ;
  l'heure est affichée au début de chaque niveau, sans carton intermédiaire (décision du 2026-12-20).
- **Fin** : scène finale « Le Bilan » à 17h30, non jouable, **une seule fin** (voir plus bas).
- Pistes non tranchées : appels d'Arnaud depuis le chantier entre deux niveaux (« Allô ? Ça capte
  mal… ») ; intermède pour la pause déjeuner ; carte du bureau servant de liant entre les niveaux
  (on marche jusqu'au collègue suivant).

### Déroulé de la journée

**Introduction (8h00, non jouable)** : tout le monde à l'accueil ; Arnaud passe un savon collectif,
supprime les jours MM, annonce son retour à 17h30 et part sur chantier. Chacun retourne à son poste.
Scène écrite (`jeu/intro.html`, textes dans `jeu/textes_intro.js`, scénario de Camille du 2026-12-15) :

1. Fondu du noir vers une horloge à 8h00, « Un beau matin, chez ECB… ».
2. Gros plan sur l'écran d'Arnaud (portrait neutre en bas) : dossiers « Affaires en cours »,
   « Futur licenciement Florent », « Urgent », « Facturation », « Sinistres 2026/2025/2024 » ; la souris
   ouvre « Facturation » (« Hum… Voyons ce que ça donne. ») ; tableau (Jean-Michel 136 €, Guillaume
   45 €, Camille - 847 €, Alexandre - 97 654 €, pains aux raisins, bières et vin rouge - 144 812 € en
   rouge) et graphique du chiffre d'affaires qui dégringole ; « Quoi ?? » (surprise), « Mais quelle
   bande d'incapables ! » (colère), « RÉUNION GÉNÉRALE !! » (crié, écran qui tremble).
3. Vue de dessus : Arnaud sort de son bureau et se poste en 22.4 (de dos) ; tout le monde s'agglutine
   entre 19.4 et 21.6 (de face, 3 rangs) ; ceux de l'étage descendent l'escalier hélicoïdal,
   Jean-Michel et Michel entrent par la porte d'entrée ; Adelson s'endort debout en arrivant.
4. Arnaud interroge chacun : Jérémie, Eric, Chrystelle, Héléna, Florent, Alexandre, Alexandre K,
   Jean-Michel, Christina, Camille, Marc, Michel, Guillaume, Adelson (réponses paniquées, portrait
   `peur` ; Guillaume calme, `neutre`, en parlant à l'envers ; Adelson `dormir`, « Zzz zzz »),
   puis crie à tout le monde (pas de portrait à droite, gouttes de sueur sur toute l'équipe) : fin
   des jours MM, retour à 17h30.
5. Arnaud part par la porte d'entrée ; chacun retourne à son bureau ; Adelson reste endormi debout ;
   Jérémie file aux toilettes de droite (bulle « Bon moi je vais faire caca ») ; Jean-Michel et
   Michel, venus d'une autre agence, repartent par la porte d'entrée. La caméra reste sur l'accueil. Fondu au noir.

**Bureaux des collègues** (cases « ligne.colonne » de `maps/rdc_grille.png` / `etage_grille.png`) :

| Niveau | Collègue : case |
|---|---|
| RDC | Alexandre K 9.2 ; Eric 9.6 ; Marc 13.2 ; Arnaud 16.2 ; Christina 18.8 ; Chrystelle 21.8 |
| Étage | Guillaume 9.2 ; Adelson 9.7 ; Florent 9.9 ; Jérémie 11.9 ; Camille 12.2 ; Héléna 13.9 ; Alexandre 15.9 |
| Ailleurs | Jean-Michel et Michel sont d'une autre agence (ils arrivent et repartent par la porte d'entrée ; Christina les accueille en visiteurs au niveau 8) ; à partir du niveau 9, Jean-Michel occupe provisoirement le poste étage 11.7 (en face d'Adelson) |

| N° | Heure | Collègue | Lieu | Mission | Mécanique (si définie) | Super pouvoir |
|---|---|---|---|---|---|---|
| 1 | 8h30 | Jérémie | toilettes, bureau, bureau de Guillaume, jardin | « Le prix du silence » : faire taire les enfants de la cour de récré à côté du jardin | écrit (voir ci-dessous) : sortir des toilettes en martelant un bouton, conseil de Guillaume, tirs de ballon sur les gamins | Péter : ambiance +1 tous les 2 pets, CA -1 tous les 3 (10 points au plus chacun) |
| 2 | 9h00 | Eric | bureau, bureau de Guillaume, écran d'Eric | « La Visio du dernier recours » : chiffrer un estimatif en appelant Vincent (ancien collègue économiste) en visio | écrit (voir ci-dessous) : doubler les 6 estimations de Vincent en arrêtant une jauge sur x2 | Demander à ChatGPT (une fois) : +3 d'office sur le lot en cours |
| 3 | 9h30 | Chrystelle | accueil, bureau de Marc | « Une aide inattendue » : trois collègues lui demandent un service ; sa chienne Lyra monte la garde pour qu'on ne lui en donne pas plus | écrit (voir ci-dessous) : 60 s de garde, on contrôle Lyra, les collègues reculent quand elle approche | « Attaque Lyra ! » : crocs, tous les collègues reculent (recharge 15 s, ambiance -1) |
| 4 | 10h00 | Héléna | bureau, puis appartements du Rosais (OPR) | « Les Progrès de la Médecine » : photographier un maximum de réserves dans les appartements à réceptionner, en 60 s | écrit (voir ci-dessous) : photo automatique en s'approchant, CA +1 toutes les 2 réserves | Jambe bionique : vitesse x2 pendant 8 s, une fois toutes les 20 s |
| 5 | 10h30 | Florent | écran de Florent, bureau | « L'Homme et la Machine » : faire réparer son PC planté (écran bleu) ; tous les collègues refusent, il appelle Sébastien (ancien collègue, son pote) | écrit (voir ci-dessous) : tournée des 11 collègues, puis 44 s de monologue dont on monte le volume (jauge qui se vide seule) | Voix d'ange (📢) : monte le volume ; CA et ambiance + arrondi(10 x volume final) |
| 6 | 11h00 | Alexandre | bureau, puis chantier (plateau béton) | « Les Mesures Impossibles » : trouver un projeteur pour le relevé du diagnostic qui traîne depuis 2 mois ; préparer le départ ; cotes au mètre laser puis Ferroscan | écrit (voir ci-dessous) : 60 s de cotes (CA +1, -2 si Adelson dort), puis 8 passes de Ferroscan tracées au doigt (CA jusqu'à +10) | Chanson Disney (🎤) : Adelson reste éveillé 10 s, toutes les 25 s, ambiance -1 |
| 7 | 11h30 | Alexandre K | bureau, route, chantier du Rosais | « Un travail d'équipe » : urgence au Rosais, plus de voiture (Mégane introuvable, Alexandre de mauvaise foi) : partir dans la 2CV d'Arnaud, Guillaume sur le toit | en cours de validation (voir ci-dessous) : 60 s de route qui défile, slalom entre les voitures, choc CA -2, arrivée CA +10 | Banane de Guillaume (🍌) : la voiture de devant part en toupie dans le décor, toutes les 10 s, ambiance +2 |
| 8 | 14h00 | Jean-Michel et Michel | entrée, accueil, étage, bureau d'Arnaud, salle de pause | « Agents infiltrés » : Jean-Michel pose ses dossiers sur 6 bureaux sans être vu ; Michel pirate le PC d'Arnaud pour rendre les jours MM | écrit (voir ci-dessous) : cônes de vision de 75° qui balaient 180° ; dossier posé CA +3, vu ambiance -2 ; mot de passe, post-it, jours MM (CA et ambiance + max(7 - abs(n - 7), -5)) | « Voilà voilà » (🗣️, une seule fois) : le collègue le plus proche s'endort 5 s |
| 9 | 15h00 | Christina | accueil, meuble de l'entrée, étage | « Du Beurre dans les Épinards » : un mois de retard sur la facturation ; faire faire la facturation à Guillaume, Camille, Alexandre et Jean-Michel | écrit (voir ci-dessous) : 60 s de poursuite à l'étage, fouet à 1,50 m environ ; touché CA +7, ambiance -1 | Fouet (toutes les 2 s) : le collègue touché est convaincu et retourne faire sa facturation |
| 10 | 15h30 | Adelson et Camille | étage, logiciel de calcul, salle de pause, garage | « Les Bricoleurs du Dimanche » : la charpente de l'étage s'effondre (calcul d'Alexandre à 637 %) ; Camille réveille Adelson avec un café, Adelson devenu colosse étaie avec les archives du garage | écrit (voir ci-dessous) : modèle à compléter au logiciel (9 dépôts, erreur CA -1), puis 5 allers-retours du colosse (CA +10 et ambiance +10 à la fin, bonus de temps, collègue bousculé ambiance -1) | « GRAAAH ! » (💪) : les collègues à moins de 3 m s'écartent et se figent 2 s, recharge 8 s |
| 11 | 16h30 | Marc et Arnaud | RDC (bureau de Marc, accueil), chantier de Saint-Aaron (plateau béton) | « Imposer le Respect » (dernier niveau) : les équipes du chantier d'Arnaud se rebellent ; Marc, flatté, vient l'aider à « les mater » | écrit (voir ci-dessous) : bagarre de 100 s en relais Arnaud / Marc toutes les 20 s, salves de 8 ouvriers, 2 coups par ouvrier (+2 CA, +2 ambiance ; coup reçu -1 / -1), puis boss intérimaire CRD (40 coups, relais 10 s, CA +10 et ambiance +10) | Marc : coup de gueule (📢, 3 ouvriers au travail) ; Arnaud : menaces (☝️, un coup à 4 ouvriers) ; une fois par relais |

**Scène finale « Le Bilan » (17h30)** : non jouable, une seule fin (décision du 2026-12-19), détaillée
plus bas (§ Fin).

Fils qui relient les niveaux : le chantier du Rosais (niveaux 4 et 7) ; Adelson endormi (niveaux 6
et 8, pose « endormi debout » déjà dessinée) ; Florent et ses questions (niveaux 5 et 10) ;
Chrystelle (niveaux 3 et 11) ; Christina et son fouet (niveaux 9 et 11) ; les jours MM (introduction, niveau 8 et fin) ; la 2CV cabossée (niveaux 8 et 10) ;
le tas d'archives du niveau 10, gardé jusqu'au débriefing de 17h30 ; la Mégane et la punaise du plan (niveaux 6, 7, 8 et 9) ;
les 837 factures de Christina (niveaux 2 à 9, le compte ne bouge jamais) ; la jambe bionique d'Héléna (introduction,
niveaux 4, 6, 8, 10 et fin) ; la flaque de Lyra sur le seuil (de la fin du niveau 3 à la scène finale) ; le bureau glacé
de Guillaume (flocons en permanence ; en y entrant : « Brrr… », le joueur grelotte, le reste de la carte blanchit),
dans tous les niveaux où l'on peut y entrer (module `jeu/froid_guillaume.js` pour les niveaux 4, 6, 7 et 9 ; au niveau 8
on n'y entre pas) ; la trottinette de Jérémie (niveau 7 et fin).

Propositions de Claude pour les cases « à définir » (non retenues) :

- Eric (économie) : mécanique de chiffrage (retrouver le bon prix au m² dans une liste, au
  téléphone avec l'ancien collègue) ; pouvoir « ratio de tête » : révèle la bonne réponse.
- Florent (PC) : fermer des fenêtres d'erreur qui surgissent partout ; pouvoir Ctrl+Alt+Suppr
  (vide l'écran).
- Adelson (fuir Florent) : course-poursuite dans le bureau ; pouvoir « s'endormir debout » :
  Florent attend une réponse qui ne vient pas et finit par partir (réutilise la pose existante).
- Michel (mot de passe) : déduction façon code à couleurs, indices trouvés sur le bureau d'Arnaud ;
  pouvoir « post-it sous le clavier » : révèle un caractère.
- Arnaud (chantier) : les ouvriers ralentissent un à un, il faut aller les « recadrer » ; pouvoir
  « coup de gueule » : onde de choc qui remet tout le monde au travail à l'écran.
- Camille (ingénieur structure) : descente de charges en puzzle, ou tenir un treillis en équilibre ;
  pouvoir « coefficient 1,5 » : absorbe une erreur.

**Niveau 1, Jérémie (8h30, « Le prix du silence »)** : `jeu/niveau1.html`, textes dans
`jeu/textes_niveau1.js`, scénario de Camille du 2026-12-15.

1. Horloge à 8h30 sous le titre ; ouverture sur Jérémie assis sur les toilettes de droite, de dos.
   Scores CA et ambiance à 10 points en haut, qui remontent et disparaissent (ils réapparaissent à
   chaque changement, avec le « +n / -n », 3 s).
2. « Gnnn gnnn », tremblements, sueur. Pas de joystick : un bouton rouge en bas à droite remplit une
   jauge verticale (à droite) qui se vide toute seule ; consigne « Sors vite des toilettes ! ».
   CA -1 toutes les 10 s passées assis. Jauge pleine : Jérémie sort, le joystick apparaît.
3. Pouvoir : péter (nuage jaune-vert derrière lui ; les collègues à moins de 1,5 m râlent ; le pet
   ne compte pour les scores que si un collègue éveillé est à moins de 1,5 m).
   Commandes tactiles : rien n'est cliquable sous le joystick ni sous le bouton du pouvoir.
   Clic sur un collègue : bulle « je travaille » au hasard (Adelson dort debout à l'accueil :
   « Zzz… »). Disque sur son bureau (étage 11.9) : dialogue avec lui-même, qui débloque Guillaume.
4. Bureau de Guillaume (étage 9.2) : le reste de la carte blanchit en fondu, flocons en
   suspension, Jérémie grelotte (« Brrr… ») ; dialogue du Mage Glacé (avant le bureau de
   Jérémie : simple bulle) ; les ballons apparaissent ; en sortant : « Bon, allons voir ces mioches. »
5. Jardin : ballons en 5.9, 2.8 et 3.6, gamins derrière la clôture en 2.10, 5.10 et 6.10
   (`sprites/enfants.py`). Clic sur un ballon (à portée) : Jérémie le ramasse, une flèche balaie
   de haut en bas, « Lancer » le jette. Gamin touché : « HEADSHOT ! », CA +3, ambiance +1, projeté
   à droite hors de l'écran. Après 3 tirs, bulle de fin, retour au bureau, fin du niveau (scores).

**Niveau 2, Eric (9h00, « La Visio du dernier recours »)** : `jeu/niveau2.html`, textes dans
`jeu/textes_niveau2.js`, scénario de Camille du 2026-12-16.

1. Fondu sur l'horloge à 9h00 sous le titre ; Eric à son bureau (RDC 9.6), scores affichés puis
   masqués ; dialogue avec lui-même (« Aïe aïe aïe… », « j'en connais un là-haut… »).
2. Bureau libre : Adelson est retourné à son bureau (étage 9.7) et travaille normalement, Jérémie
   est à son poste ; clic sur un collègue = bulle « je travaille ». Bureau de Guillaume : froid et
   flocons comme au niveau 1 ; dialogue du Mage Glacé, qui envoie Eric vers Vincent, « l'économiste ».
3. Disque sur l'écran d'Eric (après Guillaume) : gros plan sur l'écran, sonnerie, visio avec Vincent
   (« Bargain Economie », portrait en grand, vignette d'Eric), kebab et 100 g de nougat, partage d'écran.
4. Mini-jeu sur l'estimatif partagé (texte d'explication en haut de l'écran) : 6 lots (gros-œuvre,
   charpente, menuiseries, cloisonnement, couverture, peinture) ; Vincent donne son estimation et
   une phrase (boîte de dialogue sous l'écran) ; une jauge verticale va et vient entre x0 et x4
   (1,67 s par trajet au 1er lot, puis 1,5 / 1,29 / 1,08 / 0,92 / 0,75 s) ; bouton STOP (Espace).
   Points de CA selon l'écart e = |r - 2| : e ≤ 0,12 : +3 (zone verte) ; ≤ 0,25 : +2 ; ≤ 0,4 : +1 ;
   ≤ 0,55 : 0 ; ≤ 0,75 : -1 ; ≤ 1 : -2 ; au-delà (sous x1, au-dessus de x3) : -3. Paliers proposés
   par Claude, à ajuster. Verdict affiché après chaque STOP (« Pile ! », « Catastrophe ! »…).
5. Super pouvoir, une seule fois (bouton 🤖 en bas à droite, touche C) : dialogue ChatGPT (« T'es
   resté en francs ? »), lot en cours compté x2 exact, +3.
6. Fin de la visio (« Et t'oublies pas mon nougat hein ! »), retour au bureau : bulle « J'imprime et
   je pose sur le bureau du chef ». Christina est au copieur (RDC 26.2) ; en arrivant (ou en la
   touchant), dialogue : elle a 837 factures à imprimer, Eric attendra son tour. Deux bulles de
   pensée d'Eric (nuage, italique). Disque sur le bureau de Christina (accueil, 19.8) : « Arnaud
   appelle sur ton portable ! » ; Christina court à son bureau (chemin calculé sur la grille de
   collision) et fouille ses tiroirs en suant : allers-retours au hasard devant son bureau, arrêts
   bras tendu, bulles en boucle ; 6,6 s après son arrivée, pensée d'Eric : téléphone scotché
   sous son siège. Disque sur le copieur : Eric prend l'estimatif ; disque sur le bureau d'Arnaud
   (16.3) : il le pose (feuille visible sur le bureau), « mission accomplie », fin du niveau.
   Scores de départ : 10 et 10, ou `?ca=N&amb=N` en attendant les codes de sauvegarde.

**Niveau 3, Chrystelle (9h30, « Une aide inattendue »)** : `jeu/niveau3.html`, textes dans
`jeu/textes_niveau3.js`, scénario et textes de Camille validés le 2026-12-16.

1. Horloge à 9h30 sous le titre ; Chrystelle à son bureau (RDC 21.8). Trois appels à la suite
   (écran « Appel entrant », sonnerie, puis dialogue) : Marc (compte-rendu du Rosais pour 10h, notes
   « déjà sur ton bureau »), Camille (concours de ce soir, mail oublié depuis trois semaines),
   Guillaume (proposition d'étude structure sans aucune info).
2. Panique, idée, « LYRAAA ! » : Lyra (chienne shih tzu de Chrystelle, `sprites/lyra.py`) entre par
   la porte d'entrée et court jusqu'à elle ; dialogue gaga ; elle monte la garde à sa gauche (21.7).
   Lyra ne parle que par onomatopées, sauf à la fin.
3. Garde, 60 s (compte à rebours) : on contrôle Lyra (2 m/s), limitée à l'accueil, à l'attente, à
   l'entrée et au sas. Neuf collègues arrivent par vagues (Jérémie, Eric, Camille, Alexandre K, Héléna,
   Florent, Guillaume, Alexandre, Adelson ; ni Arnaud, ni Marc, ni Christina, ni Michel, ni
   Jean-Michel) : escalier hélicoïdal, couloir du pôle chantier, porte d'entrée (Alexandre K, à
   pied). Chacun vise la place de dépôt la plus éloignée de Lyra (4 places autour de Chrystelle) en
   la contournant ; Lyra à moins de 1,25 m : il recule (bulle de peur, Camille : « Saleté de
   serpillière ! »). Difficulté (réglages `R` de `niveau3.js`, proposés par Claude) : à chaque fuite,
   ou après 2,5 s à hésiter devant Lyra, le collègue s'enhardit (peur de 9 px plus près, jusqu'à
   30 px ; recul plus court ; plus rapide ; quelques dixièmes de seconde sans peur en repartant).
   CA +3 toutes les 10 s ; dossier posé : bulle propre à chacun, CA -6, la pile grossit sur le
   comptoir, le collègue ne revient plus. Super pouvoir « Attaque Lyra ! » (C, Espace, bouton 🐕) :
   portrait enragé en vignette, tous reculent 2,2 s et perdent 2 de courage ; ambiance -1 ; recharge
   15 s. Flèches au bord de l'écran vers les collègues hors champ ; vue élargie pendant la garde.
4. Temps écoulé : chacun retourne à son poste ; on reprend Chrystelle (« Ça y est, c'est terminé… »),
   Lyra la suit. Clic sur un collègue : bulle rancunière ; Christina : ses 837 factures.
5. Marc (13.2) : dialogue ; la carte vire au rose (70 %) sauf un cœur qui bat autour d'eux ; petits
   cœurs ; ambiance +2. Le rose s'efface ; Lyra, jalouse, pleure, part vers la porte d'entrée, se
   retourne sur le seuil, y laisse une flaque et sort. Fondu lent sur Chrystelle et Marc, fin (scores).

**Niveau 4, Héléna (10h00, « Les Progrès de la Médecine »)** : `jeu/niveau4.html`, textes dans
`jeu/textes_niveau4.js`, carte `maps/rosais_map.py` ; scénario de Camille du 2026-12-16, trame,
dialogues et suggestions validés dans un document de conception à part.

1. Horloge à 10h00 sous le titre ; Héléna à son bureau (étage 13.9). Marc monte par l'escalier
   hélicoïdal : il ne s'en sort pas avec le Rosais, Héléna fera les OPR, « pas pour tout de suite » :
   dans dix minutes ; il redescend (« 400 mails »). Héléna seule : le dossier de Jean-Michel.
2. Camille (12.2) : mettre le dossier de Jean-Michel en dessous de la pile (« le mien y est depuis
   2019 »). Disque sur le bureau d'Héléna : le dossier passe sous la pile, ambiance -1. Disque sur
   la porte d'entrée (la flaque de Lyra du niveau 3 est toujours sur le seuil : « Beurk… ») ;
   carton « Résidence Le Rosais, 10h15 ».
3. Mini-jeu, 60 s, carte des appartements (couloir à droite, A01 à A05 à gauche, 6 réserves
   chacun : carreau fissuré, trace sur un mur blanc, évier sale, tache au sol, vitre rayée, meuble
   de cuisine de travers). À 75 cm d'une réserve : bras tendu, flash, compteur +1, gommette fluo ;
   CA +1 toutes les 2 réserves ; bulles au hasard. Appareil photo dans la main droite, aussi
   pendant la marche. Jambe bionique (🦿, touche C) : vitesse x2 pendant 8 s, clignotement jaune,
   recharge 20 s depuis l'activation ; bulles « Gogo gadgeto JAMBE ! », « Aïe, mes ligaments »,
   et 10 s après la première activation « Incroyable cette jambe, on n'arrête pas le progrès ! ».
   Fin : ambiance +4 si au moins 3 appartements sont complets.
4. Retour sur le seuil de la porte d'entrée : à 2 m de Chrystelle, Héléna se fige, tremble et sue,
   Chrystelle se retourne une seconde (émojis de colère) ; souvenir de Lyra : elle ira voir Marc.
   Marc (13.2) : « 12437 réserves » ; il part chez Chrystelle en semant des cœurs ; la caméra reste
   sur Héléna ; fondu, fin du niveau (scores).

**Niveau 5, Florent (10h30, « L'Homme et la Machine »)** : `jeu/niveau5.html`, textes dans
`jeu/textes_niveau5.js` ; scénario de Camille du 2026-12-16, trame, dialogues et suggestions validés
dans un document de conception à part (avec ses retouches).

1. Horloge à 10h30 sous le titre ; gros plan sur l'écran de Florent : Revit et la maquette d'un
   bâtiment, un clic sur une poutre, cinq erreurs Revit ; « Quel logiciel pourri ! ». Chaque erreur
   fermée laisse place à une erreur Windows, la dernière à l'écran bleu (en fait une fenêtre, avec une
   minuscule croix en haut à droite).
2. Tournée : toucher chaque collègue (bulle de Florent, puis refus) ; compteur « Collègues : 11 ·
   Restants : n » ; Camille refuse trois fois (« Demande à nouveau à Camille », « Demande une troisième
   fois à Camille ») ; Christina et Eric (RDC) ; Marc est chez Chrystelle (petits cœurs) ; bureau de
   Guillaume glacé. Arnaud est sur chantier, Jean-Michel et Michel hors carte.
3. Retour au poste, disque sur le téléphone : appel de Sébastien (portraits seuls,
   `sprites/ancien02_portraits.py`) : jours MM, potes de sanglier, explication « d'enfant de 5 ans »,
   voix d'ange.
4. Mini-jeu, 44 s (11 phrases, une toutes les 4 s : la SAAB, le sanglier, les pièces, le blind test) ;
   vue élargie sur tout l'étage ; 📢 / Espace / C / E monte le volume (+2,5 %), qui redescend seul
   (4,8 %/s + 12 %/s x volume, soit ~6,7 appuis/s pour tenir 100 %) ; la bulle de Florent grossit (majuscules au-dessus de 70 %) ; les
   collègues râlent au fil du volume (Christina et Eric d'en bas, depuis le vide) ; l'écran et les
   vitres du garde-corps tremblent au-dessus de 85 % ; Sébastien en vignette. Score : CA et ambiance
   + arrondi(10 x volume final).
5. Camille (« Bon. Ça suffit. ») vient au poste de Florent : gros plan, clic sur la croix de l'écran
   bleu, « Fallait juste cliquer sur la croix, Florent. » ; en repartant : « Un ingénieur structure
   qui fait la hotline… ».
6. « Bon. Au boulot. », pensée pour Sébastien, défilé de 6 souvenirs en gros pixels (photos
   pixellisées à 128 px de large, `sprites/souvenirs.py`), « FLOB + SEB 4 LIFE » en dernier ; fondu
   au noir, fin (volume final et scores).

**Niveau 6, Alexandre (11h00, « Les Mesures Impossibles »)** : `jeu/niveau6.html`, textes dans
`jeu/textes_niveau6.js`, carte `maps/chantier_map.py` ; scénario de Camille du 2026-12-16, trame,
dialogues et suggestions validés dans un document de conception à part (avec ses retouches).

1. Ouverture au bureau d'Alexandre (étage, 15.9), dialogue avec lui-même : le diagnostic traîne
   depuis deux mois, il lui faut un projeteur.
2. Bulles automatiques à moins de 3 m (réarmées à 4 m) : Héléna (jambe bionique à recharger),
   Jérémie (rendez-vous aux toilettes), Florent (son retard, maintenant que son PC marche). Adelson
   dort debout (9.7) ; on ne peut le réveiller (le toucher) qu'après les trois refus. Il suit
   Alexandre en bâillant, se rendort parfois en chemin (le toucher le réveille).
3. Préparatifs, dans l'ordre qu'on veut, sans liste à l'écran : mallette rouge du Ferroscan (au sol à
   gauche du bureau), sac à dos (meuble de l'entrée, au-dessus du copieur : « le mètre laser est
   dans le sac, pour une fois »), clés de la Mégane (Christina), plan du stationnement scotché sur la
   porte du local rangement, derrière Chrystelle (seule porte intérieure dessinée, par le jeu). Porte
   d'entrée sans tout : CA -1 à chaque tentative et une bulle pour le premier oubli (clés, sac, plan,
   mallette), réarmée à 2 m ; sans Adelson réveillé à côté, on ne part pas.
4. Chantier, vue entière du plateau : Adelson au centre à sa table (papier, crayon). 60 s : un disque
   apparaît à 75 cm d'un des 20 points de mesure ; tir laser visible (0,6 s) ; CA +1 si Adelson note,
   -2 s'il dort. Il s'endort toutes les 5 à 9 s (bâillement 1 s avant) ; le toucher le secoue.
   Chanson Disney (🎤 / C) : 10 s éveillé, recharge 25 s, ambiance -1. Les pigeons s'envolent quand
   on approche.
5. Grille du Ferroscan sur le voile du noyau (Adelson suit) ; gros plan : gabarit blanc de 4 x 4
   cases, 4 passes horizontales puis 4 verticales dans l'ordre, au centre des cases ; le Ferroscan
   (marque HILTI) suit le doigt, tourné de 90° pour les passes verticales. Passe k :
   p = f·max(0, 1 − e/0,3) (f = part de la grille parcourue, e = écart moyen en cases ; passe à
   refaire si f < 0,5) ; CA + arrondi(10 · moyenne des p).
6. Retour au bureau : Adelson part se recoucher ; « Bon, plus qu'à rédiger le diag. » Déposer le sac
   (meuble), rendre les clés (Christina), retirer la punaise de la Mégane sur le plan (« c'est MA voiture ! »), poser le
   Ferroscan à côté du bureau. S'asseoir avant : CA -1 et une bulle (réarmé à 2 m). Chute : écran
   Word « DIAG_v1_FINAL_def.docx » vide, « … Bon. Un café d'abord. » ; fin (cotes, Ferroscan /10,
   scores). Marc est revenu à sa place.

**Niveau 7, Alexandre K (11h30, « Un travail d'équipe »)** : scénario de Camille du 2026-12-17 ; trame,
dialogues, règles et suggestions validés par Camille le 2026-12-17 dans un document de conception à part ; cartes
`maps/route_map.py` (route qui boucle, 4 tronçons, et arrivée au chantier du Rosais). Construit : `jeu/niveau7.html`.

1. Appel au bureau (RDC 9.2), bulles d'Alexandre K seulement : problèmes loufoques au Rosais, lot par lot, avec
   les entreprises du chantier ; sa voiture est au garage.
2. Christina donne les clés de la Mégane et l'envoie au plan de la porte du local : plus de punaise (retirée par
   Alexandre au niveau 6). Le joueur devine d'aller voir Alexandre (étage 15.9) : mauvaise foi, il garde la Mégane.
3. Le joueur devine d'aller au garage : la 2CV d'Arnaud (voiture perso), hésitation puis départ. La porte de garage
   s'ouvre, la 2CV recule sur le trottoir ; Guillaume sort en courant et saute sur le toit (bananes).
4. Affiche « Super Urgence : Le Rosais » qui tourne et grossit jusqu'au plein écran ; mini-jeu de la route, 60 s.
5. Arrivée au Rosais : Alexandre K part régler les problèmes (CA +10) ; Guillaume sort une trottinette du coffre
   (celle de Jérémie), chute deux fois sur le chantier, jure et rentre au bureau.

   Réglages retenus (doc validé) : vue sur toute la largeur de la rue (~18 m de route visibles) ; 2CV au tiers bas,
   joystick gauche-droite (4,7 m/s) et haut-bas sur la moitié basse (accélérer, freiner) ; défilement de 5 à 8 m/s ;
   trafic dans notre sens (1,6 à 3,4 m/s ; tracteur, voiturette, toupie béton), une voiture toutes les 2 s puis
   1,25 s (deux côte à côte : 15 % des cas, 2e moitié seulement), changements de voie avec clignotant 0,6 s avant dans la 2e moitié, rabattement à gauche avant les travaux ;
   choc (voiture ou décor) CA -2, 2,7 s de clignotement sans nouveau malus ; banane 🍌 (C, Espace) toutes les 10 s
   sur la voiture la plus proche devant à moins de 6 m (bouton éteint sans cible), ambiance +2, la peau reste sur la
   route (glissade de 1 s) ; feu du carrefour qui passe au rouge (piéton qui râle, sans pénalité) ; indices :
   Guillaume à son bureau après le refus d'Alexandre, pensée de secours 60 s après le plan ; porte d'entrée sans
   voiture : « À pied ? Pas possible. » ; à la 2e chute, le chapeau de Guillaume s'envole et revient d'un geste du
   bâton ; voix du hall avant le fondu ; écran de fin avec voitures dépassées, bananes, chocs.
   Retouches de Camille (2026-12-17, après essai) : véhicules de la route, 2CV comprise, dessinés à 0,72 de
   l'échelle des cartes (place pour passer) ; trafic moins dense ; lampadaires et poubelles sur les trottoirs
   (chocs), sauf au carrefour, sur les passages piétons et le long des travaux (voie bouchée) ; affiche laissée
   3 s de plus ; trottinette de Guillaume de profil, trajet en zigzag, gros plan (x 1,8) qui le suit ; à la fin,
   il continue en zigzag sur la route jusqu’à sortir de l’écran.
   Sprites : `sprites/route.py` (véhicules vus de dessus, Guillaume sur le toit, banane, trottinette) et
   `sprites/affiche.py` (affiche pixellisée, marques remplacées par la parodie « ECB »).

**Niveau 8, Jean-Michel et Michel (14h00, « Agents infiltrés »)** : niveau commun (absorbe l'ancien niveau 13 de
Michel, 16h30) ; scénario de Camille du 2026-12-18 ; trame, dialogues, règles et suggestions validés par Camille le
2026-12-18 dans un document de conception à part. Construit : `jeu/niveau8.html`.

1. Horloge à 14h00 et titre ; bandes noires pendant les cinématiques. Caméra fixe sur le garage et l'entrée :
   Alexandre K ramène la 2CV d'Arnaud cabossée (aile froissée, phare cassé, capote déchirée), le moteur fume gris
   foncé ; il la gare sans un mot et rentre à son bureau ; une flaque d'huile s'étale. **La 2CV cabossée et la
   flaque restent pour les niveaux suivants, jusqu'au débriefing de 17h30.**
2. Jean-Michel et Michel reviennent de déjeuner par le boulevard (Michel porte un pack de bières), voient la 2CV
   fumer (« On n'a rien vu. »), s'arrêtent dans l'entrée : briefing façon film d'espionnage (agents Jean-Mich et
   Mich, oreillettes, montres synchronisées). Jaquette « Mich et Jean-Mich : Agents infiltrés » (parodie « ECB »).
3. Accueil : Christina les accueille comme des visiteurs (« bureaux de Saint-Malo ») ; Michel va voir la
   « nouvelle déco » du bureau d'Arnaud ; on prend Jean-Michel, qui monte à l'étage.
4. Infiltration : Camille, Alexandre, Héléna, Jérémie, Adelson et Florent ont chacun un cône de vision (75° depuis le
   2026-12-19, 60° au départ ; 2,5 m) qui balaie 180° au hasard (30 à 90 °/s, pauses de 0,3 à 1,5 s), borné à leur pièce. À 1,5 m d'un bureau,
   Jean-Michel sort le dossier : s'il est dans le cône de ce collègue (0,2 s), il est vu (ambiance -2, le collègue
   le renvoie avec son dossier) ; sinon, disque sur le coin du bureau, geste de 1 s, dossier posé (CA +3). Un seul
   essai par bureau. Bulles de banalités en approchant (3 m). Bureau de Guillaume : on n'entre pas (« Brrr ! »),
   flocons en suspension en permanence. Super pouvoir « Voilà voilà » une seule fois.
5. Après 3 essais, oreillette : on prend Michel dans le bureau d'Arnaud (il ne peut pas en sortir). PC verrouillé
   (cases 4 + 3 + 7 lettres) ; tas de post-it loufoques à écarter au doigt ou à la souris jusqu'à
   « Mot de passe : miam miam ». Oreillette : « Trouve-moi ce qu'Arnaud aime manger. »
6. Jean-Michel va voir Camille (dialogue : viennoiseries le matin, pinard après 10 heures) ; oreillette
   « Viennoiseries et vigne ». Michel tape « pain aux raisins » (clavier à l'écran ou physique ; pensée d'indice
   après 3 erreurs, 1re lettre de chaque mot après 6), ouvre « Congés MM », règle les jours (0 à 30, flèches) :
   CA et ambiance + max(7 - |n - 7|, -5). Oreillette : « Mission accomplie. Je vais t'aider à mon tour. »
7. Retour à Jean-Michel ; Michel n'est plus visible. Avant le dernier essai : « J'AI RAMENÉ DES BIÈÈÈÈRES ! » en
   gros, tout l'étage descend en courant, le dernier bureau est libre. Salle de pause : tout le monde autour de la
   table, Jean-Michel prend une bière, bulles (Guillaume, Alexandre K et la flaque, Eric, Florent, Christina et la
   note de frais), cœurs de Marc et Chrystelle, « Santé ! », regard complice (éclat sur les lunettes ; dans le
   dialogue « Mission accomplie », portraits à lunettes noires avec une étoile qui scintille),
   jaquette « Mission Saint-Malo réussie » (6 s) avec le bilan par-dessus (dossiers, fois vu, jours MM, scores).

   Sprites : `sprites/agents.py` (2CV cabossée, dossier, pack, bouteille, mains de Jean-Michel et Michel en marche),
   `sprites/lunettes_noires.py` (portraits à lunettes noires des deux agents, étoile),
   `sprites/jaquette1.py` et `jaquette2.py` (jaquettes pixellisées par `outils/pixeliser_affiche.py`, marques
   remplacées par la parodie « ECB » ; images d'origine jamais versionnées).

**Niveau 9, Christina (15h00, « Du Beurre dans les Épinards »)** : scénario de Camille du 2026-12-19 ; trame, textes,
règles et suggestions validés par Camille le 2026-12-19 dans un document de conception à part. Construit : `jeu/niveau9.html`.

1. Horloge à 15h00 et titre ; gros plan sur l'écran de Christina : « Facturation_mois_dernier.xls » (le fichier de l'intro),
   colonne « Ce mois-ci » pleine de « ? » pour Jean-Michel, Guillaume, Camille et Alexandre ; l'écran tremble.
2. Accueil : dialogue de Christina avec elle-même (le mois de retard, « les grands moyens », un outil).
3. RDC libre : meuble de l'entrée (25.1) : perceuse, mètre, niveau à bulle, puis le fouet (claquement à vide) ; il reste
   dans sa main pendant la marche. Bulles des collègues du bas, différentes avec le fouet. 2CV cabossée et flaque au garage.
4. Étage : « ET VOTRE FACTURATION, LES GARS, ALORS ?! » ; les quatre fuient, Adelson dort, Florent, Jérémie et Héléna
   restent assis (une bulle chacun à 2 m).
5. Poursuite, 60 s, vue élargie, escalier fermé : fouet (bouton pixel art, Espace, E, C) toutes les 2 s dans la dernière
   direction (8 directions) ; il touche entre 1,20 et 1,80 m à ± 30° (croix au sol à 1,50 m, verte quand c'est bon ;
   « Trop près ! »). Fuyards : 0,96 m/s au calme, en panique à moins de 3,5 m (Alexandre 1,68 m/s, Camille 1,56,
   Jean-Michel 1,44, Guillaume 1,38 ; Christina 1,5) vers un point loin de Christina, pause de 0,8 s toutes les 3 à 5 s de course. Touché : CA +7,
   ambiance -1, « D'accord, je vais faire la facturation… », retour à son bureau par la grille de collision. Petites bulles
   (« Facturation LB en premier ! »), flèches vers les fuyards hors champ.
6. À 60 s ou au 4e touché, les autres rentrent (sans malus). Ranger le fouet (meuble), s'asseoir (« Le fouet d'abord »
   sinon) : gros plan, les montants des collègues touchés arrivent (Jean-Michel 24k francs CFA, Guillaume 45k roubles,
   Camille 27k yen, Alexandre 84k Dong) ; bulles de satisfaction ; bilan (convaincus, coups,
   coups dans le vide, temps restant, scores).

   Sprites : `sprites/fouet.py` (fouet enroulé, manche, icône ; la mèche du coup est tracée par le jeu).

**Niveau 10, Adelson et Camille (15h30, « Les Bricoleurs du Dimanche »)** : `jeu/niveau10.html`, textes dans
`jeu/textes_niveau10.js`. Niveau commun : il absorbe l'ancien niveau 11 de Camille ; l'ancienne mission d'Adelson (fuir Florent) devient un clin d'œil.
Scénario de Camille, trame et suggestions validées le 2026-12-19 (document de conception du niveau).

1. Horloge à 15h30 et titre. Gros plan de l'écran de Camille : le calcul compliqué ne converge pas
   (« Itération 4 237… »). Dialogue de Camille seul ; premier tremblement : tout l'étage tremble 2 s, puis toutes les
   8 s jusqu'au 5e dépôt (bulle d'un collègue proche ; pendant un dialogue, la scène tremble, pas le bandeau).
   Vignette « vue en coupe » de la charpente (d'après l'élévation fournie par Camille) en haut à droite : elle
   fléchit à chaque tremblement, le tas d'archives y monte.
2. Milieu de l'étage (centre du pôle structure, entre 12.6 et 13.7) : vignette en grand, diagonale flambée,
   poussière et gravats ; « Un ingénieur ne panique pas. Un ingénieur vérifie. »
3. Logiciel de calcul (Robot Structural Analysis, vrai nom ; fichier « Charpente_renforts_Alexandre.rtd ») :
   glisser 2 appuis, 6 charges (G, neige, vent sur chaque arbalétrier) et la section (L 40x40x4, seule section de
   la bibliothèque d'Alexandre), puis Calculer. Trop tôt : message détaillé (modèle instable, aucun cas de charge,
   cas de charge incomplets, barres sans section), CA -1 ; compteur « Appuis · Charges · Section » ; après 2 erreurs,
   les cibles vides clignotent. Résultat : taux de travail 637 %, arbalétriers en rouge, déformée exagérée.
4. Guillaume (bureau ouvert et glacé comme aux niveaux 1-2 : flocons, Camille grelotte, masque blanc autour du bureau ; la
   scène se lance à moins de 1,6 m de Guillaume ou en le touchant) : la « nouvelle ressource », le « breuvage approprié ».
   Le colosse qui entre dans ce bureau crie « Adelson pas froid ! » (à chaque entrée, sans masque blanc).
5. Salle de pause : post-it d'Arnaud sur la machine (« NE PAS DONNER DE CAFÉ À ADELSON ») ; Camille (qui déteste
   le café) prend une tasse et comprend : Adelson.
6. Bureau d'Adelson (9.7) : il dort ; Camille pose le café ; GLOU GLOU GLOU, éclair vert, il grandit jusqu'à
   2 fois sa taille (sans devenir vert), « GRAAAAH ! », dialogue en homme des cavernes. Fondu, on prend le colosse (plus de carton « 16h00 », 2026-12-20).
7. On prend le colosse (6 m/s, empreinte 1,5 fois, vue élargie à ~9 m) : 5 allers-retours entre les rayonnages du
   garage (ils se vident) et le tas au milieu de l'étage (5 stades de 0,8 à 2 m, qui bloquent le passage) ; prise
   et dépôt : disque, geste de 0,6 s ; brassée sur la tête. Chargé, il avance 2 fois moins vite pendant les
   tremblements. Un collègue sur son chemin est bousculé (tourne, tombe 1 s ; ambiance -1 une fois par collègue et
   par aller-retour) ; Florent le suit avec Revit et l'attend en haut de l'escalier. Bulles au premier passage
   devant chaque collègue. 4e dépôt : Alexandre et la charge d'exploitation ; pensée de Camille : « 2,5 kN/m² en
   bureaux… des archives, c'est plutôt 7,5. » (EC1, catégories B et E1).
8. 5e dépôt : la charpente tient (vignette en grand, elle se redresse), plus de tremblement ; CA +10 et ambiance
   +10 ; bonus de temps (65 s : CA +6, 80 s : CA +3 ; meilleur temps mesuré ~55 s) ; Adelson se dégonfle et
   retourne dormir. Camille retourne à son poste ; bilan (erreurs du modèle, temps, collègues bousculés).
   **Le tas d'archives reste jusqu'au débriefing de 17h30**, comme la 2CV cabossée et sa flaque d'huile.

   Sprites : `sprites/colosse03.py` (colosse : marche et bras levés, extrait à ~60 px de la planche de Camille par
   `outils/extraire_colosse.py` puis agrandi x2), `sprites/colosse03_portraits.py` (colere seul, affiché 1,25 fois
   plus grand), `sprites/archives.py` (brassée, tas en 5 stades, main de Camille pour la tasse). Les rayonnages du
   garage et la machine à café sont exportés en points par `maps/rdc_map.py` ; l'écran de calcul et la vignette sont
   dessinés par le jeu. Jean-Michel au poste provisoire 11.7, Michel absent.

**Niveau 11, Marc et Arnaud (16h30, « Imposer le Respect »), dernier niveau** : `jeu/niveau11.html`, textes dans
`jeu/textes_niveau11.js`. Niveau commun : il remplace les anciens niveaux 11 (Marc) et 12 (Arnaud) ; le jeu passe à
11 niveaux. Scénario de Camille, trame, dialogues et suggestions validés le 2026-12-19 (document de conception du niveau).

1. Horloge à 16h30 et titre. Bureau de Marc : appel d'Arnaud, paniqué (chantier de Saint-Aaron, les équipes se
   rebellent) ; Marc refuse (il a le Rosais), puis cède quand Arnaud le dit « fort, charismatique, beau ».
2. RDC libre : bulles de Marc en marchant (« Fort. », « Charismatique. », « Beau. »), des collègues du bas, de la 2CV
   cabossée ; escalier refusé. Porte d'entrée sans avoir parlé à Chrystelle : « Je n'ai même pas dit un mot à
   Chrystelle… ». Chrystelle (à 1,5 m ou en la touchant) : scène rose et cœurs comme au niveau 3, Marc
   mélodramatique, « sois prudent » ; ambiance +2. Marc part par la porte d'entrée.
3. Carton « Chantier de Saint-Aaron, 16h50 » ; écran noir, onomatopées de bagarre ; dialogue Marc / Arnaud (« Les
   mater. »). Affiche « Mortal Chantier : St Aaron » (fournie par Camille, pixellisée, parodie « ECB ») qui tourne en
   grossissant, comme au niveau 7 : le chantier n'est pas montré avant. Puis Arnaud remet le courant : la lumière revient
   en clignotant sur 8 ouvriers.
4. Bagarre de 100 s sur le plateau béton de Saint-Aaron (`maps/saint_aaron_map.py` : 2 files de poteaux, noyau
   d'escalier, trémie du sous-sol avec néon rose « SOUS-SOL ») : **Arnaud commence**, relais toutes les 20 s (le
   personnage dont on reprend le contrôle clignote 1 s) ; joystick,
   bouton 👊 (Espace) et super pouvoir au-dessus (C), une fois par relais. Salves de 8 ouvriers (escalier du noyau et
   trémie du sous-sol) ; 2 coups par ouvrier ; un ouvrier maté sur 3 reste assommé au sol, les autres vont travailler
   (2 au plus par poste, sinon ils partent travailler ailleurs) ; +2 CA et +2 ambiance par ouvrier maté par le
   personnage joué, -1 et -1 par coup reçu ; l'autre se bat seul sans marquer ni perdre de points. Compteur de combo
   (sans effet sur les scores). Marc : coup de gueule (3 ouvriers au travail) ; Arnaud : menaces tour à tour (alcool
   interdit ; Christina et son fouet, qui passe 2 s au bord de l'écran ; strip-teaseuses du sous-sol, le néon s'éteint),
   un coup à 4 ouvriers au plus. Bulles plus petites pendant la bagarre.
5. Boss : l'intérimaire de chez CRD (taille du colosse du niveau 10, « CRD » dans le dos), les autres retournent au
   travail et l'encouragent ; 40 coups, barre de vie en haut, relais toutes les 10 s ; garde après 5 coups, frappe au
   sol (cercle de 2 m) ; un super pouvoir lui retire 3 points. Assommé : CA +10, ambiance +10.
6. Fin : lumière orangée de fin de journée, le chantier repart, Arnaud remercie Marc ; ils repartent côte à côte vers
   le bureau (débriefing de 17h30) ; bilan (ouvriers matés par chacun, assommés, coups reçus, meilleur combo, temps du boss).

   Sprites : `sprites/ouvriers.py` (3 ouvriers, casques orange, jaune et blanc, extraits de la planche de Camille par
   `outils/extraire_ouvriers.py` : marche, coup, travail, assommé), `sprites/boss_crd.py` (boss 2 fois plus grand :
   marche, coup, garde, assommé), `sprites/affiche_niveau11.py` (affiche, `outils/pixeliser_affiche11.py`). Christina
   et son fouet reprennent `sprites/fouet.py`. Images de Camille jamais versionnées.

### Scores

Deux scores seulement, en **points sans borne, à faire monter le plus haut possible** (plus de
jauge sur 100, décision de Camille du 2026-12-15 ; départ à 10 au niveau 1) :

- **Chiffre d'affaires**
- **Ambiance de travail**

Elles évoluent **en direct** : une action peut faire monter ou baisser l'une, l'autre ou les deux
(ex. : le pouvoir de Jérémie fait monter l'ambiance et baisser le CA ; Jean-Michel pose un dossier :
CA ↑ ; s'il se fait voir : ambiance ↓).

### Fin : « Le Bilan » (17h30, scène non jouable)

**Une seule fin** (décision de Camille du 2026-12-19) : Arnaud est content quel que soit le score.
Trame validée par Camille dans le document de la scène ; page `jeu/fin.html`, textes `jeu/textes_fin.js`.

1. Horloge 17h30. Marc est déjà à son poste ; Arnaud entre par la porte d'entrée ; Lyra, qui attendait dehors, le double
   dans l'entrée (« Wouf ! ») et rejoint Chrystelle (pensée « Un chien ? Qui a laissé entrer un chien ? »), puis il voit la flaque de Lyra (« Et qu'est-ce que c'est que ça, par terre ?! ») ; pensée « odeur d'essence ».
2. « RÉUNION GÉNÉRALE !! » : tout le monde aux places de l'intro (2CV cabossée, flaque et tas d'archives restés).
3. Revue : Arnaud interroge chacun dans l'ordre des niveaux ; chacun se justifie par la mission de son niveau
   (sueur, bulles, frissons après Christina, cœurs après Marc). Lyra est là, devant Chrystelle : elle grogne
   après la réponse de Chrystelle et Arnaud prend peur (« … Gentil, le chien. Gentil. ») ; elle suit en salle de pause. Alexandre K : « En covoiturage. Avec Guillaume. »
   Guillaume avant Adelson ; Adelson endormi (« … Pardon ? ») ; Marc « beau, fort et charismatique » (« Ça, c'est vrai »).
4. Arnaud va voir les chiffres à son bureau : fichier « Bilan_17h30.xls », compteurs CA et ambiance (scores
   cumulés), « Quoi ?? », « Mais quelle bande de… de… GÉNIES ! ». Le dossier « Futur licenciement Florent » reste sur l'écran.
5. « Réunion générale… en salle de pause ! » : tournée et jours MM rendus (pensée de Michel : « Déjà fait. »),
   Adelson somnambule, Jérémie cherche sa trottinette (Guillaume : « Hmm. »), pack vide (Michel),
   Arnaud va chercher des bières au garage : « Ma 2CV ?!?! » puis « AAAAAAAAHHHH !!!! ».
6. Dézoom pendant le cri (échos et ondes partis d'Arnaud, rotation jusqu'au nord en haut, marqueur sur le bureau) : carte du jeu ->
   6 captures satellite pixellisées -> Bretagne redessinée d'après Natural Earth (domaine public).
   Mention « Images satellite © Google » affichée tant qu'une capture est visible (règles Google).
7. Générique sur la carte : « ECB - Une journée ordinaire », « Une création originale de Studio Lemoine », « Avec : »,
   chaque collègue (nom + portrait neutre, Adelson endormi), « avec la participation de » Vincent, Sébastien,
   Lyra (enragée), puis « Arnaud, alias « Le Boss » » ; FIN, scores, « Merci d'avoir joué ».
8. Après le générique : Alexandre K au garage devant la 2CV, « Je peux expliquer… ».

Flaque de Lyra toujours sur le seuil (ajoutée le 2026-12-20). Non retenues : notation façon bureau de contrôle, 3 fins selon les jauges.

### Contrôles et interface

- **Format portrait**, **joystick virtuel en bas à gauche**, **bouton « super pouvoir » en bas à
  droite**. Sur PC : colonne portrait centrée + clavier (à confirmer).
- **Super pouvoir** propre à chaque personnage, sur **jauge de recharge**. Un pouvoir peut faire
  intervenir un autre collègue en renfort.
- Certains niveaux utilisent le toucher direct (ferroscan d'Alexandre : tracer au doigt) : prévoir
  un repli souris sur PC.

### Écran d'accueil, pause et codes de sauvegarde (2026-12-20)

- **Écran d'accueil** (`jeu/index.html`, dessins `sprites/accueil.py`) : la façade rénovée d'ECB entre ses deux voisins,
  à l'aurore (le soleil se lève derrière le pignon) ; le logo ECB tombe en haut de l'écran, se fissure, son coin bas gauche
  tombe sur le trottoir et le B pend à un fil ; « Une journée ordinaire » ; boutons « Jouer » (intro puis niveau 1),
  « Code de sauvegarde », et « Continuer » quand une partie est gardée dans le navigateur. Animation toujours vue en entier.
- **Arrivée des collègues** (demande de Camille du 2026-12-22), pendant l'aurore et avant le logo : Arnaud de la droite
  (2,5 s de marche, soleil encore derrière le bureau ; il allume en entrant la lumière du hall, visible par la porte vitrée et son imposte, éteinte vers 17 s quand il fait jour ; la fenêtre du haut reste éteinte), Christina (droite, apparaît quand Arnaud est à la porte),
  Eric (gauche), Marc (gauche), Alexandre K (droite), Chrystelle (droite), Héléna (droite), Jérémie en trottinette sur la
  chaussée (gauche, monte par le bateau, descend devant la porte), Alexandre et Adelson ensemble (gauche ; elle s'endort
  debout, il se retourne et revient la chercher), Guillaume en volant (droite, se pose devant les bureaux dans un souffle
  glacé, sans bruitage), Florent (droite), enfin Camille en retard, en courant (droite), qui rate la porte, freine, « ! », revient et entre.
  Environ 1 s (jamais la même) entre deux entrées ; tout le monde est rentré vers 22,7 s, le logo tombe à 23,2 s, boutons
  à 29,2 s. Rue redessinée 3 fois plus fine (36 px/m, comme le teaser) pour les personnages 48 x 64 ; ciel et logo restent à
  12 px/m. Plus de zZ à la fenêtre allumée (Adelson arrive désormais de dehors).
- **Pause** dans l'intro, les 11 niveaux et la scène finale : ❚❚ en haut à gauche, Échap ou P ; Reprendre, Recommencer,
  Écran d'accueil, code de départ du niveau.
- **Code de sauvegarde** (`jeu/sauvegarde.js`) : il ne garde que **le niveau de départ et les scores** (chiffre
  d'affaires et ambiance) ; 8 caractères `XXXX-XXXX`, base 32 sans 0/O/1/I : niveau 4 bits, scores 11 bits chacun
  (± 1023), contrôle 14 bits, données brouillées par le contrôle. Affiché en police lisible sur l'écran de fin de chaque
  niveau avec un bouton « Copier » et « Niveau suivant » ; saisi sur l'écran d'accueil. Remplace la formule C du
  2026-12-15 (notes par niveau), inutile depuis la fin unique.
- Sauvegarde automatique dans le navigateur (localStorage) : le dernier code de fin de niveau (bouton « Continuer »).
- Codes secrets en clin d'œil : piste non tranchée.

### Sons et musiques (2026-12-20)

- Sons et musiques fournis par Camille (originaux jamais versionnés), préparés par `sons/preparer_sons.py` ; bips du
  Ferroscan, pas, gros pas du colosse et baguette de Guillaume synthétisés par `sons/generer_sons.py`.
- **Musiques** : thème du jeu par défaut ; thème de l'accueil ; thème des mini-jeux (Chrystelle, Héléna, Alexandre,
  Christina) ; course en 2CV (niveau 7, de l'affiche à l'arrivée sur le chantier) ; Adelson en colosse ; bagarre de Marc et Arnaud ; Marc et Chrystelle quand un cœur les entoure
  (niveaux 3 et 11) ; souvenirs de Florent et Sébastien ; Mich et Jean-Mich (2 min 25 du début) au niveau 8, de la
  1re jaquette à la fin ; thème final dans la scène finale à partir de « bande de… GÉNIES ».
- **Bruitages** : pets, ballon, chasse d'eau, ding / faux de la jauge x2, Lyra (aboie, grogne, attaque, pleure), étoile et
  jambe bionique d'Héléna, photo, erreurs Windows, écran bleu, démarrage Windows 95, alerte, laser, Nokia, vieux téléphone,
  klaxons, départ et arrivée de course, banane, dérapages, cabosse, fouet, cris de peur, Adelson (grogne, grossit,
  rétrécit), tremblements, coups de poing (hadouken 1 sur 10), « Finish him », cris des héros touchés, boss vaincu, cri
  d'Arnaud, clics des boutons et des ordinateurs ; pas de tous les personnages (atténués avec la distance ; ceux des
  personnages non joués moitié moins forts).
- Réglages : Musique et Bruitages oui/non dans la pause ; 🔊 sur l'accueil. La musique continue d'une page à l'autre.
- Pas de bruits de pas dans l'intro et la scène finale (trop de monde). Niveau 5 : plus Florent crie, plus toute la bande son
  grésille et sature. Niveau 11 : thème du combat dès le dialogue dans le noir, jusqu'à la fin du niveau.
- Première ouverture du jeu : si le navigateur bloque le son, l'accueil affiche « Touche l'écran pour commencer » (ou
  « Clique… » sur PC) et l'animation part avec sa musique au premier geste.

### Teaser (bande-annonce, 2026-12-21)

- Demande de Camille : un teaser en HTML (`jeu/teaser.html`), puis en vidéo une fois validé. Thème du jeu (pas celui de
  l'accueil). Vue fixe en portrait comme le jeu (360 x 640 px affichés x3, 1080 x 1920) : rue d'ECB au soleil, façade de
  l'accueil redessinée trois fois plus fin (36 px/m) pour les personnages 48x64 (`sprites/teaser.py`), grand ciel au-dessus.
- Déroulé (~96 s) : Arnaud sort par la porte vitrée et parle à la caméra (4 bulles) ; le volet du garage remonte, il monte
  dans la 2CV (Charleston bordeaux et noire, dessinée de face et de profil d'après les dessins de Camille), qui démarre dans
  la fumée, sort, tourne dans un nuage et part à droite en fumant (son `moteur_2cv` généré, qui se perd au loin) ; Eric
  sort, regarde à droite 2 s, rentre (« C'est bon, le patron est parti ! Qui veut une bière ? ») ; 5 « Moi ! » aux fenêtres ;
  Lyra fait « ouaf ouaf », Chrystelle, Lyra grogne gentiment ; Revit ; facturation (sans bruit de fouet) ; jambe bionique d'Héléna ; pet et « Dégage, Jérémie !! » ;
  la Mégane ; grognement d'Adelson et café ; tremblement et charpente ; « Fort... Beau... Charismatique... » (mots un à un) ;
  logo ECB intact, « Une journée ordinaire », « Bientôt disponible... » ; Lyra sort, laisse une flaque sur le trottoir et
  part à gauche ; fondu au noir.
- Vidéo (validée par Camille le 2026-12-22, pour WhatsApp) : MP4 720 x 1280, 30 i/s, H.264 + AAC, ~3,4 Mo, par
  `video/exporter_teaser.js`.
- Bulles au style de celles du jeu ; celles des collègues restés à l'intérieur sont posées au-dessus du bâtiment (sur la rive
  du pignon), sans nom : on reconnaît les collègues aux répliques. Bruitages à mi-volume sous la musique.

### Technique

Un moteur commun en vue de dessus sur les cartes RDC/étage pour les niveaux au bureau (1 à 3, 5, 8 à 10,
et les parties au bureau des autres), et des mini-jeux spéciaux pour le reste (visio, réserves, route en 2CV, Ferroscan,
logiciel de calcul, bagarre sur chantier…).

### Éléments graphiques à prévoir (hors 15 collègues, déjà dessinés)

Lyra (chienne de Chrystelle, faite : `sprites/lyra.py`, marche 4 directions et crocs, portraits `lyra_portraits.py`), appareil photo d'Héléna (fait : `sprites/appareil_photo.py`), enfants de la cour de récré (faits : `sprites/enfants.py`, 3 enfants de profil, 2 poses), deux anciens collègues (appels : portrait ; Vincent fait : `sprites/ancien01_portraits.py`, 3 expressions de référence ; Sébastien fait : `sprites/ancien02_portraits.py`, 6 expressions, planche 4 vues gardée pour plus tard), souvenirs du niveau 5 (faits : `sprites/souvenirs.py`, photos pixellisées par `sprites/outils/pixeliser_photo.py`),
ouvriers du chantier, 2CV et voitures vues de dessus, décors extérieurs (appartements
du Rosais faits : `maps/rosais_map.py` ; chantier du niveau 6 fait et validé : `maps/chantier_map.py` ; route et arrivée au Rosais faites : `maps/route_map.py` ; 2CV cabossée, jaquettes du niveau 8 : `sprites/agents.py`, `sprites/jaquette1.py`, `jaquette2.py` ; fouet du niveau 9 : `sprites/fouet.py` ; colosse, archives du niveau 10 : `sprites/colosse03.py`, `sprites/archives.py` ; cour de récré).

### Pistes antérieures (non retenues comme fil conducteur)

- Rendu EXE vendredi 17h, serveur planté. Note de calcul perdue avant le visa du contrôleur
  technique. Machine à café en panne. Pot de fin d'année à organiser en secret.
- Structures alternatives : héros unique (stagiaire) ; journée en boucle.

## 3. Monde

- **Hub** : le bureau (RDC fait, étage à venir).
- **Donjons = chantiers** : sous-sol inondé (rabattement de nappe), étages en coffrage, la grue,
  réhabilitation aux planchers douteux, labyrinthe des archives.
- **Combats de dialogue** : réunion de chantier hebdo, maître d'ouvrage et ses « petites modifs ».

## 4. Objets et mécaniques

| Objet | Usage |
|---|---|
| Casque + chaussures de sécu | obligatoires pour entrer sur chantier |
| Niveau laser | révèle les passages cachés |
| Mètre ruban | grappin / mesurer pour ouvrir |
| Eurocode 2 relié | bouclier |
| Scléromètre | tester les murs, casser ceux qui sonnent creux |
| Clé USB / badge | clés de donjon |

Ennemis : mails « URGENT », invitations Teams, fissures qui se propagent, « petites modifs »,
logiciel qui plante à 99 %. Boss : l'archi (12 m sans retombée), le bureau de contrôle, la grue,
le planning.

Mini-jeux métier : descente de charges en puzzle, ferraillage façon Tetris, Gantt à remettre dans
l'ordre, stabiliser un treillis. Gyroscope (mobile) : niveau à bulle / aplomb de banche, charge en
équilibre à la grue, bille dans un réseau d'évacuation, secouer pour réveiller un collègue.

## 5. Compétences par rôle (exemples à adapter)

- Projeteur : dessine des passerelles.
- Ingénieur calcul : énigmes de stabilité.
- Conducteur de travaux : a la voiture (accès chantiers), parle aux compagnons.
- Assistante : connaît tout le monde, récupère infos et badges.
- Chef : débloque les budgets (portes), disparaît en réunion.

## 6. Personnages

| Id | Prénom | Rôle | Signes distinctifs | Objet fétiche | Validé par l'intéressé |
|---|---|---|---|---|---|
| collegue01 | Jean-Michel | ingénieur structure (niveau 8 avec Michel : dossiers à déléguer) | cheveux bruns courts à frange, lunettes rondes fines, moustache grisonnante, pull marron col V, pantalon marine | à définir | non |
| collegue02 | Alexandre | ingénieur structure | cheveux bruns ondulés en volume, sourcils épais, barbe de quelques jours, pull ocre, pantalon marine, chaussures marron | à définir | non |
| collegue03 | Adelson | projeteur structure | cheveux châtains mi-longs ondulés, moustache et bouc, tee-shirt noir, jean bleu, chaussures marron ; s'endort debout (scénario) | à définir | non |
| collegue04 | Florent | projeteur structure | cheveux blonds courts en épis, lunettes rondes noires, yeux bleus, tee-shirt noir à imprimé jaune et vert, montre, jean brut, baskets gris foncé | à définir | non |
| collegue05 | Héléna | projeteur structure et suivi de chantier | cheveux châtain clair en queue de cheval, boucles d'oreilles, pull noir à manches longues, pantalon bleu nuit, chaussures marron ; un peu plus petite que les autres (~55 px) | à définir | non |
| collegue06 | Marc | suivi de chantier (niveau 11 avec Arnaud) | cheveux gris ras, barbe grise courte, lunettes rondes écaille, veste zippée rouge, tee-shirt et pantalon bleu nuit, chaussures marron | à définir | non |
| collegue07 | Eric | suivi de chantier | cheveux poivre et sel courts, moustache foncée et barbe grise, chemise noire à col, pantalon anthracite, chaussures marron ; carrure large | à définir | non |
| collegue08 | Alexandre K | suivi de chantier | cheveux bruns courts en épis, barbe courte, lunettes rectangulaires gris foncé, pull camionneur bleu marine sur chemise grise, pantalon gris-bleu, chaussures marron foncé ; silhouette élancée | à définir | non |
| collegue09 | Chrystelle | assistante (niveau 3) | cheveux châtains mi-longs ondulés, lunettes rondes (monture brune à reflets bleu-vert), boucles d'oreilles, pull de Noël jacquard (vert, rouge, crème), pantalon noir, bottines marron | à définir | non |
| collegue10 | Christina | assistante | cheveux longs ondulés brun foncé à mèches grises, lunettes rondes (monture brun-rouge), boucles d'oreilles, pull bleu marine, pantalon gris-vert foncé, chaussures sombres ; carrure large | à définir | non |
| collegue11 | Jérémie | projeteur structure | cheveux gris en pointes, lunettes rectangulaires noires, moustache et bouc gris, chemise en jean bleue (poches, boutons clairs), jean foncé, chaussures marron | à définir | non |
| collegue12 | Guillaume | ingénieur structure (pas de niveau : guide transverse) | « le mage glacé » (il fait froid dans son bureau) : chapeau pointu et longue robe bleu glacier à flocons, liserés blancs, cheveux et barbe blancs, lunettes rondes ; colère = souffle glacé | bâton en attente de fer à béton (crosse + retour en pied) ; grimoire « BAEL » (portrait neutre) | non |
| collegue13 | Michel | projeteur structure | cheveux courts gris-brun, barbe grise fournie, t-shirt noir à manches courtes, jean foncé, chaussures marron | à définir | non |
| collegue14 | Camille | ingénieur structure | cheveux châtain clair en bataille, barbe châtain, yeux bleus, chemise blanche à petits pois bleu marine et manches courtes, jean foncé, chaussures marron | à définir | non |
| collegue15 | Arnaud | dirigeant (passe le savon, part sur chantier, niveau 11 avec Marc, débriefing) | cheveux courts brun foncé (front dégarni), barbe de quelques jours grisonnante, chemise bleu ciel manches retroussées, jean foncé, chaussures marron | à définir | non |

Avancement graphique : collegue01 à collegue15 complets (marche, tendre le bras, portraits) ;
collegue03 a en plus la pose « endormi debout » (respiration + zZ) et le portrait `dormir`.
Nouvelles références éventuelles : une planche 4 vues face/dos/profil + une rangée de 6 portraits,
comme pour Alexandre ; jamais de photo dans le dépôt.

Style : détaillé (cadre 48x64, d'après la référence du collègue 2), commun à tous.

Portraits de dialogue : 64x81, 6 expressions (neutre, peur, surprise, colere, pleurs, joie),
palette commune aux 6 ; 7e expression facultative `dormir` (zZ redessiné en glyphe net) ; `collegueNN_portraits.py` -> `collegueNN_portraits.png` (une ligne, 1x).

Animations par personnage : marche 4 directions (planche 3x4) + « tendre le bras » (planche
`_action`, 2 colonnes : mi-course, bras tendu ; 4 directions). En vue 3/4, « devant » = plus bas à
l'écran (face) ou plus haut (dos) : la main suit. Position de la main par frame dans
`collegueNN_mains.json` pour y accrocher l'objet attrapé.

## 7. Lieux

- **RDC** (carte prototype faite) : pôle chantier (7 postes), salle de pause + kitchenette
  (machine à café), sanitaires, accueil, rangement, salle de réunion (table ronde), bureau du
  dirigeant, attente, entrée, escalier hélicoïdal, sas + escalier droit, garage (archives + 2CV
  Charleston), terrasse béton (table verte 3,50 m), jardin.
- **Étage** (carte prototype faite) : pôle structure (6 postes en 2 îlots, meubles bas blancs le
  long de la façade, meuble bas chêne le long du vide), bureaux 01 et 02 (étagère + desserte
  chacun), repro (traceur, plieuse, découpeuse), passerelle vers l'escalier hélicoïdal, vide sur
  l'accueil.

## 8. Prototype de jouabilité (jeu/)

- Jean-Michel (collegue01, sprite 48x64) se déplace en 8 directions (1,5 m/s) au RDC et à
  l'étage ; changement de niveau en marchant au centre de l'escalier hélicoïdal (fondu au noir, arrivée sur le palier à l'est).
- Commandes : clavier (flèches / ZQSD / WASD, Espace) ; tactile : joystick transparent en bas à
  gauche, bouton super-pouvoir en bas à droite avec jauge de recharge.
- Les 15 collègues sont sélectionnables pour test (bouton prénom en haut, touche P, `?perso=NN`).
- Super pouvoir provisoire : geste « tendre le bras » (planche `_action`), recharge 3 s ; le vrai
  pouvoir de chaque personnage viendra avec son niveau (cf. § 2).
- Format portrait : plein écran sur téléphone, colonne centrée 9:16 sur PC ; caméra centrée sur
  le personnage, échelle entière (environ 6 m de large visibles).
- Collisions et calques de profondeur générés par les scripts de cartes ; meubles en volume découpés
  en bandes de profondeur (un meuble long ne passe plus devant un personnage placé à côté).
- **Actions** : disque translucide clignotant en fondu (opacité 0 à 50 %) sur l'objet (teinte jaune à
  portée, 75 cm), actif
  seulement à portée ; geste « tendre le bras » orienté vers l'objet. Test : prendre une tasse sur
  un bureau de l'accueil, la porter (dans la main), la poser sur la table de la salle de pause.
- **Dialogues** (textes dans `jeu/dialogues.js`) :
  - courts : bulle au-dessus de la tête, qui suit le personnage, le temps de la lecture
    (1,5 s + 50 ms par caractère) ; le jeu continue ;
  - longs : jeu en pause, bandeau bleu nuit en bas, portraits des deux interlocuteurs de part et
    d'autre (le PNJ à gauche, le joueur à droite ; celui qui parle en pleine lumière), plaque du
    prénom (dans le bandeau) du côté de celui qui parle, portraits posés sur le bandeau sans être
    masqués (« BAEL » du grimoire de Guillaume visible ; ce portrait n'est jamais retourné), texte tapé
    à environ 1,2 s par ligne (1er appui : réplique entière, 2e appui : réplique suivante), flèches ◀ ▶ entre répliques, bouton « Terminer » grisé sauf à la dernière réplique ;
    texte en Inter (embarquée dans `jeu/polices/`, chiffres 1 et 7 bien distincts) ; Pixelify Sans
    (Google Fonts) seulement pour la plaque du prénom et les boutons.
  - Personnages : pas de disque ; on touche (ou clique) le personnage lui-même, à portée, pour
    lancer son dialogue long ou sa bulle (au-dessus de sa tête). Disques réservés aux objets.
  - Test : Arnaud attend dans le hall et passe un savon sur les jours MM.
- À trancher : extérieur jouable ou non (jardin, terrasse et trottoir le sont dans le prototype),
  zones interdites.

## 9. Private jokes

À collecter (5 à 10 incontournables), chacune validée par les personnes concernées.

## 10. Questions ouvertes

1. Durée : 11 niveaux et 2 scènes en 30 à 45 min, à mesurer en partie complète.
2. Codes de sauvegarde et enchaînement des niveaux : faits le 2026-12-20 (écran d'accueil, `?code=`, « Niveau suivant »).
3. Validation par chaque collègue de son personnage et des blagues qui le concernent (colonne du § 6).
4. Hébergement : GitHub Pages, publié à chaque fusion sur `main` (2026-12-20) ; mode de partage aux collègues à décider.

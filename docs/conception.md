# Document de conception

État : brainstorming. Rien n'est figé sauf ce qui figure dans `decisions.md`.

## 1. Pitch

**Titre provisoire : « ECB – La débandade ».**

Jeu d'aventure 2D rétro (vue de dessus, action-aventure 16 bits) dans les bureaux d'un BE structure
et suivi de chantier. Les collègues sont les personnages (vrais prénoms). Humour, private jokes,
quêtes. Durée visée : 30 à 45 min.

## 2. Scénario et structure (retenus le 2026-12-15)

- **Fil conducteur** : Arnaud, le responsable, passe un savon à toute l'équipe car les résultats ne
  sont pas bons. Il donne une journée pour tout remettre en ordre, puis part sur chantier.
- **Relais de personnages** : chaque collègue a **son niveau** ; le joueur incarne le collègue du
  niveau, avec une quête principale. **Ordre des niveaux imposé.**
- **Horloge** : la journée avance (8h30 → 18h environ) ; l'heure est affichée au début de chaque
  niveau (chaque niveau = un créneau de la journée).
- **Fin** : Arnaud revient ; débriefing avec tous les collègues, en fonction du score de chaque niveau.
- Pistes non tranchées : appels d'Arnaud depuis le chantier entre deux niveaux (« Allô ? Ça capte
  mal… ») pour donner indices et score intermédiaire ; intermèdes pause café / déjeuner ; finale où
  l'on alterne entre les personnages pour tout ranger avant qu'Arnaud passe à chaque poste ; carte du
  bureau servant de liant entre les niveaux (on marche jusqu'au collègue suivant).

### Jauges

Deux jauges seulement, alimentées par le score de chaque niveau :

- **Chiffre d'affaires**
- **Ambiance de travail**

Principe : les faire entrer en conflit (une action peut faire monter l'une et baisser l'autre ; ex. :
Jean-Michel pose un dossier → CA ↑ ; s'il se fait voir → ambiance ↓).

### Fins (3, à affiner)

Selon le croisement des deux jauges, par exemple :

1. CA haut, ambiance basse : Arnaud ravi… et tout le monde démissionne.
2. CA bas, ambiance haute : super pot… de liquidation.
3. Les deux hautes : prime et pot de fin d'année.

(Cas « les deux basses » à rattacher à l'une des trois ou à traiter à part.)

Débriefing : Arnaud dit un mot à chaque collègue selon son niveau. Idée de notation façon bureau de
contrôle : *Favorable*, *Favorable avec réserves*, *Suspendu*, *Défavorable* (non tranché).

### Contrôles et interface

- **Format portrait**, **joystick virtuel en bas à gauche**, **bouton « super pouvoir » en bas à
  droite**. Sur PC : colonne portrait centrée + clavier (à confirmer).
- **Super pouvoir** propre à chaque personnage, sur **jauge de recharge**. Un pouvoir peut faire
  intervenir un autre collègue en renfort.

### Codes de sauvegarde

- Code affiché **à la fin de chaque niveau**, format **`ECB-` + caractères** (ex. `ECB-K7P2Q`),
  alphabet base 32 sans caractères ambigus (pas de 0/O, 1/I), avec caractère de contrôle.
- Saisi au démarrage, il ramène **au niveau suivant** avec **les scores (CA et ambiance) de chaque
  niveau déjà joué** (nécessaires au débriefing final ; les totaux s'en déduisent).
- **Longueur** : 5 caractères ne suffisent pas pour tout stocker. Calcul (niveau courant + N niveaux
  × 2 jauges × b bits + 1 caractère de contrôle, 5 bits par caractère) :

  | Niveaux | 4 crans par jauge (2 bits) | 8 crans par jauge (3 bits) |
  |---|---|---|
  | 6 | 7 car. | 9 car. |
  | 8 | 9 car. | 12 car. |
  | 10 | 10 car. | 14 car. |
  | 12 | 12 car. | 17 car. |
  | **15** (équipe actuelle) | **14 car.** | **20 car.** |

  Piste : l'ordre étant imposé, le code peut **s'allonger avec la progression** (seuls les niveaux
  joués sont stockés), affiché par groupes de 5 (`ECB-K7P2Q-M4XRT`). À trancher (15 collègues, donc
  jusqu'à 15 niveaux).
- Sauvegarde automatique dans le navigateur (localStorage) en complément : piste non tranchée.
- Codes secrets en clin d'œil : piste non tranchée.

### Niveaux (exemples donnés)

| Collègue | Quête | Mécanique | Super pouvoir |
|---|---|---|---|
| Jean-Michel | Donner du travail aux collègues : poser un dossier sur chaque bureau sans être vu ; plus de dossiers posés = plus de points | Infiltration sur la carte du bureau (cônes de vision des collègues) | Parler longuement pour endormir un collègue et poser le dossier tranquillement (gag à faire valider par Jean-Michel) |
| Marc | Démolir les mails en retard, les relances et les appels client | Shoot'em up vertical | Chrystelle vient en renfort |

Autres pistes de niveaux (à attribuer selon les rôles) : trajet en 2CV vers le chantier (défilement
vertical), standard téléphonique (pouvoir « mise en attente »), descente de charges en puzzle
(pouvoir « coefficient 1,5 »), sortie des plans au traceur et à la plieuse avant le coursier
(pouvoir Ctrl+Z), archives du garage en labyrinthe de cartons.

Technique : un moteur commun en vue de dessus sur les cartes RDC/étage pour la majorité des niveaux,
et quelques mini-jeux spéciaux seulement (shoot'em up…), pour limiter le travail.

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
| collegue01 | Jean-Michel | ingénieur structure (niveau : distribution des dossiers) | cheveux bruns courts à frange, lunettes rondes fines, moustache grisonnante, pull marron col V, pantalon marine | à définir | non |
| collegue02 | Alexandre | ingénieur structure | cheveux bruns ondulés en volume, sourcils épais, barbe de quelques jours, pull ocre, pantalon marine, chaussures marron | à définir | non |
| collegue03 | Adelson | projeteur structure | cheveux châtains mi-longs ondulés, moustache et bouc, tee-shirt noir, jean bleu, chaussures marron ; s'endort debout (scénario) | à définir | non |
| collegue04 | Florent | projeteur structure | cheveux blonds courts en épis, lunettes rondes noires, yeux bleus, tee-shirt noir à imprimé jaune et vert, montre, jean brut, baskets gris foncé | à définir | non |
| collegue05 | Héléna | projeteur structure et suivi de chantier | cheveux châtain clair en queue de cheval, boucles d'oreilles, pull noir à manches longues, pantalon bleu nuit, chaussures marron ; un peu plus petite que les autres (~55 px) | à définir | non |
| collegue06 | Marc | suivi de chantier (niveau : shoot'em up des mails) | cheveux gris ras, barbe grise courte, lunettes rondes écaille, veste zippée rouge, tee-shirt et pantalon bleu nuit, chaussures marron | à définir | non |
| collegue07 | Eric | suivi de chantier | cheveux poivre et sel courts, moustache foncée et barbe grise, chemise noire à col, pantalon anthracite, chaussures marron ; carrure large | à définir | non |
| collegue08 | Alexandre K | suivi de chantier | cheveux bruns courts en épis, barbe courte, lunettes rectangulaires gris foncé, pull camionneur bleu marine sur chemise grise, pantalon gris-bleu, chaussures marron foncé ; silhouette élancée | à définir | non |
| collegue09 | Chrystelle | assistante (renfort de Marc) | cheveux châtains mi-longs ondulés, lunettes rondes (monture brune à reflets bleu-vert), boucles d'oreilles, pull de Noël jacquard (vert, rouge, crème), pantalon noir, bottines marron | à définir | non |
| collegue10 | Christina | assistante | cheveux longs ondulés brun foncé à mèches grises, lunettes rondes (monture brun-rouge), boucles d'oreilles, pull bleu marine, pantalon gris-vert foncé, chaussures sombres ; carrure large | à définir | non |
| collegue11 | Jérémie | projeteur structure | cheveux gris en pointes, lunettes rectangulaires noires, moustache et bouc gris, chemise en jean bleue (poches, boutons clairs), jean foncé, chaussures marron | à définir | non |
| collegue12 | Guillaume | ingénieur structure | « le mage glacé » (il fait froid dans son bureau) : chapeau pointu et longue robe bleu glacier à flocons, liserés blancs, cheveux et barbe blancs, lunettes rondes ; colère = souffle glacé | bâton en attente de fer à béton (crosse + retour en pied) ; grimoire « BAEL » (portrait neutre) | non |
| collegue13 | Michel | projeteur structure | cheveux courts gris-brun, barbe grise fournie, t-shirt noir à manches courtes, jean foncé, chaussures marron | à définir | non |
| collegue14 | Camille | ingénieur structure | cheveux châtain clair en bataille, barbe châtain, yeux bleus, chemise blanche à petits pois bleu marine et manches courtes, jean foncé, chaussures marron | à définir | non |
| collegue15 | Arnaud | dirigeant (passe le savon, part sur chantier, revient pour le débriefing) | cheveux courts brun foncé (front dégarni), barbe de quelques jours grisonnante, chemise bleu ciel manches retroussées, jean foncé, chaussures marron | à définir | non |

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

## 8. Private jokes

À collecter (5 à 10 incontournables), chacune validée par les personnes concernées.

## 9. Questions ouvertes

1. Ordre des 15 niveaux ; niveau d'Arnaud (absent pendant la journée : finale ?).
2. Quête, mécanique et super pouvoir de chaque niveau ; traits marquants et objets fétiches.
3. Durée : 15 niveaux en 30 à 45 min = 2 à 3 min par niveau, ou durée visée à revoir.
4. Fins : seuils des jauges, cas « les deux basses », textes du débriefing.
5. Codes : longueur (fixe ou croissante), précision des scores stockés.
6. Hébergement et mode de partage.

# Document de conception

État : brainstorming. Rien n'est figé sauf ce qui figure dans `decisions.md`.

## 1. Pitch

Jeu d'aventure 2D rétro (vue de dessus, action-aventure 16 bits) dans les bureaux d'un BE structure
et suivi de chantier. Les collègues sont les personnages. Humour, private jokes, quêtes.
Durée visée : 30 à 45 min. Ampleur de départ : un hub (le bureau) + 3 ou 4 chapitres.

## 2. Structure (à trancher)

- **Relais de personnages** (idée de départ) : on incarne un collègue après l'autre ; chacun a une
  compétence unique et des objectifs secondaires qui servent l'objectif final. Finale où l'on
  alterne entre tous les personnages pour résoudre des énigmes croisées.
- **Héros unique** (stagiaire / petit nouveau) avec collègues PNJ ou compagnons.
- **Journée en boucle** : la journée de rendu recommence tant qu'on n'a pas réglé assez de problèmes.

## 3. Fil conducteur (pistes)

- Rendu EXE vendredi 17h, serveur planté : retrouver les pièces du dossier chez chacun.
- La note de calcul perdue : le contrôleur technique vient viser demain. Boss final : l'avis défavorable.
- La machine à café est en panne (quête épique).
- Le pot de fin d'année à organiser en secret.

## 4. Monde

- **Hub** : le bureau (RDC fait, étage à venir).
- **Donjons = chantiers** : sous-sol inondé (rabattement de nappe), étages en coffrage, la grue,
  réhabilitation aux planchers douteux, labyrinthe des archives.
- **Combats de dialogue** : réunion de chantier hebdo, maître d'ouvrage et ses « petites modifs ».

## 5. Objets et mécaniques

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

## 6. Compétences par rôle (exemples à adapter)

- Projeteur : dessine des passerelles.
- Ingénieur calcul : énigmes de stabilité.
- Conducteur de travaux : a la voiture (accès chantiers), parle aux compagnons.
- Assistante : connaît tout le monde, récupère infos et badges.
- Chef : débloque les budgets (portes), disparaît en réunion.

## 7. Personnages

| Id | Rôle | Signes distinctifs | Objet fétiche | Validé par l'intéressé |
|---|---|---|---|---|
| collegue01 | ? | cheveux courts brun foncé, tempes grisonnantes, peau mate, lunettes fines, grand sourire, polo marine | à définir (verre ? tasse ?) | non |

## 8. Lieux

- **RDC** (carte prototype faite) : pôle chantier (7 postes), salle de pause + kitchenette
  (machine à café), sanitaires, accueil, rangement, salle de réunion (table ronde), bureau du
  dirigeant, attente, entrée, escalier hélicoïdal, sas + escalier droit, garage (archives + 2CV
  Charleston), terrasse béton (table verte 3,50 m), jardin.
- **Étage** (carte prototype faite) : pôle structure (6 postes en 2 îlots, meubles bas blancs le
  long de la façade, meuble bas chêne le long du vide), bureaux 01 et 02 (étagère + desserte
  chacun), repro (traceur, plieuse, découpeuse), passerelle vers l'escalier hélicoïdal, vide sur
  l'accueil.

## 9. Prototype de jouabilité (jeu/)

- collegue01 se déplace en 8 directions (1,5 m/s) au RDC et à l'étage ; changement de niveau en
  marchant au centre de l'escalier hélicoïdal (fondu au noir, arrivée sur le palier à l'est).
- Commandes : clavier (flèches / ZQSD / WASD, Espace) ; tactile : joystick transparent en bas à
  gauche, bouton super-pouvoir en bas à droite avec jauge de recharge.
- Super-pouvoir provisoire : « coup de boost café » (vitesse x1,8 pendant 2,5 s, recharge 5 s).
- Caméra centrée sur le personnage, échelle entière (environ 7 m x 5 m visibles sur PC).
- Collisions et calques de profondeur générés par les scripts de cartes.
- À trancher : vrai super-pouvoir de chaque personnage, nom affiché, extérieur jouable ou non
  (jardin, terrasse et trottoir le sont dans le prototype), zones interdites.

## 10. Private jokes

À collecter (5 à 10 incontournables), chacune validée par les personnes concernées.

## 11. Questions ouvertes

1. Liste des collègues, rôles, traits marquants.
2. Structure : relais ou héros unique ?
3. Fil conducteur retenu.
4. Noms affichés des personnages (vrais prénoms ou surnoms ?).
5. Hébergement et mode de partage.
6. Super-pouvoir de chaque personnage (le prototype a un boost de vitesse provisoire).

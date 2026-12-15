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

  Piste : l'ordre étant imposé, le code peut **s'allonger avec la progression** (seuls les niveaux
  joués sont stockés), affiché par groupes de 5 (`ECB-K7P2Q-M4XRT`). À trancher avec le nombre de
  niveaux.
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

| Id | Rôle | Signes distinctifs | Objet fétiche | Validé par l'intéressé |
|---|---|---|---|---|
| Arnaud | responsable ; part sur chantier, revient pour le débriefing | à définir | à définir | non |
| Jean-Michel | ? (niveau : distribution des dossiers) | à définir | dossiers | non |
| Marc | ? (niveau : shoot'em up des mails) | à définir | à définir | non |
| Chrystelle | ? (renfort de Marc ; aura aussi son niveau) | à définir | à définir | non |
| collegue01 | ? (prénom à préciser) | cheveux courts brun foncé, tempes grisonnantes, peau mate, lunettes fines, grand sourire, polo marine | à définir (verre ? tasse ?) | non |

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

1. Liste complète des collègues (= nombre de niveaux), rôles, traits marquants, ordre des niveaux.
2. Quête, mécanique et super pouvoir de chaque niveau.
3. Fins : seuils des jauges, cas « les deux basses », textes du débriefing.
4. Codes : longueur (fixe ou croissante), précision des scores stockés.
5. Hébergement et mode de partage.

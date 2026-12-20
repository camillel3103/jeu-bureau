/*
 * Textes du niveau 9 (15h00, Christina : « Du Beurre dans les Épinards »). Données séparées du moteur
 * (niveau9.js) pour la relecture (trame, textes et suggestions validés par Camille le 2026-12-19 dans le
 * document de conception du niveau ; textes de Christina validés).
 *
 * Dialogues longs : qui = numéro du collègue qui parle (10 Christina) ; expr = portrait
 * (neutre, peur, surprise, colere, pleurs, joie).
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste. Pendant la poursuite, petites bulles.
 */
window.TEXTES_NIVEAU9 = {
  heure: [15, 0],
  titre: "Niveau 9 : Du Beurre dans les Épinards",
  aide: "ZQSD / flèches : bouger · E : agir",
  aide_jeu: "ZQSD / flèches : bouger · Espace, E ou C : fouet",

  // gros plan sur l'écran de Christina : le tableau de facturation (le même fichier que celui d'Arnaud dans l'intro)
  fichier: "Facturation_mois_dernier.xls",
  colonnes: ["Collègue", "Mois dernier", "Ce mois-ci"],
  lignes: [
    ["Jean-Michel", "136 €"],
    ["Guillaume", "En arrêt"],
    ["Camille", "- 847 €"],
    ["Alexandre", "- 97 654 €"],
  ],
  ecran: [
    "Facturation… Ligne suivante…",
    "Attends. Ce mois-là, je l'ai déjà vu passer, non ?",
  ],
  // montants qui arrivent à la fin, pour chaque collègue touché (dans l'ordre des lignes)
  montants: ["6 dossiers délégués", "4 200 € (en glaçons)", "3 pains aux raisins", "8 450 € + 1 Mégane"],

  // ouverture (Christina seule, portrait à gauche)
  ouverture: [
    { qui: 10, expr: "surprise", texte: "Mais… c'est la facturation du mois DERNIER !" },
    { qui: 10, expr: "peur", texte: "J'ai un mois de retard sur toutes les autres factures." },
    { qui: 10, expr: "surprise", texte: "Et ce mois-ci ? Guillaume, Camille, Alexandre, Jean-Michel… Aucun montant. Rien. Nada." },
    { qui: 10, expr: "colere", texte: "Trois relances. Deux post-it. Un mail avec des smileys." },
    { qui: 10, expr: "colere", texte: "J'en ai marre de demander gentiment." },
    { qui: 10, expr: "colere", texte: "Il est temps d'employer les grands moyens." },
    { qui: 10, expr: "joie", texte: "Et pour ça, il me faut un outil…" },
  ],
  consigne_meuble: "Va chercher un outil dans le meuble de l'entrée.",
  meuble: ["Perceuse… non. Mètre ruban… non. Niveau à bulle… non.", "Ah. Voilà l'argument qu'il me fallait."],
  consigne_monter: "Monte à l'étage.",

  // collègues du rez-de-chaussée (en les touchant), sans puis avec le fouet
  rdc: {
    8: ["Les montants ? Demande à l'étage.", "J'ai tout donné la semaine dernière ! Enfin, je crois."],
    7: ["Mes montants sont dans ton casier, Christina.", "Je n'ai rien vu. Je chiffre."],
    6: ["400 mails, Christina. Pas maintenant.", "Tu vas où avec ça ?!"],
    9: ["Encore les 837 factures ?", "Lyra a le même, en jouet."],
  },

  // arrivée à l'étage
  cri: "ET VOTRE FACTURATION, LES GARS, ALORS ?!",
  consigne: "Fouette les 4 collègues à 1,50 m environ !",
  compteur: "Facturations : ",
  escalier_ferme: "Pas avant d'avoir mes montants !",

  // Christina pendant la poursuite (une toutes les 5 à 7 s)
  christina: [
    "Facturation LB en premier !",
    "Les montants ! MAINTENANT !",
    "Revenez ici !",
    "On ne fuit pas la facturation !",
    "J'ai dit gentiment pendant trois semaines !",
    "Le chiffre d'affaires ne se fera pas tout seul !",
  ],
  trop_pres: "Trop près !",
  froid: "Brrr… Il fait toujours aussi froid ici !",   // bureau de Guillaume

  // fuyards (12 Guillaume, 14 Camille, 2 Alexandre, 1 Jean-Michel)
  fuite: {
    12: ["!sap sruojuoT", "Protégé par le froid, je suis !", "Homologué pour ça, mon bâton n'est pas !"],
    14: ["J'ai un concours ce soir !", "C'est à Alexandre de facturer !", "Ma pile date de 2019 !"],
    2: ["C'est Camille qui a les montants !", "Je cours plus vite qu'une Mégane !", "Le diag d'abord !"],
    1: ["Pas le temps, voilà voilà !", "J'ai délégué ! Voilà voilà !"],
  },
  aie: "Aïe !",
  touche: {
    12: "D'accord… la facturation, faire je vais. Brrr.",
    14: "D'accord, je vais faire la facturation…",
    2: "D'accord, je vais faire la facturation. Mais je garde la Mégane.",
    1: "D'accord, je vais faire la facturation. Voilà voilà…",
  },

  // collègues assis à l'étage (à moins de 2 m, une fois chacun)
  assis: {
    5: "Moi, j'ai donné mes montants hier !",
    11: "Je vais aux toilettes. Longtemps.",
    4: "Christina, tu t'y connais en Revit ?",
    3: "Zzz…",
  },

  // fin du mini-jeu
  ouf: ["Ouf…", "On l'a semée !"],
  fin_temps: "Bon. Le fouet retourne au placard.",
  fin_quatre: "Quatre sur quatre. Le fouet retourne au placard.",
  consigne_ranger: "Range le fouet dans le meuble de l'entrée, puis retourne à ton bureau.",
  ranger: "Merci mon grand. On se revoit le mois prochain.",
  fouet_dabord: "Le fouet d'abord.",
  consigne_bureau: "Retourne à ton bureau.",
  satisfait_4: ["Ah… Le travail bien fait.", "Bon. Plus que 837 factures."],
  satisfait: ["Bon. C'est un début.", "Les autres, je les aurai le mois prochain."],

  fin: "Fin du niveau 9",
};

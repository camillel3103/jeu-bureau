/*
 * Textes du niveau 8 (14h00, Jean-Michel et Michel : « Agents infiltrés »). Données séparées du moteur
 * (niveau8.js) pour la relecture et la validation par les collègues concernés (trame, textes et
 * suggestions validés par Camille le 2026-12-18 dans le document de conception du niveau).
 *
 * Dialogues longs : qui = numéro du collègue qui parle (1 Jean-Michel, 13 Michel, 10 Christina,
 * 14 Camille) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie, dormir).
 * Le moteur place à gauche le personnage indiqué à l'ouverture du dialogue, les autres à droite.
 * Oreillette : même bandeau, grésillement radio, plaque « (oreillette) » pour celui qui est au loin.
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste.
 */
window.TEXTES_NIVEAU8 = {
  heure: [14, 0],
  titre: "Niveau 8 : Agents infiltrés",
  aide: "ZQSD / flèches : bouger · E : agir",
  aide_jeu: "ZQSD / flèches : bouger · E : agir · C : voilà voilà",

  // en passant devant le garage (bulles)
  garage: [
    [1, "C'est pas la 2CV du patron qui fume, là ?"],
    [13, "On n'a rien vu."],
    [1, "Voilà voilà."],
  ],

  // briefing à l'entrée (Michel à gauche, Jean-Michel à droite)
  briefing: [
    { qui: 1, expr: "neutre", texte: "Agent Mich. Nous y sommes. Voilà voilà." },
    { qui: 13, expr: "neutre", texte: "Agent Jean-Mich. Rappel des objectifs." },
    { qui: 1, expr: "neutre", texte: "Six dossiers. Six bureaux. Zéro témoin. Voilà voilà." },
    { qui: 13, expr: "surprise", texte: "Des dossiers de quoi ?" },
    { qui: 1, expr: "joie", texte: "Des dossiers que je… délègue. Voilà voilà." },
    { qui: 13, expr: "colere", texte: "Moi, je récupère ce qu'on nous a pris ce matin. Les jours MM." },
    { qui: 13, expr: "colere", texte: "MM, Jean-Mich. Mes initiales. On ne touche pas à mes initiales." },
    { qui: 1, expr: "peur", texte: "Et le PC du patron ?" },
    { qui: 13, expr: "neutre", texte: "Je m'infiltre. Personne ne doit savoir." },
    { qui: 1, expr: "surprise", texte: "Et ce carton ?" },
    { qui: 13, expr: "neutre", texte: "Matériel de soutien. Ça servira en temps voulu. Pas de questions." },
    { qui: 1, expr: "neutre", texte: "Oreillette en place. Voilà voilà." },
    { qui: 13, expr: "neutre", texte: "Oreillette en place. Synchronisation des montres : 14h02." },
    { qui: 1, expr: "joie", texte: "14h02. Voilà voilà." },
  ],

  // accueil (Christina à gauche ; à droite, Jean-Michel ou Michel selon celui qui parle)
  christina: [
    { qui: 10, expr: "joie", texte: "Jean-Michel, Michel ! Bienvenue dans les bureaux de Saint-Malo !" },
    { qui: 1, expr: "joie", texte: "Bonjour Christina. Voilà voilà." },
    { qui: 10, expr: "neutre", texte: "Vous restez l'après-midi ? Il y a du café. Et 837 factures, si ça vous tente." },
    { qui: 13, expr: "peur", texte: "Non merci. On est… en visite." },
    { qui: 10, expr: "surprise", texte: "Et c'est quoi, ce carton qui fait « gling » ?" },
    { qui: 13, expr: "neutre", texte: "Des archives. Très fragiles." },
    { qui: 1, expr: "neutre", texte: "Voilà voilà." },
    { qui: 13, expr: "neutre", texte: "Bon. Je vais voir la nouvelle déco dans le bureau du patron." },
    { qui: 10, expr: "peur", texte: "Il n'aime pas trop qu'on entre quand il n'est pas là…" },
    { qui: 13, expr: "joie", texte: "Je regarde avec les yeux." },
    { qui: 1, expr: "joie", texte: "Et moi, je monte dire bonjour aux collègues là-haut. Voilà voilà." },
  ],
  christina_apres: "Bonne visite !",
  consigne_monter: "Monte à l'étage par l'escalier en colimaçon.",
  consigne: "Personne ne veut des dossiers de Jean-Michel : dépose-les sans te faire voir !",
  compteur: "Dossiers : ",

  // touchés en passant (rez-de-chaussée), ou à l'étage après leur essai
  collegues: ["Salut Jean-Michel !", "Je travaille, là.", "Ça va, ça va.", "T'es pas à Saint-Malo d'habitude, toi ?"],

  // bulles de banalités (en approchant, à moins de 3 m, une fois par collègue, réarmé à 4 m)
  banal_jm: ["Bonjour bonjour ! Voilà voilà.", "Ça va ? Ça va. Voilà voilà.", "Il fait beau à Saint-Malo, hein. Voilà voilà.",
    "On passe, on passe. Voilà voilà."],
  banal: {
    14: "Salut Jean-Michel. Si c'est pour un dossier, ma pile date de 2019.",
    2: "Si tu cherches la Mégane, je ne sais pas où elle est.",
    5: "Salut ! T'as vu ma jambe ? On n'arrête pas le progrès.",
    11: "Salut. Les toilettes de droite sont occupées, je te préviens.",
    3: "Hein ? Ah, salut…",
    4: "Salut ! Tu t'y connais en Revit ?",
  },

  // dossier posé (bulle chuchotée), ou vu
  pose: ["Livré. Voilà voilà.", "Personne n'a rien vu. Voilà voilà.", "Et un de moins. Voilà voilà."],
  vu: {
    14: "Sous la pile ? Non. Reprends-le, Jean-Michel.",
    2: "Ah non, j'ai déjà un diag qui traîne depuis deux mois.",
    5: "Non non non, je suis en OPR jusqu'en 2028.",
    11: "Pose-le là et il finit aux toilettes.",
    3: "… Non. … Zzz.",
    4: "Il est sur Revit ? Non ? Alors non.",
  },
  penaud: "Voilà voilà…",
  deja: "Celui-là, c'est fait. Voilà voilà.",

  // bureau de Guillaume : on n'entre pas
  froid: "Brrr ! Il fait vraiment trop froid ici. Voilà voilà.",

  // super pouvoir « Voilà voilà » (une seule fois) : le collègue s'endort 5 s
  pouvoir: "Alors je te disais… voilà voilà… et donc… voilà voilà…",
  pouvoir_personne: "Personne à endormir ici. Voilà voilà.",

  // 1er appel de Michel, après 3 essais (oreillette)
  appel1: [
    { qui: 13, expr: "neutre", texte: "Jean-Mich, ici Mich. Tu me reçois ?" },
    { qui: 1, expr: "surprise", texte: "Cinq sur cinq. Voilà voilà." },
    { qui: 13, expr: "neutre", texte: "J'entre dans le bureau de la cible. Il me faudra une information." },
    { qui: 1, expr: "neutre", texte: "Quelle information ?" },
  ],

  // Michel dans le bureau d'Arnaud
  deco: "Pas mal, la nouvelle déco.",
  consigne_michel: "Fouille le bureau d'Arnaud.",
  sortir: "Pas avant la fin de la mission.",
  pc: "Un mot de passe. Évidemment.",
  pc_pensee: "4 lettres, 3 lettres, 7 lettres…",
  postit_pensee: "Le patron note tout sur des post-it. Il l'a forcément écrit quelque part.",
  consigne_postit: "Écarte les post-it pour trouver un indice.",
  postit_trouve: ["Mot de passe : miam miam…", "C'est un indice, ça."],
  appel2: [
    { qui: 1, expr: "neutre", texte: "Quelle information ?" },
    { qui: 13, expr: "neutre", texte: "Jean-Mich. Trouve-moi ce qu'Arnaud aime manger." },
    { qui: 1, expr: "surprise", texte: "Ce qu'il aime manger ? … Voilà voilà." },
  ],

  // le tas de post-it : le dernier de la liste est l'indice, placé vers le bas du tas
  postits: ["Acheter des post-it.", "Ranger le bureau.", "Jours MM : SUPPRIMER (fait).", "2CV : vidange samedi. La bichonner.",
    "Ne JAMAIS prêter la 2CV.", "Réparer la clim - bureau de Guillaume", "Qui met des bananes dans le frigo ?", "Réunion de 8h : crier un peu.",
    "Code alarme : 1234 (changer un jour).", "Augmenter de 20% tous les salariés (sauf Eric)", "Adelson : vérifier qu'il respire.",
    "Florent : NE PAS toucher à son PC.", "Le Rosais : ne plus prononcer ce nom.", "Être au bureau plus souvent.",
    "Pourquoi Jean-Michel a tant de dossiers ?", "Facture bières : 144 812 € ??", "Rappeler le bureau de contrôle… ou pas.",
    "Mégane : qui enlève la punaise ?", "Idée déco : moquette léopard.", "Mot de passe : miam miam"],

  // Jean-Michel cherche l'information
  consigne_info: "Trouve ce qu'Arnaud aime manger.",
  pense_camille: "Camille connaît bien le patron. Voilà voilà.",
  camille: [
    { qui: 1, expr: "joie", texte: "Salut Camille ! Ça va ? Voilà voilà." },
    { qui: 14, expr: "neutre", texte: "Salut Jean-Michel. C'est pour un dossier ?" },
    { qui: 1, expr: "peur", texte: "Non non ! Je passais. Voilà voilà." },
    { qui: 1, expr: "neutre", texte: "Dis… t'as mangé quoi, ce midi ?" },
    { qui: 14, expr: "surprise", texte: "Euh… un sandwich. Pourquoi ?" },
    { qui: 1, expr: "neutre", texte: "Pour rien. On parle, quoi. Voilà voilà." },
    { qui: 1, expr: "neutre", texte: "Et Arnaud, il aime quoi, lui ?" },
    { qui: 14, expr: "surprise", texte: "Arnaud ? Pourquoi tu me demandes ça ?" },
    { qui: 1, expr: "joie", texte: "Simple curiosité. Voilà voilà." },
    { qui: 14, expr: "neutre", texte: "Bon… Il arrive souvent le matin avec des viennoiseries." },
    { qui: 14, expr: "joie", texte: "Et après 10 heures, il ne lâche pas son pinard." },
    { qui: 1, expr: "joie", texte: "Passionnant. Voilà voilà." },
    { qui: 14, expr: "surprise", texte: "T'es bizarre aujourd'hui, Jean-Michel." },
    { qui: 1, expr: "neutre", texte: "Voilà voilà." },
  ],
  appel3: [
    { qui: 1, expr: "neutre", texte: "Mich. Viennoiseries et vigne. Voilà voilà." },
    { qui: 13, expr: "surprise", texte: "Viennoiseries… et vigne…" },
    { qui: 13, expr: "joie", texte: "Je crois que je tiens quelque chose." },
  ],

  // le mot de passe (Michel)
  mdp_pensee: "Une viennoiserie… avec de la vigne dedans.",
  mdp_rate: ["Raté.", "Il est plus tordu que je pensais.", "Réfléchis, Mich."],
  mdp_indice: "Une viennoiserie… avec du raisin ?",          // après 3 erreurs ; après 6, 1re lettre de chaque mot
  mdp_trouve: "Pain aux raisins. Évidemment.",
  mdp: "pain aux raisins",
  consigne_mdp: "Tape le mot de passe d'Arnaud.",
  verrou: "Arnaud",
  // bureau du PC d'Arnaud (comme dans l'intro) + le dossier des congés
  dossiers: ["Affaires en cours", "Futur licenciement Florent", "Urgent", "Facturation", "Sinistres 2026", "Congés MM"],
  conges: "Congés MM",
  consigne_conges: "Ouvre le dossier « Congés MM ».",
  conges_titre: "Congés MM",
  conges_libelle: "Nombre de jours par personne",
  conges_pensee: "Combien on en avait, déjà ?",
  conges_30: "Un mois de MM ?",
  valider: "Valider",
  // réaction après validation, selon n
  conges_7: "Comme avant. Personne ne verra rien.",
  conges_8_12: "Un peu gourmand, Mich…",
  conges_13: "Ça, il va le voir.",
  conges_moins: "Radin, Mich.",
  appel4: [
    { qui: 13, expr: "joie", texte: "Jean-Mich. Mission accomplie." },
    { qui: 1, expr: "surprise", texte: "Déjà ? Voilà voilà." },
    { qui: 13, expr: "neutre", texte: "Les jours MM sont rétablis. Je vais t'aider à mon tour." },
    { qui: 1, expr: "surprise", texte: "M'aider comment ?" },
    { qui: 13, expr: "joie", texte: "Tu verras. Tiens-toi prêt." },
  ],

  // le cri des bières (avant le dernier essai)
  cri: "J'AI RAMENÉ DES BIÈÈÈÈRES !",
  ruee: { 11: "Des bières ?!", 4: "BIÈRES !", 5: "Gogo gadgeto jambe !", 3: "… Bière ?", 2: "J'arrive !",
    14: "Enfin une bonne nouvelle.", 12: "Fraîches, elles seront." },
  consigne_dernier: "Tout le monde descend : pose le dernier dossier.",
  champ_libre: "Champ libre. Voilà voilà.",
  biere: "Mission accomplie. Une petite bière ? Voilà voilà.",
  consigne_pause: "Rejoins les autres en salle de pause.",
  prendre: "Une petite bière. Voilà voilà.",

  // salle de pause (bulles, l'une après l'autre ; [qui, texte])
  pause: [
    [12, "Parfaite, à quatre degrés, elle est."],
    [8, "Quelqu'un sait enlever une flaque d'huile dans un garage ?"],
    [2, "Pas moi. Je n'ai rien vu."],
    [7, "Je l'aurais chiffrée 3 €, cette bière. Vincent dirait 1,50 €."],
    [4, "Quelqu'un a un décapsuleur ?"],
    [10, "Tu mets les bières en note de frais, Michel ?"],
    [13, "Bien sûr. Comme d'habitude."],
  ],
  sante: "Santé !",
  complices: [
    { qui: 13, expr: "joie", texte: "Mission accomplie, agent Jean-Mich." },
    { qui: 1, expr: "joie", texte: "Voilà voilà." },
  ],

  fin: "Niveau 8 terminé",
};

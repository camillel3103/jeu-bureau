/*
 * Textes du niveau 2 (9h00, Eric : « La Visio du dernier recours »). Données séparées du moteur
 * (niveau2.js) pour la relecture et la validation par les collègues concernés.
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Eric,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie).
 * Vincent (ancien collègue, en visio) n'a que neutre, surprise et joie.
 * Bulles : une phrase tirée au hasard dans la liste.
 */
window.TEXTES_NIVEAU2 = {
  heure: [9, 0],
  titre: "Niveau 2 : La Visio du dernier recours",

  // ouverture : Eric à son bureau, dialogue avec lui-même
  bureau: [
    { qui: "joueur", expr: "peur", texte: "Aïe aïe aïe… Comment je vais me dépétrer de cet estimatif ?" },
    { qui: "joueur", expr: "neutre", texte: "Bon, j'en connais un là-haut qui a sûrement quelques réponses pour moi." },
  ],

  // clic sur un collègue (bulle au-dessus de sa tête)
  collegues: [
    "Je travaille, on est dans la mouise !",
    "Laisse-moi bosser, le patron va pas tarder.",
    "Pas maintenant, j'ai un rendu pour hier !",
    "Chut, je suis en pleine descente de charges.",
    "J'ai pas le temps, Arnaud revient à 17h30 !",
    "Tu veux pas plutôt aller bosser ?",
  ],

  // bureau de Guillaume
  froid: "Brrr… Il fait toujours aussi froid ici !",
  guillaume: [
    { qui: "joueur", expr: "neutre", texte: "Salut Guillaume. Dis-moi, j'ai un petit problème." },
    { qui: "pnj", expr: "neutre", texte: "Le bienvenu dans mon antre tu es. Comment t'aider puis-je ?" },
    { qui: "joueur", expr: "neutre", texte: "Je suis sur un petit projet en R+15 à Intra-muros. T'aurais pas des exemples d'estimatifs ?" },
    { qui: "pnj", expr: "neutre", texte: "Rares sont mes projets comportant si peu d'étages. Un vrai spécialiste il te faut." },
    { qui: "joueur", expr: "peur", texte: "Et je le trouve où ce spécialiste ? C'est pas pour être désagréable, mais ici on a pas les outils les plus affûtés du chantier…" },
    { qui: "pnj", expr: "neutre", texte: "Il fut un temps où notre communauté comportait un économiste. Certains pensent que c'est une légende." },
    { qui: "pnj", expr: "neutre", texte: "Mais moi, la vérité je connais." },
    { qui: "pnj", expr: "neutre", texte: "T'aider dans ta quête, il pourra. Minuscule est son savoir, mais gigantesque est son intuition." },
    { qui: "joueur", expr: "surprise", texte: "Attends, tu parles de Vincent, là ?" },
    { qui: "pnj", expr: "neutre", texte: "C'est par ce nom qu'on l'appelait." },
    { qui: "joueur", expr: "joie", texte: "Bon, au point où j'en suis, je vais l'appeler en visio. Merci Guigui !" },
  ],
  guillaume_apres: "Vincent appeler tu dois.",

  // visio avec Vincent (pnj)
  appel: "Appel vidéo : Vincent…",
  societe: "Bargain Economie",
  visio: [
    { qui: "pnj", expr: "joie", texte: "Bargain Economie à votre service, j'écoute ?" },
    { qui: "joueur", expr: "peur", texte: "Vincent, je suis dans la merde, tu peux m'aider pour un estimatif ?" },
    { qui: "pnj", expr: "surprise", texte: "Eric ? Tu sais que je ne travaille plus chez vous, je ne peux pas vous faire profiter de mon expertise gratuitement…" },
    { qui: "joueur", expr: "neutre", texte: "Un kebab et 100 g de nougat ?" },
    { qui: "pnj", expr: "joie", texte: "Vendu !" },
    { qui: "joueur", expr: "joie", texte: "Je te partage mon écran." },
  ],

  // mini-jeu : doubler les estimations de Vincent
  partage: "Vous partagez votre écran",
  fichier: "Estimatif_R+15_Intra-muros_v12_DEF.xlsx",
  explication: "Vincent sous-estime toujours les prix : facteur 2 ! Arrête la jauge pile sur x2 (zone verte).",
  // carte d'explication avant le mini-jeu
  explication_titre: "Facteur 2",
  explication_carte: "Vincent <b>sous-estime toujours les prix</b> : applique un <b>facteur 2</b> à ses estimations !<br><br>" +
    "Arrête la jauge pile sur <b>x2</b> (zone verte) avec STOP ou Espace.<br>🤖 : demander à ChatGPT, une seule fois.",
  // lot, estimation de Vincent (k€), phrase de Vincent
  lots: [
    ["Gros-œuvre", 4800, "Boah, j'ai fait un ratio à la grosse."],
    ["Charpente", 180, "Bon, là je sais pas trop, mais je le sens bien !"],
    ["Menuiseries", 950, "Les fenêtres, je les ai comptées sur une photo. Enfin, celles de devant."],
    ["Cloisonnement", 620, "Des cloisons, y en a toujours moins qu'on croit. Enfin je crois."],
    ["Couverture", 240, "La couverture, c'est le toit. Y en a qu'un. Donc ça va."],
    ["Peinture", 310, "J'ai pris le prix d'un pot de blanc et j'ai arrondi."],
  ],
  stop: "STOP !",
  // verdict affiché après STOP, selon les points du lot
  verdicts: { 3: "Pile !", 2: "Pas mal !", 1: "Bof…", 0: "Moyen…", "-1": "Raté !", "-2": "Aïe !", "-3": "Catastrophe !" },

  // super pouvoir : demander à ChatGPT (une seule fois)
  pouvoir: "ChatGPT",
  chatgpt: [
    { qui: "joueur", expr: "colere", texte: "Je viens de vérifier sur ChatGPT, mais tu t'es complètement planté ! T'es resté en francs ?" },
    { qui: "pnj", expr: "surprise", texte: "Ah oui tiens, j'ai oublié un étage…" },
    { qui: "joueur", expr: "neutre", texte: "Bon je vais me débrouiller pour ce montant-là…" },
  ],

  // fin
  fin_visio: [
    { qui: "joueur", expr: "joie", texte: "C'était un peu laborieux, mais merci pour ton aide !" },
    { qui: "pnj", expr: "joie", texte: "Et t'oublies pas mon nougat hein !" },
  ],
  // retour au bureau : imprimer l'estimatif et le poser sur le bureau d'Arnaud
  imprimer: "Et voilà, ça c'est fait. J'imprime et je pose sur le bureau du chef.",
  copieur: [
    { qui: "joueur", expr: "neutre", texte: "Je viens d'imprimer mon estimatif. Je peux le récupérer, s'il te plaît ?" },
    { qui: "pnj", expr: "colere", texte: "J'ai 837 factures à imprimer et à envoyer, alors tu prends ton mal en patience et tu attends ton tour !" },
  ],
  // bulles de pensée d'Eric (dans l'ordre)
  pensees_copieur: [
    "Elle commence à me chauffer celle-là… Il faut que je trouve un moyen de la dégager du copieur.",
    "Allons voir à son bureau.",
  ],
  christina_copieur: "Attends ton tour, j'ai dit !",   // clic sur Christina au copieur, après le dialogue
  // clic sur le bureau de Christina (elle est au copieur, Eric l'appelle de loin)
  leurre: [
    { qui: "joueur", expr: "neutre", texte: "Christina, Arnaud appelle sur ton portable !" },
    { qui: "pnj", expr: "peur", texte: "Hein ? Oui oui j'arrive !" },
  ],
  // Christina fouille ses tiroirs (bulles en boucle)
  fouille: [
    "Où j'ai mis mon téléphone ?",
    "J'étais sûre qu'il était là…",
    "C'est pas possible, je suis tête en l'air !",
  ],
  pensee_scotch: "Je l'ai scotché sous son siège, je suis tranquille un bon moment.",
  pris: "Estimatif récupéré",
  mission: "Et voilà, mission accomplie. C'est moi l'employé du mois.",

  fin: "Niveau 2 terminé",
};

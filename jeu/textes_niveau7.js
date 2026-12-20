/*
 * Textes du niveau 7 (11h30, Alexandre K : « Un travail d'équipe »). Données séparées du moteur
 * (niveau7.js) pour la relecture et la validation par les collègues concernés (trame, textes et
 * suggestions validés par Camille le 2026-12-17 dans le document de conception du niveau).
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Alexandre K,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie, dormir).
 * Bulles : une phrase, ou une phrase tirée au hasard dans une liste.
 * Les entreprises citées sont celles des lots du Rosais (liste fournie par Camille) : jeu entre collègues.
 */
window.TEXTES_NIVEAU7 = {
  heure: [11, 30],
  titre: "Niveau 7 : Un travail d'équipe",
  aide: "ZQSD / flèches : bouger · E : agir",
  aide_jeu: "ZQSD / flèches : conduire · C ou Espace : banane",

  // l'appel : bulles d'Alexandre K seulement, une à la fois (on n'entend pas l'autre)
  appel: [
    "Allô ? … Oui, c'est moi.",
    "Le Rosais ? Qu'est-ce qui se passe encore ?",
    "Attends, attends. Un par un.",
    "CIMEO a oublié la trémie de l'ascenseur ? Et l'ascensoriste arrive quand ? … Demain matin.",
    "DORE SOLS et AK CONSTRUCTION se disputent la même chape ? … Non, AK, aucun lien de parenté.",
    "GUERIN PEINTURES a imperméabilisé les fenêtres aussi ? On ne voit plus dehors ?",
    "GAUTIER n'a plus d'ardoises et il a mis une bâche bleue ? Il pleut depuis quand ? … Depuis ce matin.",
    "La porte du parking DOITRAND s'ouvre toute seule toutes les 5 minutes ? Et elle a coincé la toupie ?",
    "SEPCA a branché l'eau chaude sur les WC ?",
    "SASU a posé le parquet dans les salles de bains et le carrelage dans les chambres ? Et DECORA BAT a tout peint en rose fluo ?!",
    "… Et le maître d'ouvrage arrive à midi.",
    "J'arrive. J'ARRIVE !",
  ],
  sonnerie: "Drrring ! Drrring !",
  apres_appel: ["Il faut que je file au Rosais. Tout de suite.", "… Ma voiture est au garage. Évidemment."],
  pense_megane: "La Mégane ! Christina a les clés.",

  // Christina (RDC 18.8)
  christina: [
    { qui: "joueur", expr: "peur", texte: "Christina ! Urgence au Rosais, et ma voiture est au garage. Il me faut la Mégane !" },
    { qui: "pnj", expr: "neutre", texte: "Encore une urgence… Tiens, les clés." },
    { qui: "pnj", expr: "neutre", texte: "Elle est garée là où c'est noté : regarde le plan sur la porte du local rangement." },
    { qui: "pnj", expr: "colere", texte: "Et tu notes les kilomètres. Je ne courrai pas après tes notes de frais." },
    { qui: "joueur", expr: "joie", texte: "Merci Christina !" },
  ],
  christina_apres: "Les kilomètres !",

  // le plan sur la porte du local rangement (sans punaise)
  plan: "Pas de punaise ?! Elle est où, cette Mégane ?",
  plan_pensee: "Qui l'a prise en dernier ?",
  indice_secours: "Qui avait le Ferroscan ce matin, déjà ?",     // pensée, 60 s après le plan

  // Alexandre (étage 15.9)
  alexandre: [
    { qui: "joueur", expr: "neutre", texte: "Alexandre, c'est toi qui as pris la Mégane ce matin ?" },
    { qui: "pnj", expr: "surprise", texte: "La Mégane ? Quelle Mégane ?" },
    { qui: "joueur", expr: "neutre", texte: "La Mégane blanche. La voiture de la boîte." },
    { qui: "pnj", expr: "neutre", texte: "Ah non. Je n'ai pas bougé de mon bureau de la matinée. Je rédige un diag." },
    { qui: "joueur", expr: "colere", texte: "Ton fichier s'appelle « DIAG_v1_FINAL_def » et il est vide. Et t'as de la boue jusqu'aux genoux." },
    { qui: "pnj", expr: "peur", texte: "C'est… du café." },
    { qui: "joueur", expr: "pleurs", texte: "Alexandre, s'il te plaît. Le Rosais part en vrille, il me faut une voiture !" },
    { qui: "pnj", expr: "colere", texte: "Je ne vois absolument pas de quoi tu parles." },
  ],
  alexandre_pensee: "C'est MA voiture.",
  alexandre_k_apres: "Il me faut une voiture. N'importe laquelle.",
  alexandre_apres: "Je ne sais rien. Je n'ai rien vu.",
  guillaume_indice: "Une voiture tu cherches ? Au garage, les voitures dorment.",

  // la 2CV d'Arnaud (garage, RDC 28.7)
  deux_cv_avant: "La 2CV d'Arnaud ? Même pas en rêve.",
  deux_cv: [
    { qui: "joueur", expr: "surprise", texte: "La 2CV d'Arnaud…" },
    { qui: "joueur", expr: "peur", texte: "C'est sa voiture perso. Il la bichonne tous les samedis." },
    { qui: "joueur", expr: "neutre", texte: "Les clés sont sur le contact. Évidemment." },
    { qui: "joueur", expr: "pleurs", texte: "Pardon Arnaud. C'est pour la bonne cause." },
    { qui: "joueur", expr: "colere", texte: "Le Rosais n'attendra pas !" },
  ],
  a_pied: "À pied ? Pas possible.",

  // Guillaume sur le toit (départ)
  toit: [
    { qui: "joueur", expr: "surprise", texte: "Guillaume ?! Qu'est-ce que tu fais sur le toit ?" },
    { qui: "pnj", expr: "neutre", texte: "Dans ta quête t'aider, je viens." },
    { qui: "joueur", expr: "peur", texte: "Ma quête ? Je vais juste au Rosais." },
    { qui: "pnj", expr: "neutre", texte: "Périlleuse est la route du Rosais. Seul, tu n'y arriveras pas." },
    { qui: "pnj", expr: "neutre", texte: "Confiance, tu dois me faire. Bientôt comprendre tu vas." },
    { qui: "joueur", expr: "neutre", texte: "D'accord… Bon, accroche-toi. Mais pourquoi t'as pris des bananes ?" },
  ],

  // la route (bulles plus petites)
  consigne_jeu: "Rejoins le Rosais en 1 minute : évite les voitures et les immeubles ! 🍌 : Guillaume lance une banane.",
  depasse: ["Chauffard !", "Attention !", "Hé, la 2CV !", "Y a un sorcier sur ton toit !", "Tu te crois au Mans ?",
    "Appelez la police !", "Il a quel âge, ce tacot ?", "C'est pas une piste de kart !"],
  banane: ["Banane !", "Glisser, tu vas.", "La force de la banane, sens-tu ?", "Riche en potassium, cette attaque est."],
  toupie: ["Aaaaah !", "Ma voiture !", "C'est quoi ce fruit ?!"],
  choc: ["Arnaud va pas être content…", "Le patron va me tuer !", "Ça, c'est la carrosserie d'Arnaud.", "Pas la 2CV, pas la 2CV !"],
  choc_guillaume: ["Perfectible, ta conduite est.", "Aïe. Mon dos."],
  pas_prete: "Mûrir, la prochaine doit.",
  presque: "On y est presque !",
  feu_grille: "Il a grillé le feu !",
  tracteur: "J'suis pas pressé, moi !",
  toupie_beton: "C'est pour le Rosais !",
  peau: "Piège à double tranchant, la banane est.",

  // arrivée et trottinette
  sortie: "Bon. Je vais régler tous ces problèmes.",
  descend: "Accomplie, ma mission est.",
  coffre: "J'ai trouvé ça dans l'entrée, Jérémie n'en saura rien…",
  chute1: "Par ma barbe ! Maudite ornière !",
  chute2: "#@%& ! Fâché, je suis !",
  repart: "Au bureau, rentrer je dois.",
  hall: "QUI a peint les appartements en ROSE ?!",

  adelson: "Zzz…",
  froid: "Brrr… Il fait toujours aussi froid ici !",   // bureau de Guillaume
  collegues: ["Je travaille, là.", "Pas maintenant, je suis sur un truc.", "Hmm ? Plus tard."],
  trop_loin: "Trop loin",
  fin: "Fin du niveau 7",
};

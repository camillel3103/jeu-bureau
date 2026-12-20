/*
 * Textes du niveau 1 (8h30, Jérémie : « Le prix du silence »). Données séparées du moteur
 * (niveau1.js) pour la relecture et la validation par les collègues concernés.
 *
 * Dialogues longs : qui = "pnj" (personnage rencontré, portrait à gauche) ou "joueur" (Jérémie,
 * portrait à droite) ; expr = portrait (neutre, peur, surprise, colere, pleurs, joie).
 * Bulles : une phrase tirée au hasard dans la liste.
 */
window.TEXTES_NIVEAU1 = {
  heure: [8, 30],
  titre: "Niveau 1 : Le prix du silence",

  // toilettes
  effort: "Gnnn gnnn",
  aide_wc: "Sors vite des toilettes !",

  // clic sur un collègue (bulle au-dessus de sa tête)
  collegues: [
    "Je travaille, on est dans la mouise !",
    "Laisse-moi bosser, le patron va pas tarder.",
    "Pas maintenant, j'ai un rendu pour hier !",
    "Chut, je suis en pleine descente de charges.",
    "J'ai pas le temps, Arnaud revient à 17h30 !",
    "Tu veux pas plutôt aller bosser ?",
  ],
  dodo: "Zzz… zzz…",                         // Adelson, toujours endormi debout à l'accueil

  // super pouvoir : réaction des collègues proches
  pets: ["T'abuses !", "Dégage !", "Tu pues !", "Retourne aux toilettes !"],

  // clic sur son bureau : dialogue avec lui-même
  bureau: [
    { qui: "joueur", expr: "colere", texte: "Je n'arrive pas à bosser avec ces gamins dehors… Ils sont toute la journée en récré !" },
    { qui: "joueur", expr: "neutre", texte: "Au moins, Guillaume n'a pas ce problème dans son bureau fermé. Je vais lui demander conseil." },
  ],

  // bureau de Guillaume
  froid: "Brrr… Il fait froid ici !",
  guillaume: [
    { qui: "pnj", expr: "neutre", texte: "Dans mon bureau tu es le bienvenu. Le Mage Glacé je suis." },
    { qui: "joueur", expr: "surprise", texte: "Pourquoi il fait si froid ici ?" },
    { qui: "pnj", expr: "neutre", texte: "Fort longtemps il y a, les bâtisseurs de cet endroit ont omis d'isoler le plafond. Au long des siècles, le Mage Glacé je suis devenu." },
    { qui: "joueur", expr: "neutre", texte: "Ah ouais, problème de clim quoi." },
    { qui: "pnj", expr: "neutre", texte: "Ici, le temple du savoir c'est devenu. Le froid conserve le savoir ancestral. Tout au long de tes quêtes, me consulter tu pourras." },
    { qui: "joueur", expr: "colere", texte: "OK merci Guillaume mais j'ai un problème avec les mioches dehors, t'as pas une idée pour leur rabattre le caquet ?" },
    { qui: "pnj", expr: "neutre", texte: "Beaucoup de force vocale ils ont. Mais beaucoup de force physique nous avons. Au jardin tu dois partir, et tes réponses tu trouveras." },
    { qui: "joueur", expr: "joie", texte: "OK merci Guigui !" },
  ],
  guillaume_apres: "Au jardin tu dois partir.",
  sortie_guillaume: "Bon, allons voir ces mioches.",

  // jardin
  enfants: ["M'sieur, m'sieur, notre ballon !", "Hé svp m'sieur !"],
  enfants_calmes: "OK, on ne fera plus de bruit…",
  aide_tir: "Lance quand la flèche vise un gamin !",
  headshot: "HEADSHOT !",
  fin_tirs: "Et voilà, une bonne chose de faite, je vais pouvoir travailler.",

  fin: "Niveau 1 terminé",
};
